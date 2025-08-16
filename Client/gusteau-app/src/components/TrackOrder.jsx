import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const TrackOrder = () => {
  const navigate = useNavigate();
  const [orderId, setOrderId] = useState('');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const wsRef = useRef(null);

  useEffect(() => {
    if (!orderId) {
      navigate('/');
      return;
    }

    // Initial fetch
    fetchOrderDetails();

    // Set up WebSocket connection
    const wsUrl = process.env.REACT_APP_API_URL || 'http://localhost:8080';
    wsRef.current = new WebSocket(wsUrl.replace(/^http/, 'ws') + '/ws');

    wsRef.current.onopen = () => {
      // Authenticate as customer
      wsRef.current.send(JSON.stringify({
        type: 'auth',
        isAdmin: false,
        orderId: orderId
      }));
    };

    wsRef.current.onmessage = (event) => {
      const updatedOrder = JSON.parse(event.data);
      if (updatedOrder.order_id === orderId) {
        setOrder(updatedOrder);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
      setError('Connection error. Please refresh the page.');
    };

    wsRef.current.onclose = () => {
      console.log('WebSocket connection closed');
      // Attempt to reconnect after 5 seconds
      setTimeout(() => {
        if (wsRef.current.readyState === WebSocket.CLOSED) {
          wsRef.current = new WebSocket(wsUrl.replace(/^http/, 'ws') + '/ws');
        }
      }, 5000);
    };

    // Cleanup
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [orderId, navigate]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}/orders/${orderId}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          setError('Order not found');
          return;
        }
        throw new Error('Failed to fetch order details');
      }

      const data = await response.json();
      setOrder(data);
      setError('');
    } catch (error) {
      // Only show error if we don't have any order data yet
      if (!order) {
        setError(error.message || 'Failed to fetch order details');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Render your component content here */}
    </div>
  );
};

export default TrackOrder; 