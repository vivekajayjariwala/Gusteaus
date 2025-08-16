import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthService from '../../services/auth.service';

// Login form component with email and password fields
const LoginForm = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        
        try {
            await AuthService.login(email, password);
            navigate('/profile'); // Redirect to profile page after login
        } catch (err) {
            setError(err.message || 'Failed to login');
        }
    };

    return (
        <div className="max-w-md mx-auto mt-8 p-6 bg-gray-900 border border-gray-800 rounded-lg">
            <h2 className="text-2xl font-light text-white mb-6 text-center">Login</h2>
            
            {error && (
                <div className="bg-red-900 border border-red-800 text-red-200 px-4 py-3 rounded mb-4">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-gray-300 text-sm font-light mb-2">
                        Email
                    </label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-gray-600 transition-colors duration-200"
                        required
                    />
                </div>

                <div>
                    <label className="block text-gray-300 text-sm font-light mb-2">
                        Password
                    </label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-gray-600 transition-colors duration-200"
                        required
                    />
                </div>

                <button
                    type="submit"
                    className="w-full py-2 px-4 bg-gray-800 text-white font-light rounded-lg hover:bg-gray-700 transition-colors duration-200 focus:outline-none"
                >
                    Login
                </button>
            </form>
        </div>
    );
};

export default LoginForm; 