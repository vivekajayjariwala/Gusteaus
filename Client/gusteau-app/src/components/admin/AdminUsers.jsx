import React, { useState, useEffect } from "react";

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const response = await fetch("http://localhost:8080/api/admin/users");
      if (!response.ok) {
        throw new Error("Failed to fetch users");
      }
      const data = await response.json();
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const updateRole = async (userId, currentRole) => {
    const newRole = currentRole === "admin" ? "user" : "admin";
    try {
      const response = await fetch(
        `http://localhost:8080/api/admin/users/${userId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ role: newRole }),
        }
      );
      if (!response.ok) {
        throw new Error("Failed to update role");
      }
      const data = await response.json();
      setUsers(
        users.map((user) =>
          user.user_id === userId ? { ...user, role: data.role } : user
        )
      );
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-light">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-light mb-4">User Management</h2>
        <p className="text-gray-400">Manage user roles and permissions</p>
      </div>

      {error && (
        <div className="bg-red-900 bg-opacity-50 text-red-200 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      <div className="grid gap-6">
        {users.map((user) => (
          <div
            key={user.user_id}
            className="border border-gray-800 p-6 hover:border-white transition-colors duration-200"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-light">User #{user.user_id}</h3>
                <p className="text-gray-400">Name: {user.name}</p>
                <p className="text-gray-400">Email: {user.email}</p>
              </div>
              <div className="text-right">
                <span className={`inline-block px-3 py-1 text-sm rounded-full ${
                  user.role === "admin"
                    ? "bg-blue-900 bg-opacity-50 text-blue-200"
                    : "bg-gray-900 bg-opacity-50 text-gray-200"
                }`}>
                  {user.role}
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                className={`px-4 py-2 rounded transition-colors duration-200 ${
                  user.role === "admin"
                    ? "bg-gray-900 bg-opacity-50 text-gray-200 hover:bg-opacity-70"
                    : "bg-blue-900 bg-opacity-50 text-blue-200 hover:bg-opacity-70"
                }`}
                onClick={() => updateRole(user.user_id, user.role)}
              >
                {user.role === "admin" ? "Set as User" : "Set as Admin"}
              </button>
            </div>
          </div>
        ))}

        {users.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-400 text-lg">No users to display</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
