import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

// Semaphore implementation
class Semaphore {
  constructor(count) {
    this.count = count;
    this.waiting = [];
    this.mutex = false;
  }

  acquire() {
    return new Promise(resolve => {
      if (this.count > 0 && !this.mutex) {
        this.mutex = true;
        this.count--;
        this.mutex = false;
        resolve();
      } else {
        this.waiting.push(resolve);
      }
    });
  }

  release() {
    if (this.waiting.length > 0 && !this.mutex) {
      this.mutex = true;
      const resolve = this.waiting.shift();
      resolve();
      this.mutex = false;
    } else {
      this.count++;
    }
  }

  getCount() {
    return this.count;
  }

  getWaitingLength() {
    return this.waiting.length;
  }
}

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [updating, setUpdating] = useState(false);
  const wsRef = useRef(null);
  
  // Create semaphore instance with 6 permits
  const orderSemaphore = useRef(new Semaphore(6));
  const mutexRef = useRef({ locked: false });

  // Mutex implementation
  const acquireMutex = async () => {
    return new Promise(resolve => {
      const tryAcquire = () => {
        if (!mutexRef.current.locked) {
          mutexRef.current.locked = true;
          resolve();
        } else {
          setTimeout(tryAcquire, 10);
        }
      };
      tryAcquire();
    });
  };

  const releaseMutex = () => {
    mutexRef.current.locked = false;
  };

  // Get current number of orders in progress
  const getInProgressCount = (ordersList) => {
    return ordersList.filter(order => order.order_status === 'In Progress').length;
  };

  // Get the next pending order based on FIFO
  const getNextPendingOrder = (ordersList) => {
    return ordersList
      .filter(order => order.order_status === 'Pending')
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))[0];
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    // Initial fetch
    fetchOrders();

    // Set up WebSocket connection with retry logic
    const setupWebSocket = () => {
      const wsUrl = process.env.REACT_APP_API_URL || 'http://localhost:8080';
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsEndpoint = `${wsProtocol}//${wsUrl.replace(/^https?:\/\//, '')}/ws`;
      
      console.log('Connecting to WebSocket:', wsEndpoint);
      const ws = new WebSocket(wsEndpoint);

      ws.onopen = () => {
        console.log('WebSocket connected successfully');
        // Authenticate as admin
        ws.send(JSON.stringify({
          type: 'auth',
          isAdmin: true
        }));
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log('WebSocket message received:', message);
          
          if (message.error) {
            console.error('WebSocket error:', message.error);
            return;
          }

          if (message.type === 'order_update') {
            const updatedOrder = message.data;
            setOrders(prevOrders => {
              return prevOrders.map(order => 
                order.order_id === updatedOrder.order_id 
                  ? { ...order, ...updatedOrder }
                  : order
              );
            });
          } else if (message.type === 'order_deleted') {
            const deletedOrderId = message.data.order_id;
            setOrders(prevOrders => prevOrders.filter(order => order.order_id !== deletedOrderId));
          }
        } catch (error) {
          console.error('Error processing WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setError('WebSocket connection error. Retrying...');
      };

      ws.onclose = (event) => {
        console.log('WebSocket connection closed:', event.code, event.reason);
        setError('Connection closed. Attempting to reconnect...');
        
        // Attempt to reconnect after 3 seconds
        setTimeout(() => {
          if (ws.readyState === WebSocket.CLOSED) {
            setupWebSocket();
          }
        }, 3000);
      };

      wsRef.current = ws;
      return ws;
    };

    const ws = setupWebSocket();

    // Cleanup
    return () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    };
  }, [user, navigate]);

  const fetchOrders = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}/orders`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to fetch orders');
      }
      const data = await response.json();
      setOrders(data.orders || []);
      setError('');
    } catch (err) {
      console.error('Error fetching orders:', err);
      setError(err.message || 'Failed to fetch orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle order status updates with semaphore and mutex
  const handleStatusUpdate = async (orderId, newStatus) => {
    if (updating) return;
    
    try {
      setUpdating(true);
      setError('');

      if (!user || !user.user_id) {
        setError('You must be logged in to update orders');
        setUpdating(false);
        return;
      }

      if (newStatus === 'In Progress') {
        try {
          await orderSemaphore.current.acquire();
        } catch (error) {
          setError('No available slots for processing orders');
          setUpdating(false);
          return;
        }

        await acquireMutex();
        
        try {
          const nextOrder = getNextPendingOrder(orders);
          if (nextOrder && nextOrder.order_id !== orderId) {
            orderSemaphore.current.release();
            releaseMutex();
            setError('Cannot process this order yet. Earlier orders must be processed first.');
            setUpdating(false);
            return;
          }
        } finally {
          releaseMutex();
        }
      }

      const apiUrl = `${process.env.REACT_APP_API_URL || 'http://localhost:8080'}/orders/${orderId}`;
      const response = await fetch(apiUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          order_status: newStatus,
          staff_id: user.user_id
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update order status');
      }

      const updatedOrder = await response.json();
      
      // Update local state
      setOrders(prevOrders => 
        prevOrders.map(order => 
          order.order_id === orderId 
            ? { ...order, order_status: newStatus, staff_id: user.user_id }
            : order
        )
      );

      // If completing an order, release the semaphore
      if (newStatus === 'Completed') {
        orderSemaphore.current.release();
        
        // Try to start the next pending order after a small delay
        setTimeout(async () => {
          await acquireMutex();
          try {
            const nextOrder = getNextPendingOrder(orders);
            if (nextOrder) {
              handleStatusUpdate(nextOrder.order_id, 'In Progress');
            }
          } finally {
            releaseMutex();
          }
        }, 100);
      }

      setError('');
      setSuccess('Order status updated successfully');
      setTimeout(() => setSuccess(''), 3000);

    } catch (error) {
      console.error('Error updating order status:', error);
      setError(error.message || 'Failed to update order status');
      if (newStatus === 'In Progress') {
        orderSemaphore.current.release();
      }
      // Refresh orders to ensure consistency
      fetchOrders();
    } finally {
      setUpdating(false);
    }
  };

  // Add queue position information to orders
  const getQueueInfo = (order) => {
    if (order.order_status !== 'Pending') return null;
    
    const pendingOrders = orders
      .filter(o => o.order_status === 'Pending')
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    
    const position = pendingOrders.findIndex(o => o.order_id === order.order_id) + 1;
    return position;
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}/orders/${orderId}`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete order');
      }

      // The order will be removed from the list via WebSocket update
      setError('');
    } catch (err) {
      console.error('Error deleting order:', err);
      setError(err.message || 'Failed to delete order. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-light">Loading orders...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-light mb-4">Kitchen Dashboard</h2>
        <p className="text-gray-400">Manage and update order status</p>
        <p className="text-gray-400">
          Available slots: {orderSemaphore.current.getCount()} | 
          Waiting orders: {orderSemaphore.current.getWaitingLength()}
        </p>
      </div>

      {error && (
        <div className="bg-red-900 bg-opacity-50 text-red-200 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-900 bg-opacity-50 text-green-200 px-4 py-3 rounded mb-6">
          {success}
        </div>
      )}

      <div className="grid gap-6">
        {orders.map(order => (
          <div
            key={order.order_id}
            className="border border-gray-800 p-6 hover:border-white transition-colors duration-200"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-light">Order #{order.order_id}</h3>
                <p className="text-gray-400">Customer: {order.customer_name}</p>
                <p className="text-gray-400">
                  Time: {new Date(order.created_at).toLocaleString()}
                </p>
                {order.order_status === 'Pending' && (
                  <p className="text-yellow-400">Queue Position: {getQueueInfo(order)}</p>
                )}
              </div>
              <div className="text-right">
                <p className="text-lg font-light">${order.total_price.toFixed(2)}</p>
                <span className={`inline-block px-3 py-1 text-sm rounded-full ${
                  order.order_status === 'Pending'
                    ? 'bg-yellow-900 bg-opacity-50 text-yellow-200'
                    : order.order_status === 'In Progress'
                    ? 'bg-blue-900 bg-opacity-50 text-blue-200'
                    : 'bg-green-900 bg-opacity-50 text-green-200'
                }`}>
                  {order.order_status}
                </span>
              </div>
            </div>

            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-400 mb-2">Items:</h4>
              <ul className="space-y-2">
                {order.items.map((item, index) => (
                  <li key={index} className="text-gray-300">
                    {item.quantity}x {item.name}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex gap-4">
              {order.order_status === 'Pending' && (
                <button
                  onClick={() => handleStatusUpdate(order.order_id, 'In Progress')}
                  disabled={updating}
                  className="px-4 py-2 bg-blue-900 bg-opacity-50 text-blue-200 hover:bg-opacity-70 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updating ? 'Updating...' : 'Start Preparing'}
                </button>
              )}
              {order.order_status === 'In Progress' && (
                <button
                  onClick={() => handleStatusUpdate(order.order_id, 'Completed')}
                  disabled={updating}
                  className="px-4 py-2 bg-green-900 bg-opacity-50 text-green-200 hover:bg-opacity-70 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updating ? 'Updating...' : 'Mark as Completed'}
                </button>
              )}
            </div>

            <div className="text-right mt-4">
              <button
                className="text-red-400 hover:text-red-200 transition-colors duration-200 text-2xl font-light"
                onClick={() => handleDeleteOrder(order.order_id)}
                title="Delete Order"
              >
                ×
              </button>
            </div>
          </div>
        ))}

        {orders.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-400 text-lg">No orders to display</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard; 