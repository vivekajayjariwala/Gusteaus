import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const OrderTracking = () => {
  const { orderId } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setError('Please log in to track your order');
      setLoading(false);
      return;
    }

    const fetchOrder = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}/orders/${orderId}`);
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || 'Failed to fetch order details');
        }
        const data = await response.json();
        setOrder(data);
        setError(''); // Clear any previous errors
      } catch (err) {
        console.error('Error fetching order:', err);
        setError(err.message || 'Failed to fetch order details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    // Initial fetch
    fetchOrder();

    // Set up polling for real-time updates
    const pollInterval = setInterval(fetchOrder, 5000); // Poll every 5 seconds

    return () => clearInterval(pollInterval);
  }, [orderId, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-light">Loading order details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto text-center">
        <div className="bg-red-900 bg-opacity-50 text-red-200 px-4 py-3 rounded mb-6">
          {error}
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto text-center">
        <div className="bg-yellow-900 bg-opacity-50 text-yellow-200 px-4 py-3 rounded">
          Order not found
        </div>
      </div>
    );
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending':
        return 'bg-yellow-900 bg-opacity-50 text-yellow-200';
      case 'In Progress':
        return 'bg-blue-900 bg-opacity-50 text-blue-200';
      case 'Completed':
        return 'bg-green-900 bg-opacity-50 text-green-200';
      default:
        return 'bg-gray-900 bg-opacity-50 text-gray-200';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'Pending':
        return 'Order Received';
      case 'In Progress':
        return 'Preparing Your Order';
      case 'Completed':
        return 'Ready for Pickup';
      default:
        return status;
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-light mb-4">Order #{order.order_id}</h2>
        <p className="text-gray-400">Track your order status</p>
      </div>

      <div className="border border-gray-800 p-6 mb-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="text-gray-400">Order Time</p>
            <p className="text-white">{new Date(order.created_at).toLocaleString()}</p>
          </div>
          <div className="text-right">
            <p className="text-gray-400">Total Amount</p>
            <p className="text-white text-lg">${order.total_price.toFixed(2)}</p>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-400 mb-2">Items:</h3>
          <ul className="space-y-2">
            {order.items.map((item, index) => (
              <li key={index} className="text-gray-300">
                {item.quantity}x {item.name}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <div className="absolute left-0 top-0 h-full w-0.5 bg-gray-800"></div>
          <div className="space-y-8">
            <div className="relative pl-4">
              <div className="absolute left-0 top-0 w-3 h-3 rounded-full bg-white"></div>
              <div className="text-white">Order Placed</div>
              <div className="text-sm text-gray-400">
                {new Date(order.created_at).toLocaleString()}
              </div>
            </div>

            <div className="relative pl-4">
              <div className={`absolute left-0 top-0 w-3 h-3 rounded-full ${
                order.order_status !== 'Pending'
                  ? 'bg-white'
                  : 'bg-gray-800'
              }`}></div>
              <div className="text-white">Order Confirmed</div>
              <div className="text-sm text-gray-400">
                {new Date(order.created_at).toLocaleString()}
              </div>
            </div>

            <div className="relative pl-4">
              <div className={`absolute left-0 top-0 w-3 h-3 rounded-full ${
                order.order_status === 'In Progress' || order.order_status === 'Completed'
                  ? 'bg-white'
                  : 'bg-gray-800'
              }`}></div>
              <div className="text-white">Preparing Your Order</div>
              <div className="text-sm text-gray-400">
                {order.order_status === 'In Progress' || order.order_status === 'Completed'
                  ? 'In Progress'
                  : 'Pending'}
              </div>
            </div>

            <div className="relative pl-4">
              <div className={`absolute left-0 top-0 w-3 h-3 rounded-full ${
                order.order_status === 'Completed'
                  ? 'bg-white'
                  : 'bg-gray-800'
              }`}></div>
              <div className="text-white">Ready for Pickup</div>
              <div className="text-sm text-gray-400">
                {order.order_status === 'Completed'
                  ? new Date(order.created_at).toLocaleString()
                  : 'Pending'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center">
        <p className="text-gray-400">
          Current Status:{' '}
          <span className={`inline-block px-3 py-1 text-sm rounded-full ${getStatusColor(order.order_status)}`}>
            {getStatusText(order.order_status)}
          </span>
        </p>
      </div>
    </div>
  );
};

export default OrderTracking; 