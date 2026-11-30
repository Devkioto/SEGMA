<?php

namespace App\Console\Commands;

use App\Services\AuctionFinalizer;
use App\Models\Auction;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class EndAuctions extends Command
{
    protected $signature = 'app:end-auctions';

    protected $description = 'Mark auctions as ended when their end time has passed';

    public function handle()
    {
        $auctions = Auction::where('ends_at', '<=', now())
            ->where('stream_status', '!=', 'ended')
            ->get();

        if ($auctions->isEmpty()) {
            Log::channel('auction')->debug('No auctions to end');
            return;
        }

        // Same finish step as the admin "End auction" button: viewers, the
        // winner and every admin are told the result.
        $finalizer = app(AuctionFinalizer::class);
        $count = 0;
        $this->withProgressBar($auctions, function ($auction) use (&$count, $finalizer) {
            if ($finalizer->finalize($auction)) {
                $count++;
            }
        });

        Log::channel('auction')->info("Ended {$count} auction(s)", [
            'count' => $count,
        ]);

        $this->newLine();
        $this->info("Ended {$count} auction(s)");
    }
}
