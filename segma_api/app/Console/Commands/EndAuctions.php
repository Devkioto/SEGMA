<?php

namespace App\Console\Commands;

use App\Events\AuctionEnded;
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

        $count = 0;
        $this->withProgressBar($auctions, function ($auction) use (&$count) {
           $auction->update([
                'stream_status' => 'ended',
            ]);

           broadcast(new AuctionEnded($auction));
           $count++;
        });

        Log::channel('auction')->info("Ended {$count} auction(s)", [
            'count' => $count,
        ]);

        $this->newLine();
        $this->info("Ended {$count} auction(s)");
    }
}
