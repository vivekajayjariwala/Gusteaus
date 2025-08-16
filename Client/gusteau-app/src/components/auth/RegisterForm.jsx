import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthService from '../../services/auth.service';

// Registration form component with name, email, and password fields
const RegisterForm = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Basic validation
        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        try {
            await AuthService.register(formData.name, formData.email, formData.password);
            navigate('/login'); // Redirect to login after successful registration
        } catch (err) {
            setError(err.message || 'Failed to register');
        }
    };

    return (
        <div className="max-w-md mx-auto mt-8 p-6 bg-gray-900 border border-gray-800 rounded-lg">
            <h2 className="text-2xl font-light text-white mb-6 text-center">Register</h2>
            
            {error && (
                <div className="bg-red-900 border border-red-800 text-red-200 px-4 py-3 rounded mb-4">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-gray-300 text-sm font-light mb-2">
                        Name
                    </label>
                    <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-gray-600 transition-colors duration-200"
                        required
                    />
                </div>

                <div>
                    <label className="block text-gray-300 text-sm font-light mb-2">
                        Email
                    </label>
                    <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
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
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-gray-600 transition-colors duration-200"
                        required
                    />
                </div>

                <div>
                    <label className="block text-gray-300 text-sm font-light mb-2">
                        Confirm Password
                    </label>
                    <input
                        type="password"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-gray-600 transition-colors duration-200"
                        required
                    />
                </div>

                <button
                    type="submit"
                    className="w-full py-2 px-4 bg-gray-800 text-white font-light rounded-lg hover:bg-gray-700 transition-colors duration-200 focus:outline-none"
                >
                    Register
                </button>
            </form>
        </div>
    );
};

export default RegisterForm; 