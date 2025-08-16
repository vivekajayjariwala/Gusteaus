# Guesteau - Restaurant Ordering System

A full-stack restaurant ordering system inspired by the movie "Ratatouille," featuring real-time order management, user authentication, and an elegant dark-themed UI.

## 🍽️ Project Overview

Guesteau is a comprehensive restaurant ordering platform that enables customers to browse menus, place orders, and track their food preparation in real-time. The system includes both customer-facing features and administrative tools for kitchen staff to manage orders efficiently.

## ✨ Key Features

### Customer Features
- **Interactive Menu Browsing**: Search and filter menu items by category (appetizers, main course, desserts)
- **Shopping Cart Management**: Add/remove items with quantity controls
- **User Authentication**: Secure registration and login system
- **Order Placement**: Multi-step checkout process with payment options
- **Real-time Order Tracking**: Live status updates with visual progress indicators
- **Order History**: View past orders and their details
- **Customer Feedback**: Submit feedback and ratings

### Administrative Features
- **Kitchen Dashboard**: Real-time order management with WebSocket updates
- **Order Queue Management**: FIFO order processing with semaphore-based concurrency control
- **User Management**: Admin role management and user permissions
- **Inventory Tracking**: Automatic inventory updates when orders are placed
- **Payment Processing**: Support for multiple payment methods
- **Order Analytics**: Comprehensive order filtering and reporting

### Technical Features
- **Real-time Updates**: WebSocket connections for live order status updates
- **Concurrency Control**: Semaphore and mutex implementation for order processing
- **Database Transactions**: ACID-compliant order processing
- **Responsive Design**: Mobile-friendly interface with Tailwind CSS
- **RESTful API**: Comprehensive backend API with proper error handling

## 🛠️ Tech Stack

### Frontend
- **React 18**: Modern React with hooks and functional components
- **React Router**: Client-side routing and navigation
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Context API**: State management for authentication and user data
- **WebSocket**: Real-time communication with the server

### Backend
- **C++**: High-performance server implementation
- **Crow Framework**: Modern C++ web framework
- **PostgreSQL**: Relational database with complex queries
- **libpqxx**: C++ PostgreSQL client library
- **WebSocket**: Real-time bidirectional communication
- **CMake**: Build system configuration

### Database
- **PostgreSQL**: Primary database with complex relationships
- **ACID Transactions**: Data integrity and consistency
- **Foreign Key Constraints**: Referential integrity
- **Indexed Queries**: Optimized performance

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- C++17 compatible compiler
- PostgreSQL database
- CMake (v3.10 or higher)
- libpqxx and libpq libraries

### Frontend Setup

1. Navigate to the client directory:
```bash
cd Client/gusteau-app
```

2. Install dependencies:
```bash
npm install
```

3. Create environment variables (optional):
```bash
REACT_APP_API_URL=http://localhost:8080/api
```

4. Start the development server:
```bash
npm start
```

The frontend will be available at `http://localhost:3000`

### Backend Setup

1. Navigate to the server directory:
```bash
cd Server
```

2. Create a `.env` file with database credentials:
```env
DB_USER=your_username
DB_PASSWORD=your_password
DB_NAME=guesteau_db
DB_HOST=localhost
DB_PORT=5432
DB_SSL_MODE=require
DB_ROOT_CERT_PATH=/path/to/root/cert
```

3. Build the server:
```bash
mkdir build && cd build
cmake ..
make
```

4. Run the server:
```bash
./guesteau_server
```

The backend API will be available at `http://localhost:8080`

## 📊 Database Schema

The system uses a comprehensive database schema with the following main tables:
- **Users**: Customer and staff accounts with role-based permissions
- **Customers**: Customer profile information
- **Menu**: Menu items with pricing and availability
- **Inventory**: Stock management for menu items
- **Orders**: Order records with status tracking
- **Order_Items**: Individual items within orders
- **Transactions**: Payment processing records
- **Kitchen_Staff**: Staff management for order processing

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login

### Menu
- `GET /api/menu` - Retrieve menu items with inventory

### Orders
- `POST /api/orders` - Create new order
- `GET /api/orders` - Retrieve orders with filtering
- `GET /api/orders/{id}` - Get specific order details
- `PUT /api/orders/{id}` - Update order status
- `DELETE /api/orders/{id}` - Delete order

### Admin
- `GET /api/admin/users` - Get all users
- `PUT /api/admin/users/{id}` - Update user role

### WebSocket
- `WS /api/ws` - Real-time order updates

## 🎨 UI/UX Features

- **Dark Theme**: Elegant black and white design inspired by fine dining
- **Responsive Layout**: Optimized for desktop, tablet, and mobile devices
- **Smooth Animations**: CSS transitions and hover effects
- **Intuitive Navigation**: Clear menu structure and user flow
- **Visual Feedback**: Status indicators and progress tracking
- **Accessibility**: Proper contrast ratios and keyboard navigation

## 🔒 Security Features

- **Role-based Access Control**: Admin and user permissions
- **Protected Routes**: Authentication-required pages
- **Input Validation**: Server-side data validation
- **SQL Injection Prevention**: Parameterized queries
- **CORS Configuration**: Cross-origin request handling

## 📈 Performance Optimizations

- **Database Indexing**: Optimized query performance
- **Connection Pooling**: Efficient database connections
- **WebSocket Management**: Real-time updates without polling
- **Concurrency Control**: Semaphore-based order processing
- **Error Handling**: Comprehensive error management

## 👥 Team

**Team Jade** 

- **Vivek Jariwala** 
- **Virain Bawa** 
- **Sarah Huang** 
- **Noah Xu** 
- **Mathangge Varathan** 
