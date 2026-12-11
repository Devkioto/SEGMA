<?php

namespace App\Services;

use App\Jobs\SendTelegramMessage;
use App\Models\Auction;
use App\Models\IdentityVerification;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\Log;

/**
 * Phone alerts for the shop owner through a Telegram bot: paid orders, identity
 * checks to review and auction winners. Does nothing until TELEGRAM_BOT_TOKEN and
 * TELEGRAM_CHAT_ID are set. A Telegram problem is logged and never breaks the
 * action that triggered it.
 */
class TelegramNotifier
{
    public function enabled(): bool
    {
        return (bool) (config('services.telegram.bot_token') && config('services.telegram.chat_id'));
    }

    /** "New order" alert, sent once when an order's payment succeeds. */
    public function orderPaid(Order $order, int $amountCents): void
    {
        $this->safely('order', $order->id, function () use ($order, $amountCents) {
            $order->loadMissing(['user', 'payment', 'watches']);

            $customer = $order->payment?->billing_name ?: $this->fullName($order->user) ?: 'A customer';
            $email = $order->payment?->email ?: $order->user?->email;

            // "• Constellation (Co-Axial 39mm) × 2 · $6,400.00": subtitle tells apart watches with the same title
            $items = $order->watches
                ->map(fn ($w) => '• ' . $this->e($w->title)
                    . ($w->subTitle ? ' <i>(' . $this->e($w->subTitle) . ')</i>' : '')
                    . ($w->pivot->quantity > 1 ? " × {$w->pivot->quantity}" : '')
                    . ' · ' . $this->money((float) $w->pivot->price))
                ->implode("\n");

            $lines = [
                "🛒 <b>New order #{$order->id}</b> — <b>" . $this->money($amountCents / 100) . '</b>',
                '',
                $this->e($customer) . ($email ? ' · ' . $this->e($email) : ''),
                $items,
            ];
            if ($order->shipping_address) {
                $lines[] = '';
                $lines[] = '📦 ' . $this->e($order->shipping_address);
            }

            return $lines;
        });
    }

    /**
     * "ID to review" alert. On purpose no document number, birth date or photos:
     * those stay in the encrypted admin view, not in a chat app.
     */
    public function identitySubmitted(IdentityVerification $verification, User $user): void
    {
        $this->safely('identity', $verification->id, function () use ($verification, $user) {
            $document = [
                'passport' => 'Passport',
                'id_card' => 'ID card',
                'driver_license' => "Driver's license",
            ][$verification->document_type] ?? 'Document';

            $legal = trim("{$verification->legal_first_name} {$verification->legal_last_name}");

            return [
                '🪪 <b>New identity verification</b>',
                '',
                $this->e($legal ?: $this->fullName($user)) . ' · ' . $this->e($user->email),
                $this->e($document) . ' · ' . $this->e($verification->country),
                '',
                'Review it before they can bid: Dashboard → Verifications.',
            ];
        });
    }

    /** "Member listed a watch" alert: something for the admins to review. */
    public function listingSubmitted(\App\Models\Watch $watch, User $seller): void
    {
        $this->safely('listing', $watch->id, fn () => [
            '⌚ <b>New watch to review</b>',
            '',
            $this->e($watch->title) . ' · $' . number_format((float) $watch->price, 2),
            'Seller: ' . $this->e($this->fullName($seller)) . ' · ' . $this->e($seller->email),
            '',
            'Review it: Dashboard → Member listings.',
        ]);
    }

    /** "Auction won" alert, sent once when an auction with a winner is finalized. */
    public function auctionWon(Auction $auction): void
    {
        if (!$auction->winner_id) {
            return;
        }

        $this->safely('auction', $auction->id, function () use ($auction) {
            $auction->loadMissing(['watch', 'winner']);
            $watch = $auction->watch;
            $winner = $auction->winner;

            return [
                "🏆 <b>Auction won — " . $this->money((float) $auction->current_bid) . '</b>',
                '',
                $this->e($watch->title ?? 'A watch')
                    . ($watch?->subTitle ? ' <i>(' . $this->e($watch->subTitle) . ')</i>' : ''),
                'Winner: ' . $this->e($this->fullName($winner) ?: 'A member') . ($winner?->email ? ' · ' . $this->e($winner->email) : ''),
                ((int) $auction->number_of_bids) . ' ' . ((int) $auction->number_of_bids === 1 ? 'bid' : 'bids'),
            ];
        });
    }

    /** Builds the lines, queues the message, and swallows/logs any problem. */
    private function safely(string $kind, int|string|null $id, callable $buildLines): void
    {
        if (!$this->enabled()) {
            return;
        }

        try {
            SendTelegramMessage::dispatch(implode("\n", $buildLines()), $this->adminButton());
        } catch (\Throwable $e) {
            Log::warning("Telegram {$kind} alert not queued", ['id' => $id, 'error' => $e->getMessage()]);
        }
    }

    /** Telegram only accepts public https links in buttons (not localhost). */
    private function adminButton(): array
    {
        $url = rtrim((string) config('app.frontend_url'), '/') . '/dashboard';

        return str_starts_with($url, 'https://') ? [['text' => 'Open admin', 'url' => $url]] : [];
    }

    private function fullName(?User $user): string
    {
        return $user ? trim("{$user->first_name} {$user->last_name}") : '';
    }

    private function money(float $amount): string
    {
        return '$' . number_format($amount, 2);
    }

    private function e(mixed $value): string
    {
        return htmlspecialchars((string) $value, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
}
