<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use App\Models\Category;
use App\Models\Auction;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Models\Watch;

class AdminDashboardController extends Controller
{
    public function stats()
    {
        $categoryCounts = Category::query()
            ->withCount('watches')
            ->orderByDesc('watches_count')
            ->limit(6)
            ->get(['id', 'name', 'watches_count']);

        $recentOrders = Order::query()
            ->with([
                'user',
                'payment',
                'watches' => fn($query) => $query->withPivot('price', 'quantity'),
            ])
            ->latest()
            ->limit(5)
            ->get();

        return response()->json([
            'total_watches' => Watch::count(),
            'average_watch_price' => round((float) Watch::avg('price'), 2),
            'inventory_units' => Watch::sum('stock'),
            'total_users' => User::count(),
            'total_orders' => Order::count(),
            'total_revenue' => round(Payment::where('status', 'succeeded')->sum('amount') / 100, 2),
            'successful_payments' => Payment::where('status', 'succeeded')->count(),
            'live_auctions' => Auction::where('stream_status', 'live')->count(),
            'low_stock_watches' => Watch::query()
                ->where('stock', '<=', 3)
                ->orderBy('stock')
                ->limit(5)
                ->get(['id', 'title', 'stock'])
                ->map(fn($watch) => [
                    'id' => $watch->id,
                    'title' => $watch->title,
                    'stock' => $watch->stock,
                ]),
            'category_counts' => $categoryCounts,
            'recent_orders' => OrderResource::collection($recentOrders)->resolve(),
        ]);
    }
}
