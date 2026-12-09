<?php

namespace App\Services;

use App\Jobs\SendTelegramMessage;
use App\Models\Order;
use Illuminate\Support\Facades\Log;

/**
 * Phone alerts for the shop owner through a Telegram bot.
 * Does nothing until TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set.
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
        if (!$this->enabled()) {
            return;
        }

        try {
            $order->loadMissing(['user', 'payment', 'watches']);
            $e = fn ($v) => htmlspecialchars((string) $v, ENT_QUOTES | ENT_HTML5, 'UTF-8');

            $customer = $order->payment?->billing_name
                ?: trim(($order->user?->first_name ?? '') . ' ' . ($order->user?->last_name ?? ''))
                ?: 'A customer';
            $email = $order->payment?->email ?: $order->user?->email;

            // "• Constellation (Co-Axial 39mm) × 2 · $6,400.00": subtitle tells apart watches with the same title
            $items = $order->watches
                ->map(fn ($w) => '• ' . $e($w->title)
                    . ($w->subTitle ? ' <i>(' . $e($w->subTitle) . ')</i>' : '')
                    . ($w->pivot->quantity > 1 ? " × {$w->pivot->quantity}" : '')
                    . ' · $' . number_format((float) $w->pivot->price, 2))
                ->implode("\n");

            $lines = [
                "🛒 <b>New order #{$order->id}</b> — <b>$" . number_format($amountCents / 100, 2) . '</b>',
                '',
                $e($customer) . ($email ? ' · ' . $e($email) : ''),
                $items,
            ];
            if ($order->shipping_address) {
                $lines[] = '';
                $lines[] = '📦 ' . $e($order->shipping_address);
            }

            // Telegram only accepts public https links in buttons (not localhost)
            $adminUrl = rtrim((string) config('app.frontend_url'), '/') . '/dashboard';
            $buttons = str_starts_with($adminUrl, 'https://')
                ? [['text' => 'Open admin', 'url' => $adminUrl]]
                : [];

            SendTelegramMessage::dispatch(implode("\n", $lines), $buttons);
        } catch (\Throwable $e) {
            Log::warning('Telegram order alert not queued', ['order_id' => $order->id, 'error' => $e->getMessage()]);
        }
    }
}
