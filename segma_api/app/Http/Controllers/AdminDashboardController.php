<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use App\Models\Category;
use App\Models\Auction;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Models\Watch;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AdminDashboardController extends Controller
{
    private const RANGES = [7, 30, 90, 365];

    public function stats(Request $request)
    {
        $days = (int) $request->query('range', 30);
        if (!in_array($days, self::RANGES, true)) {
            $days = 30;
        }

        $end = Carbon::today()->endOfDay();
        $start = Carbon::today()->subDays($days - 1)->startOfDay();
        $prevStart = $start->copy()->subDays($days);
        $prevEnd = $start->copy()->subSecond();

        // Money actually kept: succeeded payments (refunded ones flip to "refunded")
        $paid = fn () => Payment::where('status', 'succeeded');

        $revenueByDay = $paid()->whereBetween('created_at', [$start, $end])
            ->selectRaw('DATE(created_at) as day, SUM(amount) as cents, COUNT(order_id) as orders')
            ->groupBy('day')->get()->keyBy('day');

        $usersByDay = User::whereBetween('created_at', [$start, $end])
            ->selectRaw('DATE(created_at) as day, COUNT(*) as n')
            ->groupBy('day')->pluck('n', 'day');

        $series = [];
        for ($d = $start->copy(); $d <= $end; $d->addDay()) {
            $key = $d->toDateString();
            $series[] = [
                'date' => $key,
                'revenue' => round(((int) ($revenueByDay[$key]->cents ?? 0)) / 100, 2),
                'orders' => (int) ($revenueByDay[$key]->orders ?? 0),
                'users' => (int) ($usersByDay[$key] ?? 0),
            ];
        }

        $revenue = round($paid()->whereBetween('created_at', [$start, $end])->sum('amount') / 100, 2);
        $prevRevenue = round($paid()->whereBetween('created_at', [$prevStart, $prevEnd])->sum('amount') / 100, 2);
        $orders = $paid()->whereNotNull('order_id')->whereBetween('created_at', [$start, $end])->count();
        $prevOrders = $paid()->whereNotNull('order_id')->whereBetween('created_at', [$prevStart, $prevEnd])->count();
        $orderRevenue = round($paid()->whereNotNull('order_id')->whereBetween('created_at', [$start, $end])->sum('amount') / 100, 2);
        $prevOrderRevenue = round($paid()->whereNotNull('order_id')->whereBetween('created_at', [$prevStart, $prevEnd])->sum('amount') / 100, 2);
        $newUsers = User::whereBetween('created_at', [$start, $end])->count();
        $prevUsers = User::whereBetween('created_at', [$prevStart, $prevEnd])->count();

        // Where paid orders stand right now
        $fulfillment = Order::where('status', 'paid')
            ->selectRaw("COALESCE(fulfillment_status, 'unfulfilled') as stage, COUNT(*) as n")
            ->groupBy('stage')->pluck('n', 'stage');

        $topWatches = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->join('watches', 'watches.id', '=', 'order_items.watch_id')
            ->where('orders.status', 'paid')
            ->groupBy('watches.id', 'watches.title', 'watches.main_img')
            ->selectRaw('watches.id, watches.title, watches.main_img, SUM(order_items.quantity) as units, SUM(order_items.price) as revenue')
            ->orderByDesc('revenue')
            ->limit(5)
            ->get()
            ->map(fn ($w) => [
                'id' => $w->id,
                'title' => $w->title,
                'main_img' => $w->main_img ? asset('storage/' . $w->main_img) : null,
                'units' => (int) $w->units,
                'revenue' => round((float) $w->revenue, 2),
            ]);

        $categoryCounts = Category::query()
            ->withCount('watches')
            ->orderByDesc('watches_count')
            ->limit(6)
            ->get(['id', 'name', 'watches_count']);

        $recentOrders = Order::query()
            ->where('status', '!=', 'pending_payment')
            ->with([
                'user',
                'payment',
                'watches' => fn($query) => $query->withPivot('price', 'quantity'),
            ])
            ->latest()
            ->limit(6)
            ->get();

        return response()->json([
            'range' => $days,
            'series' => $series,
            'kpis' => [
                'revenue' => ['value' => $revenue, 'previous' => $prevRevenue],
                'orders' => ['value' => $orders, 'previous' => $prevOrders],
                'average_order' => [
                    'value' => $orders ? round($orderRevenue / $orders, 2) : 0,
                    'previous' => $prevOrders ? round($prevOrderRevenue / $prevOrders, 2) : 0,
                ],
                'new_users' => ['value' => $newUsers, 'previous' => $prevUsers],
            ],
            'pipeline' => [
                'unfulfilled' => (int) ($fulfillment['unfulfilled'] ?? 0),
                'processing' => (int) ($fulfillment['processing'] ?? 0),
                'shipped' => (int) ($fulfillment['shipped'] ?? 0),
                'delivered' => (int) ($fulfillment['delivered'] ?? 0),
                'awaiting_payment' => Order::where('status', 'pending_payment')->where('created_at', '>=', now()->subDay())->count(),
                'refunded' => Order::where('status', 'refunded')->count(),
            ],
            'stock' => [
                'healthy' => Watch::where('stock', '>', 3)->count(),
                'low' => Watch::whereBetween('stock', [1, 3])->count(),
                'out' => Watch::where('stock', '<=', 0)->count(),
                'units' => (int) Watch::sum('stock'),
                'value' => round((float) Watch::selectRaw('SUM(price * GREATEST(stock, 0)) as v')->value('v'), 2),
            ],
            'top_watches' => $topWatches,
            'total_watches' => Watch::count(),
            'total_users' => User::count(),
            'total_orders' => Order::where('status', '!=', 'pending_payment')->count(),
            'total_revenue' => round($paid()->sum('amount') / 100, 2),
            'live_auctions' => Auction::where('stream_status', 'live')->count(),
            'low_stock_watches' => Watch::query()
                ->where('stock', '<=', 3)
                ->orderBy('stock')
                ->limit(5)
                ->get(['id', 'title', 'stock', 'main_img'])
                ->map(fn($watch) => [
                    'id' => $watch->id,
                    'title' => $watch->title,
                    'stock' => $watch->stock,
                    'main_img' => $watch->main_img_url,
                ]),
            'category_counts' => $categoryCounts,
            'recent_orders' => OrderResource::collection($recentOrders)->resolve(),
        ]);
    }
}
