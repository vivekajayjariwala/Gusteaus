import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const Navbar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();

  const isActive = (path) => {
    return location.pathname === path
      ? "text-white border-b-2 border-white"
      : "text-gray-400 hover:text-white";
  };

  return (
    <nav className="border-b border-gray-800">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="text-2xl font-light tracking-wider">
            GUESTEAU'S
          </Link>

          <div className="flex items-center space-x-8">
            <Link
              to="/"
              className={`text-sm font-medium transition-colors duration-200 ${isActive(
                "/"
              )}`}
            >
              Menu
            </Link>
            {/* <Link
              to="/cart"
              className={`text-sm font-medium transition-colors duration-200 ${isActive(
                "/cart"
              )}`}
            >
              Cart
            </Link> */}
            <Link
              to="/feedback"
              className={`text-sm font-medium transition-colors duration-200 ${isActive(
                "/feedback"
              )}`}
            >
              Feedback
            </Link>

            {user ? (
              <>
                <Link
                  to="/profile"
                  className={`text-sm font-medium transition-colors duration-200 ${isActive(
                    "/profile"
                  )}`}
                >
                  Profile
                </Link>
                {user && user.role === "admin" && (
                  <Link
                    to="/admin"
                    className={`text-sm font-medium transition-colors duration-200 ${isActive(
                      "/admin"
                    )}`}
                  >
                    Admin Dashboard
                  </Link>
                )}
                {user && user.role === "admin" && (
                  <Link
                    to="/admin/users"
                    className={`text-sm font-medium transition-colors duration-200 ${isActive(
                      "/admin/users"
                    )}`}
                  >
                    Users
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="text-sm font-medium text-gray-400 hover:text-white transition-colors duration-200"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`text-sm font-medium transition-colors duration-200 ${isActive(
                    "/login"
                  )}`}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className={`text-sm font-medium transition-colors duration-200 ${isActive(
                    "/register"
                  )}`}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
