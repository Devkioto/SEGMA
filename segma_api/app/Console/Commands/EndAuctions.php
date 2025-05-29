<?php

namespace App\Console\Commands;

use App\Events\AuctionEnded;
use App\Models\Auction;
use Illuminate\Console\Command;

class EndAuctions extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:end-auctions';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Command to mark auctions as ended when their end time has passed';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $auctions = Auction::where('ends_at', '<=', now())
            ->where('stream_status', '!=', 'ended')
            ->get();
        $this->withProgressBar($auctions, function ($auction) {
           $auction->update([
                'stream_status' => 'ended',
            ]);

            // Dispatch event or notification
           broadcast(new AuctionEnded($auction));
        });
        // foreach ($auctions as $auction) {
        //     // Update status
        //     $auction->update([
        //         'stream_status' => 'ended',
        //     ]);

        //     // Dispatch event or notification
        //    broadcast(new AuctionEnded($auction));
        // }
    }
}
