<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Stripe\Stripe;
use Stripe\PaymentIntent;
use Stripe\Exception\ApiErrorException;
use Stripe\Webhook;
use App\Models\Payment;
use Illuminate\Support\Facades\Log;

class PaymentController extends Controller
{
    public function createIntent(Request $request)
    {
        Stripe::setApiKey(config('services.stripe.secret'));

        $request->validate([
            'amount' => 'required|integer|min:1',
            'currency' => 'required|string|size:3',
            'email' => 'required|email',
        ]);

        $intent = PaymentIntent::create([
            'amount' => $request->amount,
            'currency' => $request->currency,
            'receipt_email' => $request->email,
            'payment_method_types' => ['card'],
        ]);

        Log::channel('payment')->info('Payment intent created', [
            'id' => $intent->id,
            'amount' => $request->amount,
            'currency' => $request->currency,
        ]);

        return response()->json($intent);
    }

    public function confirmPayment(Request $request)
    {
        $validated = $request->validate([
            'payment_id'      => 'required|string|unique:payments,stripe_id',
            'billing_name'    => 'nullable|string|max:255',
            'billing_address' => 'nullable|string|max:500',
        ]);

        // Verify the payment directly with Stripe — never trust client-supplied status/amount
        Stripe::setApiKey(config('services.stripe.secret'));

        try {
            $intent = PaymentIntent::retrieve($validated['payment_id']);
        } catch (ApiErrorException $e) {
            Log::channel('payment')->error('Stripe retrieve failed', ['error' => $e->getMessage()]);
            return response()->json(['error' => 'Payment not found'], 404);
        }

        $payment = Payment::create([
            'stripe_id'       => $intent->id,
            'amount'          => $intent->amount,
            'currency'        => $intent->currency,
            'status'          => $intent->status,
            'email'           => $intent->receipt_email ?? $request->user()?->email,
            'billing_name'    => $validated['billing_name'] ?? null,
            'billing_address' => $validated['billing_address'] ?? null,
            'data'            => json_encode($intent),
        ]);

        Log::channel('payment')->info('Payment confirmed', [
            'payment_id' => $payment->id,
            'stripe_id'  => $intent->id,
            'status'     => $intent->status,
        ]);

        return response()->json(['status' => 'success', 'payment' => $payment]);
    }

    public function handleWebhook(Request $request)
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
                Payment::updateOrCreate(
                    ['stripe_id' => $paymentIntent->id],
                    [
                        'amount' => $paymentIntent->amount,
                        'currency' => $paymentIntent->currency,
                        'status' => 'succeeded',
                        'email' => $paymentIntent->receipt_email,
                        'data' => json_encode($paymentIntent),
                    ]
                );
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
                        'email' => $paymentIntent->receipt_email,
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
