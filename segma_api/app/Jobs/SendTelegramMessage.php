<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Sends one message to the admin's Telegram chat. Runs on the queue so a slow or
 * failing Telegram never affects checkout; retried a few times, then logged.
 */
class SendTelegramMessage implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable;

    public int $tries = 3;
    public array $backoff = [10, 60];

    /**
     * @param string $html Message text (Telegram HTML: <b>, <i>, <a>; everything else escaped)
     * @param array<int, array{text: string, url: string}> $buttons Optional link buttons under the message
     */
    public function __construct(public string $html, public array $buttons = [])
    {
    }

    public function handle(): void
    {
        $token = config('services.telegram.bot_token');
        $chatId = config('services.telegram.chat_id');
        if (!$token || !$chatId) {
            return;
        }

        $payload = [
            'chat_id' => $chatId,
            'text' => $this->html,
            'parse_mode' => 'HTML',
            'disable_web_page_preview' => true,
        ];
        if ($this->buttons) {
            $payload['reply_markup'] = json_encode([
                'inline_keyboard' => [array_map(fn ($b) => ['text' => $b['text'], 'url' => $b['url']], $this->buttons)],
            ]);
        }

        $response = Http::timeout(10)->asForm()->post("https://api.telegram.org/bot{$token}/sendMessage", $payload);

        if ($response->failed()) {
            // Never log the URL: it contains the bot token
            Log::warning('Telegram message failed', [
                'status' => $response->status(),
                'description' => $response->json('description'),
            ]);
            $response->throw();
        }
    }
}
