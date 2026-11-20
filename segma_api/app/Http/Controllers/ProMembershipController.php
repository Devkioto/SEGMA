<?php

namespace App\Http\Controllers;

use App\Events\NotificationSent;
use App\Http\Resources\UserResource;
use App\Models\SegmaNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Stripe\PaymentIntent;
use Stripe\Stripe;

class ProMembershipController extends Controller
{
    // Prices in cents
    private const PLANS = [
        'monthly' => ['amount' => 1999, 'label' => '$19.99 / month'],
        'yearly'  => ['amount' => 19900, 'label' => '$199.00 / year'],
    ];

    /**
     * Create a Stripe PaymentIntent for the chosen Pro membership plan.
     */
    public function createIntent(Request $request)
    {
        $request->validate([
            'plan' => 'required|in:monthly,yearly',
        ]);

        $user = $request->user();

        if ($user->is_pro) {
            return response()->json(['message' => 'You are already a Pro member.'], 422);
        }

        Stripe::setApiKey(env('STRIPE_SECRET'));

        $plan   = $request->input('plan');
        $amount = self::PLANS[$plan]['amount'];

        $intent = PaymentIntent::create([
            'amount'        => $amount,
            'currency'      => 'usd',
            'receipt_email' => $user->email,
            'metadata'      => [
                'user_id' => $user->id,
                'type'    => 'pro_membership',
                'plan'    => $plan,
            ],
        ]);

        Log::channel('payment')->info('Pro membership intent created', [
            'user_id' => $user->id,
            'plan'    => $plan,
            'amount'  => $amount,
        ]);

        return response()->json([
            'client_secret' => $intent->client_secret,
            'amount'        => $amount,
            'plan'          => $plan,
            'label'         => self::PLANS[$plan]['label'],
        ]);
    }

    /**
     * Confirm pro membership after successful Stripe payment.
     */
    public function confirm(Request $request)
    {
        $request->validate([
            'payment_intent_id' => 'required|string',
        ]);

        Stripe::setApiKey(env('STRIPE_SECRET'));

        $user   = $request->user();
        $intent = PaymentIntent::retrieve($request->input('payment_intent_id'));

        if ($intent->status !== 'succeeded') {
            return response()->json(['message' => 'Payment has not succeeded.'], 400);
        }

        // Ensure this PaymentIntent belongs to this user
        if ((int) ($intent->metadata['user_id'] ?? 0) !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        if ($intent->metadata['type'] !== 'pro_membership') {
            return response()->json(['message' => 'Invalid payment type.'], 400);
        }

        $user->update(['is_pro' => true]);

        // Send in-app notification
        $notification = SegmaNotification::create([
            'user_id' => $user->id,
            'type'    => 'pro_activated',
            'title'   => '⭐ Welcome to SEGMA Pro!',
            'message' => 'Your Pro membership is now active. Enjoy exclusive benefits across the platform.',
            'data'    => ['plan' => $intent->metadata['plan'] ?? 'monthly'],
        ]);
        broadcast(new NotificationSent($notification));

        Log::channel('payment')->info('Pro membership activated', [
            'user_id' => $user->id,
            'plan'    => $intent->metadata['plan'] ?? null,
        ]);

        return response()->json([
            'message' => 'Pro membership activated!',
            'user'    => new UserResource($user->fresh()),
        ]);
    }
}
