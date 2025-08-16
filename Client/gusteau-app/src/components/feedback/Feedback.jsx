import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const Feedback = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    rating: 5,
    comment: '',
    order_id: '',
  });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) {
      fetchOrders();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      // TODO: Implement API call to fetch user's completed orders
      // For now, using mock data
      const mockOrders = [
        {
          order_id: 1,
          created_at: '2024-04-01T12:00:00Z',
          total_price: 45.97,
        },
        // Add more mock orders as needed
      ];
      setOrders(mockOrders);
    } catch (err) {
      setError('Failed to fetch orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      // TODO: Implement API call to submit feedback
      setSuccess('Thank you for your feedback!');
      setFormData({
        rating: 5,
        comment: '',
        order_id: '',
      });
    } catch (err) {
      setError('Failed to submit feedback. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-light">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-light mb-4">Share Your Experience</h2>
        <p className="text-gray-400">We value your feedback to improve our service</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-900 bg-opacity-50 text-red-200 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-900 bg-opacity-50 text-green-200 px-4 py-3 rounded">
            {success}
          </div>
        )}

        <div>
          <label htmlFor="order_id" className="block text-sm font-medium text-gray-400 mb-2">
            Select Order
          </label>
          <select
            id="order_id"
            name="order_id"
            value={formData.order_id}
            onChange={handleChange}
            required
            className="w-full px-4 py-2 bg-transparent text-white rounded-none border-b border-gray-800 focus:outline-none focus:border-white transition-colors duration-200"
          >
            <option value="">Choose an order</option>
            {orders.map(order => (
              <option key={order.order_id} value={order.order_id}>
                Order #{order.order_id} - ${order.total_price.toFixed(2)} - {new Date(order.created_at).toLocaleDateString()}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">
            Rating
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, rating: star }))}
                className={`text-2xl focus:outline-none transition-colors duration-200 ${
                  star <= formData.rating ? 'text-yellow-400' : 'text-gray-600'
                }`}
              >
                ★
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="comment" className="block text-sm font-medium text-gray-400 mb-2">
            Your Feedback
          </label>
          <textarea
            id="comment"
            name="comment"
            value={formData.comment}
            onChange={handleChange}
            required
            rows="4"
            className="w-full px-4 py-2 bg-transparent text-white rounded-none border-b border-gray-800 focus:outline-none focus:border-white transition-colors duration-200"
            placeholder="Tell us about your experience..."
          ></textarea>
        </div>

        <button
          type="submit"
          className="w-full py-3 px-4 bg-white text-black font-medium hover:bg-gray-200 transition-colors duration-200"
        >
          Submit Feedback
        </button>
      </form>

      {!user && (
        <div className="mt-6 text-center">
          <p className="text-gray-400">
            Please{' '}
            <a href="/login" className="text-white hover:text-gray-300 transition-colors duration-200">
              log in
            </a>{' '}
            to submit feedback
          </p>
        </div>
      )}
    </div>
  );
};

export default Feedback; 