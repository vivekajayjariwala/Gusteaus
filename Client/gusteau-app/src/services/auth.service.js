// Service to handle all authentication-related API calls

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const authService = {
    // Login user with email and password
    async login(email, password) {
        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Login failed');
            }

            const data = await response.json();
            localStorage.setItem('user', JSON.stringify(data));
            return { user: data };
        } catch (error) {
            throw error;
        }
    },

    // Register new user
    async register(userData) {
        try {
            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Registration failed');
            }

            const data = await response.json();
            localStorage.setItem('user', JSON.stringify(data));
            return { user: data };
        } catch (error) {
            throw error;
        }
    },

    // Logout user
    logout() {
        localStorage.removeItem('user');
    },

    // Get current user from localStorage
    getCurrentUser() {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            return JSON.parse(userStr);
        }
        return null;
    },

    // Update user profile
    async updateProfile(profileData) {
        try {
            const response = await fetch(`${API_URL}/auth/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(profileData),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Profile update failed');
            }

            const data = await response.json();
            localStorage.setItem('user', JSON.stringify(data));
            return data;
        } catch (error) {
            throw error;
        }
    },

    // Submit feedback
    async submitFeedback(feedback) {
        // TODO: Replace with actual API call
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ success: true, message: 'Feedback submitted successfully' });
            }, 500);
        });
    },

    async validateToken(token) {
        try {
            const response = await fetch(`${API_URL}/auth/validate`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error('Invalid token');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            throw error;
        }
    },
};

export default authService; 