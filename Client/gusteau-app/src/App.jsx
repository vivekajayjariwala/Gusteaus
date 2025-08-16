import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import Menu from "./components/Menu";
import Cart from "./components/Cart";
import Login from "./components/auth/Login";
import Register from "./components/auth/Register";
import Profile from "./components/profile/Profile";
import AdminDashboard from "./components/admin/AdminDashboard";
import OrderTracking from "./components/orders/OrderTracking";
import Feedback from "./components/feedback/Feedback";
import Navbar from "./components/common/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminUsers from "./components/admin/AdminUsers";
import "./App.css";

function App() {
  const [cartItems, setCartItems] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL || "http://localhost:8080/api"}/menu`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            }
          }
        );
        console.log("Response:", response);
        if (!response.ok) {
          throw new Error("Failed to fetch menu items");
        }
        const data = await response.json();
        setMenuItems(data.items);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMenuItems();
  }, []);

  const handleAddToCart = (item) => {
    setCartItems((prevItems) => {
      const existingItem = prevItems.find(
        (i) => i.menu_item_id === item.menu_item_id
      );
      if (existingItem) {
        return prevItems.map((i) =>
          i.menu_item_id === item.menu_item_id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prevItems, { ...item, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (menuItemId, newQuantity) => {
    if (newQuantity < 1) {
      handleRemoveItem(menuItemId);
    } else {
      setCartItems((prevItems) =>
        prevItems.map((item) =>
          item.menu_item_id === menuItemId
            ? { ...item, quantity: newQuantity }
            : item
        )
      );
    }
  };

  const handleRemoveItem = (menuItemId) => {
    setCartItems((prevItems) =>
      prevItems.filter((item) => item.menu_item_id !== menuItemId)
    );
  };

  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-black text-white">
          <Navbar />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route
                path="/"
                element={
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-9">
                      {loading ? (
                        <div className="text-center py-12">
                          <p className="text-gray-400 text-lg">
                            Loading menu...
                          </p>
                        </div>
                      ) : error ? (
                        <div className="text-center py-12">
                          <p className="text-red-400 text-lg">{error}</p>
                        </div>
                      ) : (
                        <Menu items={menuItems} onAddToCart={handleAddToCart} />
                      )}
                    </div>
                    <div className="lg:col-span-3">
                      <Cart
                        cartItems={cartItems}
                        onUpdateQuantity={handleUpdateQuantity}
                        onRemoveItem={handleRemoveItem}
                      />
                    </div>
                  </div>
                }
              />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/profile" element={<Profile />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <AdminUsers />
                  </ProtectedRoute>
                }
              />
              <Route path="/track-order/:orderId" element={<OrderTracking />} />
              <Route path="/feedback" element={<Feedback />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          {/* Contact Information */}
          <footer className="border-t border-gray-800 mt-12 py-8">
            <div className="container mx-auto px-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-2">
                    LOCATION
                  </h3>
                  <p className="text-gray-300">123 Rue de la Cuisine</p>
                  <p className="text-gray-300">Paris, France</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-2">
                    HOURS
                  </h3>
                  <p className="text-gray-300">Mon-Fri: 11:00 - 22:00</p>
                  <p className="text-gray-300">Sat-Sun: 10:00 - 23:00</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-2">
                    CONTACT
                  </h3>
                  <p className="text-gray-300">+33 1 23 45 67 89</p>
                  <p className="text-gray-300">reservations@guesteaus.com</p>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
