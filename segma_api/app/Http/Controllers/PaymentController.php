<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Stripe\Stripe;
use Stripe\PaymentIntent;
use App\Models\Payment;

class PaymentController extends Controller
{
    public function createIntent(Request $request)
    {
        Stripe::setApiKey(env('STRIPE_SECRET'));

        $request->validate([
            'amount' => 'required|integer|min:1',
            'currency' => 'required|string|size:3',
            'email' => 'required|email',
        ]);

        $intent = PaymentIntent::create([
            'amount' => $request->amount,
            'currency' => $request->currency,
            'receipt_email' => $request->email,
        ]);

        return response()->json($intent);
    }

    public function confirmPayment(Request $request)
    {
        $validated = $request->validate([
            'payment_id' => 'required|string|unique:payments,stripe_id',
            'amount' => 'required|integer|min:1',
            'currency' => 'required|string|size:3',
            'email' => 'required|email',
            'status' => 'required|string',
            'billing_name' => 'nullable|string',
            'billing_address' => 'nullable|string',
        ]);

        $payment = Payment::create([
            'stripe_id' => $validated['payment_id'],
            'amount' => $validated['amount'], // in cents
            'currency' => $validated['currency'],
            'status' => $validated['status'],
            'email' => $validated['email'],
            'billing_name' => $validated['billing_name'] ?? null,
            'billing_address' => $validated['billing_address'] ?? null,
            'data' => $request->input('data', null), // optional raw data
        ]);

        return response()->json(['status' => 'success', 'payment' => $payment]);
    }
}
