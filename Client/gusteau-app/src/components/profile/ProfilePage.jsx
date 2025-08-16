import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthService from '../../services/auth.service';

// Profile page component showing user information and edit form
const ProfilePage = () => {
    const [user, setUser] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: ''
    });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const currentUser = AuthService.getCurrentUser();
        if (!currentUser) {
            navigate('/login');
            return;
        }
        setUser(currentUser);
        setFormData({
            name: currentUser.name,
            email: currentUser.email
        });
    }, [navigate]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        try {
            const updatedUser = await AuthService.updateProfile(formData);
            setUser(updatedUser);
            setIsEditing(false);
        } catch (err) {
            setError(err.message || 'Failed to update profile');
        }
    };

    if (!user) {
        return <div className="text-white">Loading...</div>;
    }

    return (
        <div className="max-w-2xl mx-auto mt-8 p-6 bg-gray-900 border border-gray-800 rounded-lg">
            <h2 className="text-2xl font-light text-white mb-6">Profile</h2>

            {error && (
                <div className="bg-red-900 border border-red-800 text-red-200 px-4 py-3 rounded mb-4">
                    {error}
                </div>
            )}

            {!isEditing ? (
                <div className="space-y-6">
                    <div>
                        <label className="block text-gray-300 text-sm font-light mb-2">Name</label>
                        <p className="text-white font-light">{user.name}</p>
                    </div>
                    <div>
                        <label className="block text-gray-300 text-sm font-light mb-2">Email</label>
                        <p className="text-white font-light">{user.email}</p>
                    </div>
                    <button
                        onClick={() => setIsEditing(true)}
                        className="py-2 px-4 bg-gray-800 text-white font-light rounded-lg hover:bg-gray-700 transition-colors duration-200 focus:outline-none"
                    >
                        Edit Profile
                    </button>
                </div>
            ) : (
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

                    <div className="flex space-x-4">
                        <button
                            type="submit"
                            className="py-2 px-4 bg-gray-800 text-white font-light rounded-lg hover:bg-gray-700 transition-colors duration-200 focus:outline-none"
                        >
                            Save Changes
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsEditing(false)}
                            className="py-2 px-4 bg-gray-700 text-white font-light rounded-lg hover:bg-gray-600 transition-colors duration-200 focus:outline-none"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};

export default ProfilePage; 