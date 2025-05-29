import React, { useEffect, useState } from 'react';
import ProfileLayout from './ProfileLayout';
import { getUserOrders } from '../../services/OrderApi';

function ProfileOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await getUserOrders();
        setOrders(res.data);
      } catch (error) {
        console.error('Error fetching orders:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  return (
    <ProfileLayout>
      <div className="flex flex-col ml-4 mr-4 mt-6">
        <p className="text-2xl font-bold mb-2">My Orders</p>

        {loading ? (
          <p className="text-gray-500">Loading orders...</p>
        ) : orders.length === 0 ? (
          <>
            <p className="text-lg text-gray-500">You haven’t placed any orders yet</p>
            <p className="text-lg text-blue-500">Search our OMEGA products and start shopping.</p>
          </>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="border border-gray-300 rounded-md p-4 shadow-sm"
              >
                <p className="font-semibold">Order #{order.id}</p>
                <p>Status: <span className="capitalize">{order.status}</span></p>
                <p>Total: ${order.total}</p>
                <p>Paid: {order.payment?.status === 'succeeded' ? 'Yes' : 'No'}</p>

                <ul className="mt-2 list-disc list-inside text-sm text-gray-700">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.watch?.name || 'Watch'} – Qty: {item.quantity} – Price: ${item.price}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </ProfileLayout>
  );
}

export default ProfileOrders;
