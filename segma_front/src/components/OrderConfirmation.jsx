import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheckCircle, faBox, faCreditCard, faHome } from '@fortawesome/free-solid-svg-icons';
import Layout from '../components/Layout';
import Loading from '../components/Loading';

const OrderConfirmation = () => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Extract orderId from location state or URL params
  const orderId = location.state?.orderId || new URLSearchParams(location.search).get('order_id');

  useEffect(() => {
    if (!orderId) {
      navigate('/');
      return;
    }

    const fetchOrderDetails = async () => {
      try {
        // Replace with your actual API endpoint
        const response = await fetch(`/api/orders/${orderId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (!response.ok) throw new Error('Failed to fetch order details');
        
        const data = await response.json();
        setOrder(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrderDetails();
  }, [orderId, navigate]);

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-64">
          <Loading />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md text-center">
          <div className="text-red-500 text-2xl mb-4">
            <FontAwesomeIcon icon={faExclamationCircle} />
          </div>
          <h2 className="text-xl font-bold mb-2">Error Loading Order</h2>
          <p className="mb-4">{error}</p>
          <button 
            onClick={() => navigate('/orders')}
            className="bg-[#C40D2E] text-white px-4 py-2 rounded hover:bg-[#A30B25]"
          >
            View My Orders
          </button>
        </div>
      </Layout>
    );
  }

  if (!order) {
    return (
      <Layout>
        <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md text-center">
          <h2 className="text-xl font-bold mb-4">Order Not Found</h2>
          <p className="mb-4">We couldn't find details for this order.</p>
          <Link 
            to="/catalogue" 
            className="text-[#C40D2E] underline hover:opacity-80"
          >
            Continue Shopping
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto p-6">
        {/* Success Header */}
        <div className="text-center mb-10">
          <div className="text-green-500 text-5xl mb-4">
            <FontAwesomeIcon icon={faCheckCircle} />
          </div>
          <h1 className="text-3xl font-bold mb-2">Order Confirmed!</h1>
          <p className="text-lg text-gray-600">
            Thank you for your purchase. Your order #{order.id} has been received.
          </p>
        </div>

        {/* Order Summary */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-bold mb-4 border-b pb-2">Order Summary</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <h3 className="font-semibold mb-2 flex items-center">
                <FontAwesomeIcon icon={faBox} className="mr-2 text-[#C40D2E]" />
                Shipping Information
              </h3>
              <p className="text-gray-700">
                {order.shipping_address || 'Standard Shipping'}
              </p>
              <p className="text-gray-700">
                Status: <span className="font-semibold capitalize">{order.status}</span>
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2 flex items-center">
                <FontAwesomeIcon icon={faCreditCard} className="mr-2 text-[#C40D2E]" />
                Payment Information
              </h3>
              <p className="text-gray-700">
                Method: Credit Card (Stripe)
              </p>
              <p className="text-gray-700">
                Total: ${order.total.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Order Items */}
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-3">Items Ordered</h3>
            <div className="space-y-4">
              {order.items?.map(item => (
                <div key={item.id} className="flex items-center border-b pb-4">
                  <div className="w-20 h-20 bg-gray-100 rounded-md overflow-hidden mr-4">
                    <img 
                      src={item.watch?.image || '/placeholder-watch.jpg'} 
                      alt={item.watch?.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">{item.watch?.name}</h4>
                    <p className="text-gray-600 text-sm">
                      Qty: {item.quantity} × ${item.price.toFixed(2)}
                    </p>
                  </div>
                  <div className="font-semibold">
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Order Total */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between border-b pb-2 mb-2">
            <span>Subtotal:</span>
            <span>${order.subtotal?.toFixed(2) || order.total.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-b pb-2 mb-2">
            <span>Shipping:</span>
            <span>{order.shipping_cost ? `$${order.shipping_cost.toFixed(2)}` : 'Free'}</span>
          </div>
          <div className="flex justify-between border-b pb-2 mb-2">
            <span>Tax:</span>
            <span>${order.tax?.toFixed(2) || '0.00'}</span>
          </div>
          <div className="flex justify-between font-bold text-lg mt-4">
            <span>Total:</span>
            <span>${order.total.toFixed(2)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Link
            to="/catalogue"
            className="bg-white border border-[#C40D2E] text-[#C40D2E] px-6 py-3 rounded-md hover:bg-gray-50 text-center flex items-center justify-center"
          >
            <FontAwesomeIcon icon={faHome} className="mr-2" />
            Continue Shopping
          </Link>
          <Link
            to="/orders"
            className="bg-[#C40D2E] text-white px-6 py-3 rounded-md hover:bg-[#A30B25] text-center flex items-center justify-center"
          >
            <FontAwesomeIcon icon={faBox} className="mr-2" />
            View All Orders
          </Link>
        </div>
      </div>
    </Layout>
  );
};

export default OrderConfirmation;