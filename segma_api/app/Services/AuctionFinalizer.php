<?php

namespace App\Services;

use App\Events\AuctionEnded;
use App\Models\Admin;
use App\Models\Auction;
use App\Models\User;
use Illuminate\Support\Facades\Log;

/**
 * The one place an auction is finished, whether an admin clicks "End auction"
 * or the scheduler closes it when time runs out. It marks the auction ended,
 * tells viewers, congratulates the winner and tells every admin the result.
 * Safe to call twice: only the first call (the transition to "ended") acts.
 */
class AuctionFinalizer
{
    public function __construct(
        private NotificationService $notifications,
        private TelegramNotifier $telegram,
    ) {
    }

    /**
     * @param bool $endNow true when an admin ends it early (end time = now)
     * @return bool true if this call ended the auction
     */
    public function finalize(Auction $auction, bool $endNow = false): bool
    {
        if ($auction->stream_status === 'ended') {
            return false;
        }

        $auction->update(array_filter([
            'stream_status' => 'ended',
            'ends_at' => $endNow ? now() : null,
        ], fn ($v) => $v !== null));

        $auction->load(['watch', 'winner']);
        broadcast(new AuctionEnded($auction));

        $title = $auction->watch->title ?? 'a watch';
        $price = '$' . number_format((float) $auction->current_bid, 2);

        if ($auction->winner_id) {
            // The winner
            $this->notifications->send(
                $auction->winner_id,
                'auction_won',
                '🏆 You won the auction!',
                "Congratulations! You won the auction for {$title} with a bid of {$price}.",
                ['auction_id' => $auction->id]
            );
        }

        // Every admin: who won (or that it did not sell)
        $winner = $auction->winner;
        $winnerName = $winner ? trim($winner->first_name . ' ' . mb_substr((string) $winner->last_name, 0, 1) . ($winner->last_name ? '.' : '')) : null;
        foreach (User::whereIn('email', Admin::pluck('email'))->pluck('id') as $adminId) {
            $this->notifications->send(
                $adminId,
                'auction_result',
                $winner ? "🏆 {$title} sold" : "Auction ended without bids",
                $winner
                    ? "{$title} was won by {$winnerName} for {$price}. See the winner's details in Dashboard → Auctions → Manage."
                    : "The auction for {$title} ended with no bids.",
                ['auction_id' => $auction->id, 'winner_id' => $auction->winner_id, 'amount' => (float) $auction->current_bid, 'admin' => true]
            );
        }

        // Phone alert for the owner when the auction has a winner (queued; no-op until configured)
        $this->telegram->auctionWon($auction);

        Log::channel('auction')->info('Auction finalized', [
            'auction_id' => $auction->id,
            'winner_id' => $auction->winner_id,
            'amount' => $auction->current_bid,
        ]);

        return true;
    }
}
