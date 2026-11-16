<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use Illuminate\Http\Request;
use App\Models\Order;
use App\Models\Watch;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function adminIndex()
    {
        $orders = Order::with([
            'watches' => fn($query) => $query->withPivot('price', 'quantity'),
            'user',
            'payment',
        ])->latest()->paginate(25);

        return response()->json(OrderResource::collection($orders));
    }

    public function updateFulfillment(Request $request, $orderId)
    {
        $validated = $request->validate([
            'fulfillment_status' => [
                'required',
                Rule::in(['unfulfilled', 'processing', 'shipped', 'delivered', 'cancelled']),
            ],
        ]);

        $order = Order::findOrFail($orderId);
        $order->update($validated);

        return response()->json([
            'order' => $order->fresh()->load([
                'watches' => fn($query) => $query->withPivot('price', 'quantity'),
                'user',
                'payment',
            ]),
        ]);
    }

    // Create order with status 'pending' and order items
    public function createOrder(Request $request)
    {
        $request->validate([
            'items' => 'required|array',
            'items.*.watch_id' => 'required|exists:watches,id',
            'items.*.quantity' => 'required|integer|min:1',
            'shipping_address' => 'required|string',
        ]);

        $items = collect($request->items);
        $watches = Watch::whereIn('id', $items->pluck('watch_id'))->get();

        // Attach requested quantity to each watch & check stock
        foreach ($watches as $watch) {
            $requestedQty = $items->firstWhere('watch_id', $watch->id)['quantity'] ?? 0;

            if ($watch->stock < $requestedQty) {
                return response()->json([
                    'message' => "Not enough stock for watch: {$watch->name}. Available: {$watch->stock}, requested: {$requestedQty}"
                ], 422);
            }

            $watch->requested_quantity = $requestedQty;
        }

        // Create order with status 'pending_payment'
        $order = Order::create([
            'user_id' => Auth::id(),
            'status' => 'pending_payment',
            'shipping_address' => $request->shipping_address,
        ]);

        // Attach watches with pivot data
        foreach ($watches as $watch) {
            $order->watches()->attach($watch->id, [
                'quantity' => $watch->requested_quantity,
                'price' => $watch->price * $watch->requested_quantity,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return response()->json([
            'order' => new OrderResource(
                $order->load([
                    'watches' => fn($q) => $q->withPivot('price', 'quantity'),
                    'user',
                    'payment',
                ])
            ),
            'message' => 'Order created successfully',
        ]);
    }



    // Mark order as paid
    public function completeOrder($orderId)
    {
        $order = Order::where('user_id', Auth::id())->findOrFail($orderId);

        $order->update(['status' => 'paid']);

        $order->watches->each(function ($watch) {
            $watch->decrement('stock', $watch->pivot->quantity);
        });

        return response()->json(['status' => 'success']);
    }

    // Get all orders of the authenticated user
    public function getUserOrders()
    {
        $orders = Order::with([
            'watches' => function ($query) {
                $query->withPivot('price', 'quantity');
            },
            'user',
            'payment',
        ])->where('user_id', Auth::id())->get();

        return response()->json(OrderResource::collection($orders), 200);
    }
}
