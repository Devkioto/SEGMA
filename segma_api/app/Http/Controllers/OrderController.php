<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Support\Facades\Auth;

class OrderController extends Controller
{
    // Create order with status 'pending' and order items
    public function createOrder(Request $request)
    {
        $request->validate([
            'items' => 'required|array',
            'shipping_address' => 'required|string',
        ]);

        // Create order with status 'pending'
        $order = Order::create([
            'user_id' => Auth::id(),
            'status' => 'pending_payment',
            'shipping_address' => $request->shipping_address,
        ]);

        // Create order items
        foreach ($request->items as $item) {
            OrderItem::create([
                'order_id' => $order->id,
                'watch_id' => $item['watch_id'],
                'quantity' => $item['quantity'],
                'price' => $item['price'],
            ]);
        }

        return response()->json([
            'order_id' => $order->id,
            'message' => 'Order created',
        ]);
    }

    // Mark order as paid
    public function completeOrder($orderId)
    {
        $order = Order::where('user_id', Auth::id())->findOrFail($orderId);

        $order->update(['status' => 'paid']);

        return response()->json(['status' => 'success']);
    }

    // Get all orders of the authenticated user
    public function getUserOrders()
    {
        $orders = Order::where('user_id', Auth::id())->get();

        return response()->json($orders);
    }
}
