import React, { useState } from 'react';
import AuthService from '../../services/auth.service';

// Feedback form component for user ratings and comments
const FeedbackForm = () => {
    const [formData, setFormData] = useState({
        rating: 5,
        comment: ''
    });
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            await AuthService.submitFeedback(formData);
            setSuccess('Thank you for your feedback!');
            setFormData({ rating: 5, comment: '' });
        } catch (err) {
            setError(err.message || 'Failed to submit feedback');
        }
    };

    return (
        <div className="max-w-2xl mx-auto mt-8 p-6 bg-gray-900 border border-gray-800 rounded-lg">
            <h2 className="text-2xl font-light text-white mb-6">Feedback</h2>

            {success && (
                <div className="bg-green-900 border border-green-800 text-green-200 px-4 py-3 rounded mb-4">
                    {success}
                </div>
            )}

            {error && (
                <div className="bg-red-900 border border-red-800 text-red-200 px-4 py-3 rounded mb-4">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-gray-300 text-sm font-light mb-2">
                        Rating
                    </label>
                    <select
                        name="rating"
                        value={formData.rating}
                        onChange={handleChange}
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-gray-600 transition-colors duration-200"
                    >
                        <option value="5">⭐⭐⭐⭐⭐ Excellent</option>
                        <option value="4">⭐⭐⭐⭐ Very Good</option>
                        <option value="3">⭐⭐⭐ Good</option>
                        <option value="2">⭐⭐ Fair</option>
                        <option value="1">⭐ Poor</option>
                    </select>
                </div>

                <div>
                    <label className="block text-gray-300 text-sm font-light mb-2">
                        Comments
                    </label>
                    <textarea
                        name="comment"
                        value={formData.comment}
                        onChange={handleChange}
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-gray-600 transition-colors duration-200"
                        rows="4"
                        placeholder="Please share your experience..."
                        required
                    ></textarea>
                </div>

                <button
                    type="submit"
                    className="w-full py-2 px-4 bg-gray-800 text-white font-light rounded-lg hover:bg-gray-700 transition-colors duration-200 focus:outline-none"
                >
                    Submit Feedback
                </button>
            </form>
        </div>
    );
};

export default FeedbackForm; 