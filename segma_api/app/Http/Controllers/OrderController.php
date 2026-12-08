<?php

namespace App\Http\Controllers;

use App\Services\NotificationService;
use App\Events\NotificationSent;
use App\Http\Resources\OrderResource;
use App\Models\SegmaNotification;
use Illuminate\Http\Request;
use App\Models\Order;
use App\Models\Watch;
use App\Services\AdminActivityLogger;
use App\Services\CheckoutService;
use Illuminate\Support\Facades\Log;
use Stripe\Exception\ApiErrorException;
use Stripe\PaymentIntent;
use Stripe\Stripe;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function __construct(private AdminActivityLogger $activityLogger)
    {
    }

    public function adminIndex(Request $request)
    {
        $filters = $request->validate([
            'search' => 'sometimes|nullable|string|max:200',
            'fulfillment_status' => 'sometimes|nullable|in:unfulfilled,processing,shipped,delivered,cancelled',
            'payment_status' => 'sometimes|nullable|string|max:40',
            'page' => 'sometimes|integer|min:1',
        ]);

        $orders = Order::query()->with([
            'watches' => fn($query) => $query->withPivot('price', 'quantity'),
            'user',
            'payment',
        ])
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($searchQuery) use ($search) {
                    $searchQuery
                        ->where('id', $search)
                        ->orWhereHas('user', fn($userQuery) =>
                            $userQuery->where('first_name', 'like', "%{$search}%")
                                ->orWhere('last_name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%")
                        );
                });
            })
            ->when($filters['fulfillment_status'] ?? null, fn($query, $status) =>
                $query->where('fulfillment_status', $status)
            )
            ->when($filters['payment_status'] ?? null, function ($query, $status) {
                $query->where(function ($paymentQuery) use ($status) {
                    $paymentQuery
                        ->whereHas('payment', fn($query) => $query->where('status', $status))
                        ->orWhere(function ($unlinkedQuery) use ($status) {
                            $unlinkedQuery->whereDoesntHave('payment')->where('status', $status);
                        });
                });
            })
            ->latest()
            ->paginate(25)
            ->withQueryString();

        return OrderResource::collection($orders);
    }

    public function updateFulfillment(Request $request, $orderId)
    {
        $validated = $request->validate([
            'fulfillment_status' => [
                'required',
                Rule::in(['unfulfilled', 'processing', 'shipped', 'delivered', 'cancelled']),
            ],
        ]);

        $order = Order::findOrFail($orderId);
        $previousStatus = $order->fulfillment_status ?? 'unfulfilled';

        $newStatus = $validated['fulfillment_status'];

        // A cancelled order is final: it may already have been refunded
        if ($previousStatus === 'cancelled' && $newStatus !== 'cancelled') {
            return response()->json(['message' => 'A cancelled order cannot be reopened.'], 422);
        }

        // An unpaid order can't be processed or shipped (cancelling it is fine)
        if ($order->status === 'pending_payment' && !in_array($newStatus, ['unfulfilled', 'cancelled'], true)) {
            return response()->json(['message' => 'This order has not been paid yet.'], 422);
        }

        // Cancelling a paid order refunds the buyer first; if Stripe refuses, nothing changes
        if ($newStatus === 'cancelled' && $previousStatus !== 'cancelled' && $order->status === 'paid') {
            try {
                app(CheckoutService::class)->refund($order);
            } catch (\Throwable $e) {
                Log::channel('payment')->error('Refund failed', ['order_id' => $order->id, 'error' => $e->getMessage()]);
                return response()->json([
                    'message' => 'The refund failed, so the order was not cancelled. ' . (config('app.debug') ? $e->getMessage() : 'Please try again or refund it from the Stripe dashboard.'),
                ], 502);
            }
            $order->refresh();
        }

        DB::transaction(function () use ($order, $validated, $previousStatus, $request) {
            $order->update($validated);

            if ($previousStatus !== $validated['fulfillment_status']) {
                $this->activityLogger->record(
                    $request->user(),
                    'order.fulfillment_updated',
                    'order',
                    (int) $order->id,
                    "Order #{$order->id}",
                    "Changed order #{$order->id} fulfillment from {$previousStatus} to {$validated['fulfillment_status']}.",
                    ['from' => $previousStatus, 'to' => $validated['fulfillment_status']]
                );

                // Map status to a user-friendly label and icon
                $statusLabels = [
                    'processing' => ['title' => '📦 Order Processing', 'msg' => "Your order #{$order->id} is now being processed."],
                    'shipped'    => ['title' => '🚚 Order Shipped!',    'msg' => "Great news! Your order #{$order->id} has been shipped and is on its way."],
                    'delivered'  => ['title' => '✅ Order Delivered',   'msg' => "Your order #{$order->id} has been delivered. Enjoy your new timepiece!"],
                    'cancelled'  => ['title' => '❌ Order Cancelled',   'msg' => $order->status === 'refunded'
                        ? "Your order #{$order->id} has been cancelled and your payment refunded. It can take 5–10 business days to appear on your card."
                        : "Your order #{$order->id} has been cancelled. Contact support if you have questions."],
                ];

                if (isset($statusLabels[$validated['fulfillment_status']])) {
                    $label = $statusLabels[$validated['fulfillment_status']];
                    app(NotificationService::class)->send(
                        $order->user_id,
                        'order_updated',
                        $label['title'],
                        $label['msg'],
                        ['order_id' => $order->id, 'status' => $validated['fulfillment_status']]
                    );
                }
            }
        });

        if ($previousStatus !== $validated['fulfillment_status'] && $order->status !== 'pending_payment') {
            app(CheckoutService::class)->emailCustomer($order->fresh(), $validated['fulfillment_status']);
        }

        return response()->json([
            'order' => $order->fresh()->load([
                'watches' => fn($query) => $query->withPivot('price', 'quantity'),
                'user',
                'payment',
            ]),
        ]);
    }

    private function cartRules(): array
    {
        return [
            'items' => 'required|array|min:1|max:50',
            'items.*.watch_id' => 'required|integer|distinct|exists:watches,id',
            'items.*.quantity' => 'required|integer|min:1|max:10',
            'items.*.strap_id' => 'nullable|integer',
        ];
    }

    // Total of the cart, computed from database prices
    public function checkoutQuote(Request $request, CheckoutService $checkout)
    {
        $validated = $request->validate($this->cartRules());
        $quote = $checkout->price($validated['items']);

        return response()->json([
            'subtotal' => $quote['subtotal'],
            'vat' => $quote['vat'],
            'total' => $quote['total'],
            'amount' => $quote['amount'],
            'currency' => $quote['currency'],
        ]);
    }

    // Creates the pending order and its Stripe PaymentIntent; the order becomes paid once Stripe confirms
    public function checkout(Request $request, CheckoutService $checkout)
    {
        $validated = $request->validate($this->cartRules() + [
            'shipping_address' => 'required|string|max:500',
            'billing_name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
        ]);

        [$order, $quote] = $checkout->createPendingOrder($request->user(), $validated['items'], $validated['shipping_address']);

        Stripe::setApiKey(config('services.stripe.secret'));
        try {
            $intent = PaymentIntent::create([
                'amount' => $quote['amount'],
                'currency' => $quote['currency'],
                'receipt_email' => $validated['email'],
                'payment_method_types' => ['card'],
                'description' => "SEGMA order #{$order->id}",
                'metadata' => ['order_id' => $order->id, 'user_id' => $request->user()->id],
            ]);
        } catch (ApiErrorException $e) {
            Log::channel('payment')->error('PaymentIntent create failed', ['order_id' => $order->id, 'error' => $e->getMessage()]);
            $order->delete();
            return response()->json(['message' => 'The payment could not be started. Please try again.'], 502);
        }

        return response()->json([
            'order_id' => $order->id,
            'client_secret' => $intent->client_secret,
            'amount' => $quote['amount'],
            'currency' => $quote['currency'],
        ]);
    }

    // Get all orders of the authenticated user
    public function getUserOrders()
    {
        $orders = Order::with([
            'watches' => function ($query) {
                $query->withPivot('price', 'quantity');
            },
            'user',
            'payment',
        ])->where('user_id', Auth::id())
            // Checkouts that were never paid (card declined, tab closed) are not real orders for the buyer
            ->where('status', '!=', 'pending_payment')
            ->latest()->get();

        return response()->json(OrderResource::collection($orders), 200);
    }
}
