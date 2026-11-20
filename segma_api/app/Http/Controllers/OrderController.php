<?php

namespace App\Http\Controllers;

use App\Events\NotificationSent;
use App\Http\Resources\OrderResource;
use App\Models\SegmaNotification;
use Illuminate\Http\Request;
use App\Models\Order;
use App\Models\Watch;
use App\Services\AdminActivityLogger;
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
                    'cancelled'  => ['title' => '❌ Order Cancelled',   'msg' => "Your order #{$order->id} has been cancelled. Contact support if you have questions."],
                ];

                if (isset($statusLabels[$validated['fulfillment_status']])) {
                    $label = $statusLabels[$validated['fulfillment_status']];
                    $notification = SegmaNotification::create([
                        'user_id' => $order->user_id,
                        'type'    => 'order_updated',
                        'title'   => $label['title'],
                        'message' => $label['msg'],
                        'data'    => ['order_id' => $order->id, 'status' => $validated['fulfillment_status']],
                    ]);
                    broadcast(new NotificationSent($notification));
                }
            }
        });

        return response()->json([
            'order' => $order->fresh()->load([
                'watches' => fn($query) => $query->withPivot('price', 'quantity'),
                'user',
                'payment',
            ]),
        ]);
    }

    // Create order with status 'pending' and order items
    public function createOrder(Request $request)
    {
        $request->validate([
            'items' => 'required|array',
            'items.*.watch_id' => 'required|exists:watches,id',
            'items.*.quantity' => 'required|integer|min:1',
            'shipping_address' => 'required|string',
        ]);

        $items = collect($request->items);
        $watches = Watch::whereIn('id', $items->pluck('watch_id'))->get();

        // Attach requested quantity to each watch & check stock
        foreach ($watches as $watch) {
            $requestedQty = $items->firstWhere('watch_id', $watch->id)['quantity'] ?? 0;

            if ($watch->stock < $requestedQty) {
                return response()->json([
                    'message' => "Not enough stock for watch: {$watch->name}. Available: {$watch->stock}, requested: {$requestedQty}"
                ], 422);
            }

            $watch->requested_quantity = $requestedQty;
        }

        // Create order with status 'pending_payment'
        $order = Order::create([
            'user_id' => Auth::id(),
            'status' => 'pending_payment',
            'shipping_address' => $request->shipping_address,
        ]);

        // Attach watches with pivot data
        foreach ($watches as $watch) {
            $order->watches()->attach($watch->id, [
                'quantity' => $watch->requested_quantity,
                'price' => $watch->price * $watch->requested_quantity,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return response()->json([
            'order' => new OrderResource(
                $order->load([
                    'watches' => fn($q) => $q->withPivot('price', 'quantity'),
                    'user',
                    'payment',
                ])
            ),
            'message' => 'Order created successfully',
        ]);
    }



    // Mark order as paid
    public function completeOrder($orderId)
    {
        $order = Order::where('user_id', Auth::id())->findOrFail($orderId);

        $order->update(['status' => 'paid']);

        $order->watches->each(function ($watch) {
            $watch->decrement('stock', $watch->pivot->quantity);
        });

        return response()->json(['status' => 'success']);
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
        ])->where('user_id', Auth::id())->get();

        return response()->json(OrderResource::collection($orders), 200);
    }
}
