import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Cart = ({ cartItems, onUpdateQuantity, onRemoveItem }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [checkoutStep, setCheckoutStep] = useState('cart'); // cart, confirm, payment
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone_number: user?.phone_number || '',
    payment_method: 'Credit Card',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const handleCheckout = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setCheckoutStep('confirm');
  };

  const handleConfirmOrder = async () => {
    setError('');
    setLoading(true);

    try {
      // TODO: Implement API call to create order
      // For now, using mock data
      const mockOrder = {
        order_id: Math.floor(Math.random() * 1000),
        status: 'pending',
      };
      setCheckoutStep('payment');
    } catch (err) {
      setError('Failed to create order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    setError('');
    setLoading(true);

    try {
      // Create order with items
      const orderData = {
        name: formData.name,
        email: formData.email,
        phone_number: formData.phone_number,
        total_price: calculateTotal(),
        payment_method: formData.payment_method,
        items: cartItems.map(item => ({
          menu_item_id: item.menu_item_id,
          quantity: item.quantity
        }))
      };

      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create order');
      }

      navigate(`/track-order/${data.order_id}`);
    } catch (err) {
      setError(err.message || 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (checkoutStep === 'cart') {
    return (
      <div className="border border-gray-800 p-6">
        <h2 className="text-2xl font-light mb-6">Your Cart</h2>

        {cartItems.length === 0 ? (
          <p className="text-gray-400">Your cart is empty</p>
        ) : (
          <>
            <div className="space-y-4 mb-6">
              {cartItems.map((item) => (
                <div key={item.menu_item_id} className="flex items-center justify-between">
                  <div>
                    <h3 className="text-white">{item.name}</h3>
                    <p className="text-gray-400">${item.price.toFixed(2)}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onUpdateQuantity(item.menu_item_id, item.quantity - 1)}
                        className="text-gray-400 hover:text-white transition-colors duration-200"
                      >
                        -
                      </button>
                      <span className="text-white">{item.quantity}</span>
                      <button
                        onClick={() => onUpdateQuantity(item.menu_item_id, item.quantity + 1)}
                        className="text-gray-400 hover:text-white transition-colors duration-200"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => onRemoveItem(item.menu_item_id)}
                      className="text-gray-400 hover:text-white transition-colors duration-200"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-800 pt-4">
              <div className="flex justify-between mb-4">
                <span className="text-gray-400">Total</span>
                <span className="text-white text-lg">${calculateTotal().toFixed(2)}</span>
              </div>
              <button
                onClick={handleCheckout}
                className="w-full py-3 px-4 bg-white text-black font-medium hover:bg-gray-200 transition-colors duration-200"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  if (checkoutStep === 'confirm') {
    return (
      <div className="border border-gray-800 p-6">
        <h2 className="text-2xl font-light mb-6">Confirm Order</h2>

        {error && (
          <div className="bg-red-900 bg-opacity-50 text-red-200 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <form onSubmit={(e) => { e.preventDefault(); handleConfirmOrder(); }} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-400 mb-2">
              Full Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 bg-transparent text-white rounded-none border-b border-gray-800 focus:outline-none focus:border-white transition-colors duration-200"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-400 mb-2">
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 bg-transparent text-white rounded-none border-b border-gray-800 focus:outline-none focus:border-white transition-colors duration-200"
            />
          </div>

          <div>
            <label htmlFor="phone_number" className="block text-sm font-medium text-gray-400 mb-2">
              Phone Number
            </label>
            <input
              type="tel"
              id="phone_number"
              name="phone_number"
              value={formData.phone_number}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 bg-transparent text-white rounded-none border-b border-gray-800 focus:outline-none focus:border-white transition-colors duration-200"
            />
          </div>

          <div className="border-t border-gray-800 pt-4">
            <div className="flex justify-between mb-4">
              <span className="text-gray-400">Total</span>
              <span className="text-white text-lg">${calculateTotal().toFixed(2)}</span>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-white text-black font-medium hover:bg-gray-200 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing...' : 'Confirm Order'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (checkoutStep === 'payment') {
    return (
      <div className="border border-gray-800 p-6">
        <h2 className="text-2xl font-light mb-6">Payment</h2>

        {error && (
          <div className="bg-red-900 bg-opacity-50 text-red-200 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <form onSubmit={(e) => { e.preventDefault(); handlePayment(); }} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Payment Method
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="payment_method"
                  value="Credit Card"
                  checked={formData.payment_method === 'Credit Card'}
                  onChange={handleChange}
                  className="mr-2"
                />
                <span className="text-white">Credit Card</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="payment_method"
                  value="Cash"
                  checked={formData.payment_method === 'Cash'}
                  onChange={handleChange}
                  className="mr-2"
                />
                <span className="text-white">Cash on Pickup</span>
              </label>
            </div>
          </div>

          {formData.payment_method === 'Credit Card' && (
            <>
              <div>
                <label htmlFor="card_number" className="block text-sm font-medium text-gray-400 mb-2">
                  Card Number
                </label>
                <input
                  type="text"
                  id="card_number"
                  name="card_number"
                  placeholder="1234 5678 9012 3456"
                  required
                  className="w-full px-4 py-2 bg-transparent text-white rounded-none border-b border-gray-800 focus:outline-none focus:border-white transition-colors duration-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="expiry" className="block text-sm font-medium text-gray-400 mb-2">
                    Expiry Date
                  </label>
                  <input
                    type="text"
                    id="expiry"
                    name="expiry"
                    placeholder="MM/YY"
                    required
                    className="w-full px-4 py-2 bg-transparent text-white rounded-none border-b border-gray-800 focus:outline-none focus:border-white transition-colors duration-200"
                  />
                </div>

                <div>
                  <label htmlFor="cvv" className="block text-sm font-medium text-gray-400 mb-2">
                    CVV
                  </label>
                  <input
                    type="text"
                    id="cvv"
                    name="cvv"
                    placeholder="123"
                    required
                    className="w-full px-4 py-2 bg-transparent text-white rounded-none border-b border-gray-800 focus:outline-none focus:border-white transition-colors duration-200"
                  />
                </div>
              </div>
            </>
          )}

          <div className="border-t border-gray-800 pt-4">
            <div className="flex justify-between mb-4">
              <span className="text-gray-400">Total</span>
              <span className="text-white text-lg">${calculateTotal().toFixed(2)}</span>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-white text-black font-medium hover:bg-gray-200 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing Payment...' : 'Pay Now'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return null;
};

export default Cart; 