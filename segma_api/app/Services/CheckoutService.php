<?php

namespace App\Services;

use App\Mail\OrderStatusMail;
use Illuminate\Support\Facades\Mail;

use App\Models\Admin;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Models\Watch;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

/**
 * Prices a cart from the database (never from the browser) and turns a
 * succeeded Stripe PaymentIntent into a paid order. markPaid() is idempotent:
 * the payment page and the Stripe webhook can both call it.
 */
class CheckoutService
{
    public const VAT_RATE = 0.20;
    public const CURRENCY = 'usd';

    public function __construct(
        private NotificationService $notifications,
        private TelegramNotifier $telegram,
    )
    {
    }

    /**
     * @param array<int, array{watch_id:int, quantity:int, strap_id?:int|null}> $items
     * @return array{lines: array, subtotal: float, vat: float, total: float, amount: int, currency: string}
     */
    public function price(array $items, bool $lock = false): array
    {
        $wanted = collect($items)->keyBy(fn ($i) => (int) $i['watch_id']);

        $query = Watch::with('straps')->whereIn('id', $wanted->keys())->where('status', 'published');
        if ($lock) {
            $query->lockForUpdate();
        }
        $watches = $query->get()->keyBy('id');

        $errors = [];
        $lines = [];
        foreach ($wanted as $watchId => $item) {
            $watch = $watches->get($watchId);
            $qty = (int) $item['quantity'];

            if (!$watch) {
                $errors[] = 'A watch in your cart is no longer available.';
                continue;
            }
            if ($watch->stock < $qty) {
                $errors[] = "Only {$watch->stock} left of {$watch->title}.";
                continue;
            }

            $strap = !empty($item['strap_id']) ? $watch->straps->firstWhere('id', (int) $item['strap_id']) : null;

            $lines[] = [
                'watch' => $watch,
                'quantity' => $qty,
                'unit_price' => (float) $watch->price,
                'line_total' => round((float) $watch->price * $qty, 2),
                'strap_id' => $strap?->id,
            ];
        }

        if ($errors) {
            throw ValidationException::withMessages(['items' => $errors]);
        }

        $subtotal = round(array_sum(array_column($lines, 'line_total')), 2);
        $vat = round($subtotal * self::VAT_RATE, 2);
        $total = round($subtotal + $vat, 2);

        return [
            'lines' => $lines,
            'subtotal' => $subtotal,
            'vat' => $vat,
            'total' => $total,
            'amount' => (int) round($total * 100),
            'currency' => self::CURRENCY,
        ];
    }

    /** Pending order with its items, priced from the database. */
    public function createPendingOrder(User $user, array $items, string $shippingAddress): array
    {
        return DB::transaction(function () use ($user, $items, $shippingAddress) {
            $quote = $this->price($items, true);

            $order = Order::create([
                'user_id' => $user->id,
                'status' => 'pending_payment',
                'shipping_address' => $shippingAddress,
            ]);

            foreach ($quote['lines'] as $line) {
                $order->watches()->attach($line['watch']->id, [
                    'quantity' => $line['quantity'],
                    'price' => $line['line_total'],
                    'strap_id' => $line['strap_id'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            return [$order, $quote];
        });
    }

    /** Expected charge in cents for an order: its items plus VAT. */
    public function orderAmount(Order $order): int
    {
        $subtotal = (float) DB::table('order_items')->where('order_id', $order->id)->sum('price');

        return (int) round(round($subtotal * (1 + self::VAT_RATE), 2) * 100);
    }

    /**
     * Marks the order of a succeeded PaymentIntent as paid, records the payment,
     * takes the watches out of stock and notifies the buyer and the admins.
     */
    public function markPaid(object $intent, array $billing = []): ?Order
    {
        $orderId = (int) ($intent->metadata->order_id ?? 0);
        if (!$orderId || ($intent->status ?? null) !== 'succeeded') {
            return null;
        }

        $newlyPaid = false;

        $order = DB::transaction(function () use ($intent, $orderId, $billing, &$newlyPaid) {
            $order = Order::lockForUpdate()->find($orderId);
            if (!$order) {
                return null;
            }

            $payment = Payment::firstOrNew(['stripe_id' => $intent->id]);
            $payment->fill(array_filter([
                'user_id' => $order->user_id,
                'order_id' => $order->id,
                'amount' => $intent->amount,
                'currency' => $intent->currency,
                'status' => $intent->status,
                'email' => $intent->receipt_email ?? $order->user?->email ?? '',
                'billing_name' => $billing['billing_name'] ?? null,
                'billing_address' => $billing['billing_address'] ?? null,
                'data' => json_encode($intent),
            ], fn ($v) => $v !== null));
            $payment->save();

            if ($order->status === 'paid') {
                return $order;
            }

            if ((int) $intent->amount !== $this->orderAmount($order)) {
                Log::channel('payment')->error('Paid amount does not match order total', [
                    'order_id' => $order->id,
                    'paid' => $intent->amount,
                    'expected' => $this->orderAmount($order),
                ]);
                $order->update(['status' => 'amount_mismatch']);
                return $order;
            }

            $order->update(['status' => 'paid', 'fulfillment_status' => $order->fulfillment_status ?? 'unfulfilled']);

            foreach (DB::table('order_items')->where('order_id', $order->id)->get() as $item) {
                Watch::whereKey($item->watch_id)->update([
                    'stock' => DB::raw('GREATEST(stock - ' . (int) $item->quantity . ', 0)'),
                ]);
            }

            // A member's watch: it is sold, and SEGMA owes the seller its share
            $soldListings = Watch::whereIn('id', DB::table('order_items')->where('order_id', $order->id)->pluck('watch_id'))
                ->whereNotNull('listing_status')
                ->where('listing_status', '!=', 'sold')
                ->get();
            foreach ($soldListings as $listing) {
                $listing->update([
                    'listing_status' => 'sold',
                    'payout_amount' => Watch::payoutFor((float) $listing->price),
                    'payout_status' => 'due',
                ]);
            }

            $newlyPaid = true;
            return $order;
        });

        if ($order && $newlyPaid) {
            $total = number_format($intent->amount / 100, 2);
            $watchList = $order->watches()->withPivot('quantity')->get()
                ->map(fn ($w) => ($w->pivot->quantity > 1 ? "{$w->pivot->quantity} × " : '') . $w->title)
                ->implode(', ');

            $this->notifications->send(
                $order->user_id,
                'order_updated',
                '✅ Order confirmed',
                "Thank you for your purchase: {$watchList}. Your payment of \${$total} was received and order #{$order->id} is being prepared.",
                ['order_id' => $order->id, 'status' => 'paid']
            );

            $this->emailCustomer($order, 'confirmed');

            $buyer = $order->user ? trim("{$order->user->first_name} {$order->user->last_name}") : 'A customer';
            $adminIds = User::whereIn('email', Admin::pluck('email'))->pluck('id');
            foreach ($adminIds as $adminId) {
                $this->notifications->send(
                    $adminId,
                    'new_order',
                    '🛒 New order',
                    "{$buyer} paid \${$total} for order #{$order->id}: {$watchList}.",
                    ['order_id' => $order->id, 'admin' => true]
                );
            }

            // Tell members whose watch just sold
            $sold = Watch::whereIn('id', DB::table('order_items')->where('order_id', $order->id)->pluck('watch_id'))
                ->where('listing_status', 'sold')
                ->whereNotNull('seller_id')
                ->get();
            foreach ($sold as $listing) {
                $this->notifications->send(
                    $listing->seller_id,
                    'listing_update',
                    '🎉 Your watch is sold',
                    "\"{$listing->title}\" was bought on SEGMA. Our team will contact you about shipping. You will receive \$" . number_format((float) $listing->payout_amount, 2) . '.',
                    ['watch_id' => $listing->id, 'status' => 'sold', 'order_id' => $order->id]
                );
            }

            // Phone alert for the shop owner (queued; no-op until Telegram is configured)
            $this->telegram->orderPaid($order, (int) $intent->amount);
        }

        return $order;
    }

    /**
     * Queues the order email for one step. Goes to the checkout email, else the account email.
     * A mail problem is logged and never breaks the payment or the admin action.
     */
    public function emailCustomer(Order $order, string $step): void
    {
        if (!isset(OrderStatusMail::STEPS[$step])) {
            return;
        }
        $to = $order->payment?->email ?: $order->user?->email;
        if (!$to) {
            return;
        }
        try {
            Mail::to($to)->queue(new OrderStatusMail($order, $step));
        } catch (\Throwable $e) {
            Log::error('Order email failed', ['order_id' => $order->id, 'step' => $step, 'error' => $e->getMessage()]);
        }
    }

    /**
     * Refunds a paid order in full through Stripe, then marks it refunded and puts the watches back in stock.
     * Throws if Stripe refuses, so nothing changes in the database unless the money went back.
     */
    public function refund(Order $order): void
    {
        $payment = $order->payment;
        if (!$payment || !str_starts_with((string) $payment->stripe_id, 'pi_')) {
            throw new \RuntimeException('No Stripe payment is linked to this order.');
        }

        \Stripe\Stripe::setApiKey(config('services.stripe.secret'));
        \Stripe\Refund::create(
            ['payment_intent' => $payment->stripe_id, 'metadata' => ['order_id' => $order->id]],
            ['idempotency_key' => "refund-order-{$order->id}"]
        );

        DB::transaction(function () use ($order, $payment) {
            $order->update(['status' => 'refunded']);
            $payment->update(['status' => 'refunded']);
            foreach (DB::table('order_items')->where('order_id', $order->id)->get() as $item) {
                Watch::whereKey($item->watch_id)->increment('stock', (int) $item->quantity);
            }
        });
    }
}
