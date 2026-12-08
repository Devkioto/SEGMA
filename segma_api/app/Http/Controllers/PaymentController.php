<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Stripe\Stripe;
use Stripe\PaymentIntent;
use Stripe\Exception\ApiErrorException;
use Stripe\Webhook;
use App\Models\Order;
use App\Models\Payment;
use App\Services\CheckoutService;
use Illuminate\Support\Facades\Log;

class PaymentController extends Controller
{
    /**
     * Called by the payment page after Stripe accepted the card. The status and
     * amount come from Stripe itself, never from the browser.
     */
    public function confirmPayment(Request $request, CheckoutService $checkout)
    {
        $validated = $request->validate([
            'payment_id'      => 'required|string|max:255',
            'billing_name'    => 'nullable|string|max:255',
            'billing_address' => 'nullable|string|max:500',
        ]);

        Stripe::setApiKey(config('services.stripe.secret'));

        try {
            $intent = PaymentIntent::retrieve($validated['payment_id']);
        } catch (ApiErrorException $e) {
            Log::channel('payment')->error('Stripe retrieve failed', ['error' => $e->getMessage()]);
            return response()->json(['message' => 'Payment not found'], 404);
        }

        $orderId = (int) ($intent->metadata->order_id ?? 0);
        $order = $orderId ? Order::find($orderId) : null;
        abort_unless($order && $order->user_id === $request->user()->id, 403);

        if ($intent->status !== 'succeeded') {
            return response()->json(['message' => 'The payment was not completed.', 'status' => $intent->status], 422);
        }

        $order = $checkout->markPaid($intent, $validated);

        Log::channel('payment')->info('Payment confirmed', [
            'order_id' => $order?->id,
            'stripe_id' => $intent->id,
            'status' => $order?->status,
        ]);

        return response()->json(['status' => $order?->status, 'order_id' => $order?->id]);
    }

    public function handleWebhook(Request $request, CheckoutService $checkout)
    {
        $payload = $request->getContent();
        $sigHeader = $request->header('Stripe-Signature');
        $endpointSecret = config('services.stripe.webhook_secret');

        if (!$endpointSecret) {
            Log::channel('payment')->warning('Stripe webhook secret not configured');
            return response()->json(['error' => 'Webhook not configured'], 500);
        }

        try {
            $event = Webhook::constructEvent($payload, $sigHeader, $endpointSecret);
        } catch (\UnexpectedValueException $e) {
            Log::channel('payment')->error('Invalid webhook payload');
            return response()->json(['error' => 'Invalid payload'], 400);
        } catch (\Stripe\Exception\SignatureVerificationException $e) {
            Log::channel('payment')->error('Invalid webhook signature');
            return response()->json(['error' => 'Invalid signature'], 400);
        }

        Log::channel('payment')->info('Webhook received', [
            'type' => $event->type,
            'id' => $event->id,
        ]);

        switch ($event->type) {
            case 'payment_intent.succeeded':
                $paymentIntent = $event->data->object;
                // Shop orders: completes the order even if the buyer closed the page after paying
                if (!empty($paymentIntent->metadata->order_id)) {
                    $checkout->markPaid($paymentIntent);
                } else {
                    Payment::updateOrCreate(
                        ['stripe_id' => $paymentIntent->id],
                        [
                            'amount' => $paymentIntent->amount,
                            'currency' => $paymentIntent->currency,
                            'status' => 'succeeded',
                            'email' => $paymentIntent->receipt_email ?? '',
                            'data' => json_encode($paymentIntent),
                        ]
                    );
                }
                Log::channel('payment')->info('Payment succeeded via webhook', [
                    'stripe_id' => $paymentIntent->id,
                ]);
                break;

            case 'payment_intent.payment_failed':
                $paymentIntent = $event->data->object;
                Payment::updateOrCreate(
                    ['stripe_id' => $paymentIntent->id],
                    [
                        'amount' => $paymentIntent->amount,
                        'currency' => $paymentIntent->currency,
                        'status' => 'failed',
                        'email' => $paymentIntent->receipt_email ?? '',
                        'order_id' => $paymentIntent->metadata->order_id ?? null,
                        'data' => json_encode($paymentIntent),
                    ]
                );
                Log::channel('payment')->warning('Payment failed via webhook', [
                    'stripe_id' => $paymentIntent->id,
                    'error' => $paymentIntent->last_payment_error ?? null,
                ]);
                break;

            default:
                Log::channel('payment')->debug('Unhandled webhook event', [
                    'type' => $event->type,
                ]);
        }

        return response()->json(['status' => 'received']);
    }
}
