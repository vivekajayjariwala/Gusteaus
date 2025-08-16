#include <crow.h>
#include <crow/middlewares/cors.h>
#include "db_connection.hpp"
#include <iostream>
#include <chrono>
#include <ctime>
#include <pqxx/params>
#include <algorithm> // for std::transform
#include <crow/websocket.h>
#include <thread>
#include <mutex>
#include <vector>

std::mutex inventory_mutex;
std::mutex ws_mutex;  // Add mutex for WebSocket connections

// Helper function to convert string to lowercase
std::string to_lower(std::string str) {
    std::transform(str.begin(), str.end(), str.begin(), ::tolower);
    return str;
}

struct WebSocketConnection {
    crow::websocket::connection* conn;
    bool isAdmin;
    std::string id;  // Add unique identifier for each connection
};

std::vector<WebSocketConnection> wsConnections;

void broadcastOrderUpdate(const crow::json::wvalue& orderData) {
    std::string message = orderData.dump();
    std::lock_guard<std::mutex> lock(ws_mutex);
    for (const auto& conn : wsConnections) {
        if (conn.isAdmin && conn.conn) {
            try {
                conn.conn->send_text(message);
            } catch (const std::exception& e) {
                std::cerr << "Error sending message to WebSocket: " << e.what() << std::endl;
            }
        }
    }
}

int main() {
    // Create app with CORS middleware
    crow::App<crow::CORSHandler> app;

    // Configure CORS
    auto& cors = app.get_middleware<crow::CORSHandler>();
    cors
        .global()
        .headers("Content-Type", "Authorization", "Accept", "Access-Control-Allow-Origin", "Access-Control-Allow-Methods", "Access-Control-Allow-Headers")
        .methods("POST"_method, "GET"_method, "PUT"_method, "DELETE"_method, "OPTIONS"_method)
        .origin("http://localhost:3000")
        .allow_credentials()
        .max_age(3600);  // Cache preflight requests for 1 hour

    try {
        // Initialize database connection
        auto& db = DatabaseConnection::getInstance();
        std::cout << "Successfully connected to database" << std::endl;

        // Health check endpoint
        CROW_ROUTE(app, "/health")
        ([]() {
            return crow::response(200, "Server is healthy");
        });

        // User registration endpoint
        CROW_ROUTE(app, "/api/auth/register")
        .methods("POST"_method)
        ([](const crow::request& req) {
            try {
                auto user = crow::json::load(req.body);
                if (!user) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Invalid JSON data";
                    return crow::response(400, error_response);
                }

                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                std::string name = user["name"].s();
                std::string email = user["email"].s();
                std::string phone_number = user["phone_number"].s();
                std::string password = user["password"].s();
                
                pqxx::params params;
                params.append(name);
                params.append(email);
                params.append(phone_number);
                params.append(password);
                auto result = txn.exec(
                    "INSERT INTO Users (name, email, phone_number, password, role) "
                    "VALUES ($1, $2, $3, $4, 'user') RETURNING user_id",
                    params
                );

                txn.commit();

                crow::json::wvalue response;
                response["user_id"] = result[0][0].as<int>();
                response["name"] = name;
                response["email"] = email;
                response["phone_number"] = phone_number;
                response["role"] = "user";
                return crow::response(response);
            } catch (const std::exception& e) {
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Registration failed: ") + e.what();
                return crow::response(500, error_response);
            }
        });

        // User login endpoint
        CROW_ROUTE(app, "/api/auth/login")
        .methods("POST"_method)
        ([](const crow::request& req) {
            try {
                auto credentials = crow::json::load(req.body);
                if (!credentials) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Invalid JSON data";
                    return crow::response(400, error_response);
                }

                if (!credentials.has("email") || !credentials.has("password")) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Email and password are required";
                    return crow::response(400, error_response);
                }

                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                std::string email = credentials["email"].s();
                std::string password = credentials["password"].s();
                
                pqxx::params params;
                params.append(email);
                params.append(password);
                auto result = txn.exec(
                    "SELECT user_id, name, email, phone_number, role FROM Users WHERE email = $1 AND password = $2",
                    params
                );

                txn.commit();

                if (result.empty()) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Invalid email or password";
                    return crow::response(401, error_response);
                }

                crow::json::wvalue response;
                response["user_id"] = result[0]["user_id"].as<int>();
                response["name"] = result[0]["name"].as<std::string>();
                response["email"] = result[0]["email"].as<std::string>();
                response["phone_number"] = result[0]["phone_number"].as<std::string>();
                response["role"] = result[0]["role"].as<std::string>();
                return crow::response(response);
            } catch (const std::exception& e) {
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Login failed: ") + e.what();
                return crow::response(500, error_response);
            }
        });

        //Get All users 
        // Get all users (admin endpoint)
        CROW_ROUTE(app, "/api/admin/users")
        .methods("GET"_method)
        ([]() {
            try {
                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                auto result = txn.exec("SELECT user_id, name, email, phone_number, role FROM Users");
                txn.commit();

                crow::json::wvalue response;
                std::vector<crow::json::wvalue> users;

                for (const auto& row : result) {
                    crow::json::wvalue user;
                    user["user_id"] = row["user_id"].as<int>();
                    user["name"] = row["name"].as<std::string>();
                    user["email"] = row["email"].as<std::string>();
                    user["phone_number"] = row["phone_number"].as<std::string>();
                    user["role"] = row["role"].is_null() ? "user" : row["role"].as<std::string>();
                    users.push_back(std::move(user));
                }

                response["users"] = std::move(users);
                return crow::response(response);
            } catch (const std::exception& e) {
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Error fetching users: ") + e.what();
                return crow::response(500, error_response);
            }
        });             

        // Update user role 
        // Update a user's role (admin endpoint)
        CROW_ROUTE(app, "/api/admin/users/<int>")
        .methods("PUT"_method)
        ([](const crow::request& req, int user_id) {
            try {
                auto updateData = crow::json::load(req.body);
                if (!updateData || !updateData.has("role")) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Invalid data, 'role' is required";
                    return crow::response(400, error_response);
                }
                
                std::string newRole = updateData["role"].s();
                if (newRole != "admin" && newRole != "user") {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Role must be 'admin' or 'user'";
                    return crow::response(400, error_response);
                }
                
                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);
                
                pqxx::params params;
                params.append(newRole);
                params.append(user_id);
                auto result = txn.exec(
                    "UPDATE Users SET role = $1 WHERE user_id = $2 RETURNING user_id, role",
                    params
                );
                
                if (result.empty()) {
                    txn.abort();
                    crow::json::wvalue error_response;
                    error_response["message"] = "User not found";
                    return crow::response(404, error_response);
                }
                
                txn.commit();
                crow::json::wvalue response;
                response["user_id"] = result[0]["user_id"].as<int>();
                response["role"] = result[0]["role"].as<std::string>();
                return crow::response(response);
            } catch (const std::exception& e) {
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Error updating role: ") + e.what();
                return crow::response(500, error_response);
            }
        });
        // Menu items endpoint
        CROW_ROUTE(app, "/api/menu")
        ([]() {
            try {
                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                
                // Create a new transaction
                pqxx::work txn(*conn);
                
                std::cout << "Executing menu query..." << std::endl;
                auto result = txn.exec(
                    "SELECT m.menu_item_id, m.name, m.description, m.price, m.availability_status, "
                    "COALESCE(i.quantity_available, 0) as quantity_available "
                    "FROM Menu m "
                    "LEFT JOIN Inventory i ON m.menu_item_id = i.menu_item_id"
                );
                std::cout << "Query executed successfully, found " << result.size() << " items" << std::endl;

                // Create the response before committing the transaction
                crow::json::wvalue response;
                std::vector<crow::json::wvalue> items;

                for (const auto& row : result) {
                    try {
                        crow::json::wvalue item;
                        item["menu_item_id"] = row["menu_item_id"].as<int>();
                        item["name"] = row["name"].as<std::string>();
                        item["description"] = row["description"].as<std::string>();
                        item["price"] = row["price"].as<double>();
                        item["availability_status"] = row["availability_status"].as<bool>();
                        item["quantity_available"] = row["quantity_available"].as<int>();
                        
                        // Get the first word of the name and convert to lowercase
                        std::string name = row["name"].as<std::string>();
                        size_t space_pos = name.find(" ");
                        std::string first_word = space_pos != std::string::npos ? name.substr(0, space_pos) : name;
                        item["image"] = std::string("images/") + to_lower(first_word) + ".png";
                        
                        items.push_back(std::move(item));
                    } catch (const std::exception& e) {
                        std::cerr << "Error processing row: " << e.what() << std::endl;
                        throw;
                    }
                }

                // Commit the transaction before setting the response
                txn.commit();
                
                response["items"] = std::move(items);
                return crow::response(response);
            } catch (const std::exception& e) {
                std::cerr << "Error in menu endpoint: " << e.what() << std::endl;
                crow::json::wvalue error_response;
                error_response["error"] = std::string("Database error: ") + e.what();
                return crow::response(500, error_response);
            }
        });

        // Create new customer endpoint
        CROW_ROUTE(app, "/api/customers")
        .methods("POST"_method)
        ([](const crow::request& req) {
            try {
                auto customer = crow::json::load(req.body);
                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                std::string name = customer["name"].s();
                std::string phone = customer["phone_number"].s();
                std::string email = customer["email"].s();
                
                pqxx::params params;
                params.append(name);
                params.append(phone);
                params.append(email);
                auto result = txn.exec(
                    "INSERT INTO Customers (name, phone_number, email, registration_date) "
                    "VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING customer_id",
                    params
                );

                txn.commit();

                crow::json::wvalue response;
                response["customer_id"] = result[0][0].as<int>();
                return crow::response(response);
            } catch (const std::exception& e) {
                return crow::response(500, std::string("Customer creation failed: ") + e.what());
            }
        });
        
        // CREATE NEW ORDER
        CROW_ROUTE(app, "/api/orders")
        .methods("POST"_method)
        ([](const crow::request& req) {
            try {
                auto order = crow::json::load(req.body);
                if (!order) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Invalid JSON data";
                    return crow::response(400, error_response);
                }

                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                // First, check if customer exists
                pqxx::params check_params;
                std::string email = order["email"].s();
                check_params.append(email);
                
                auto check_result = txn.exec(
                    "SELECT customer_id FROM Customers WHERE email = $1",
                    check_params
                );

                int customer_id;
                if (!check_result.empty()) {
                    // Customer exists, get their ID
                    customer_id = check_result[0][0].as<int>();
                    
                    // Update customer info
                    std::string name = order["name"].s();
                    std::string phone = order["phone_number"].s();
                    pqxx::params update_params;
                    update_params.append(name);
                    update_params.append(phone);
                    update_params.append(customer_id);
                    txn.exec(
                        "UPDATE Customers SET name = $1, phone_number = $2 WHERE customer_id = $3",
                        update_params
                    );
                } else {
                    // Create new customer
                    std::string name = order["name"].s();
                    std::string phone = order["phone_number"].s();
                    pqxx::params insert_params;
                    insert_params.append(name);
                    insert_params.append(phone);
                    insert_params.append(email);
                    auto insert_result = txn.exec(
                        "INSERT INTO Customers (name, phone_number, email, registration_date) "
                        "VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING customer_id",
                        insert_params
                    );
                    customer_id = insert_result[0][0].as<int>();
                }

                // Insert order
                pqxx::params order_params;
                order_params.append(customer_id);
                order_params.append(order["total_price"].d());
                auto result = txn.exec(
                    "INSERT INTO Orders (customer_id, order_status, total_price, created_at) "
                    "VALUES ($1, 'Pending', $2, CURRENT_TIMESTAMP) RETURNING order_id",
                    order_params
                );

                int order_id = result[0][0].as<int>();

                // Insert order items
                std::vector<std::thread> inventoryThreads;
                for (const auto& item : order["items"]) {
                    // Get menu item price (unchanged)
                    pqxx::params menu_params;
                    menu_params.append(item["menu_item_id"].i());
                    auto menu_result = txn.exec(
                        "SELECT price FROM Menu WHERE menu_item_id = $1",
                        menu_params
                    );

                    if (menu_result.empty()) {
                        throw std::runtime_error("Menu item not found");
                    }
                    if (menu_result[0]["price"].is_null()) {
                        throw std::runtime_error("Menu item price is not set");
                    }

                    double unit_price = menu_result[0]["price"].as<double>();
                    double subtotal = unit_price * item["quantity"].i();

                    // Spawn a thread to check and update inventory
                    inventoryThreads.push_back(std::thread([&txn, &item]() {
                        std::lock_guard<std::mutex> lock(inventory_mutex);
                        
                        // Check inventory
                        pqxx::params inv_check_params;
                        inv_check_params.append(item["menu_item_id"].i());
                        auto inv_result = txn.exec(
                            "SELECT quantity_available FROM Inventory WHERE menu_item_id = $1",
                            inv_check_params
                        );

                        if (inv_result.empty() || inv_result[0]["quantity_available"].is_null()) {
                            throw std::runtime_error("Inventory not found for menu item");
                        }

                        int available_quantity = inv_result[0]["quantity_available"].as<int>();
                        if (available_quantity < item["quantity"].i()) {
                            throw std::runtime_error("Insufficient inventory");
                        }

                        // Update inventory
                        pqxx::params inv_params;
                        inv_params.append(item["quantity"].i());
                        inv_params.append(item["menu_item_id"].i());
                        txn.exec(
                            "UPDATE Inventory SET quantity_available = quantity_available - $1 "
                            "WHERE menu_item_id = $2",
                            inv_params
                        );
                    }));

                    // Insert order item (performed in the main thread)
                    pqxx::params item_params;
                    item_params.append(order_id);
                    item_params.append(item["menu_item_id"].i());
                    item_params.append(item["quantity"].i());
                    item_params.append(subtotal);
                    txn.exec(
                        "INSERT INTO Order_Items (order_id, menu_item_id, quantity, subtotal_price) "
                        "VALUES ($1, $2, $3, $4)",
                        item_params
                    );
                }

                // Wait for all inventory update threads to finish
                for (auto &t : inventoryThreads) {
                    t.join();
                }

                // Create pending transaction
                std::string payment_method = order["payment_method"].s();
                pqxx::params trans_params;
                trans_params.append(order_id);
                trans_params.append(payment_method);
                txn.exec(
                    "INSERT INTO Transactions (order_id, payment_status, payment_method, transaction_date) "
                    "VALUES ($1, 'Pending', $2, CURRENT_TIMESTAMP)",
                    trans_params
                );

                txn.commit();

                crow::json::wvalue response;
                response["order_id"] = order_id;
                response["status"] = "success";
                return crow::response(response);
            } catch (const std::exception& e) {
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Order creation failed: ") + e.what();
                return crow::response(500, error_response);
            }
        });
        

        
        // Create new order endpoint
        CROW_ROUTE(app, "/api/orders")
        .methods("POST"_method)
        ([](const crow::request& req) {
            try {
                auto order = crow::json::load(req.body);
                if (!order) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Invalid JSON data";
                    return crow::response(400, error_response);
                }

                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                // First, check if customer exists
                pqxx::params check_params;
                std::string email = order["email"].s();
                check_params.append(email);
                
                auto check_result = txn.exec(
                    "SELECT customer_id FROM Customers WHERE email = $1",
                    check_params
                );

                int customer_id;
                if (!check_result.empty()) {
                    // Customer exists, get their ID
                    customer_id = check_result[0][0].as<int>();
                    
                    // Update customer info
                    std::string name = order["name"].s();
                    std::string phone = order["phone_number"].s();
                    pqxx::params update_params;
                    update_params.append(name);
                    update_params.append(phone);
                    update_params.append(customer_id);
                    txn.exec(
                        "UPDATE Customers SET name = $1, phone_number = $2 WHERE customer_id = $3",
                        update_params
                    );
                } else {
                    // Create new customer
                    std::string name = order["name"].s();
                    std::string phone = order["phone_number"].s();
                    pqxx::params insert_params;
                    insert_params.append(name);
                    insert_params.append(phone);
                    insert_params.append(email);
                    auto insert_result = txn.exec(
                        "INSERT INTO Customers (name, phone_number, email, registration_date) "
                        "VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING customer_id",
                        insert_params
                    );
                    customer_id = insert_result[0][0].as<int>();
                }

                // Insert order
                pqxx::params order_params;
                order_params.append(customer_id);
                order_params.append(order["total_price"].d());
                auto result = txn.exec(
                    "INSERT INTO Orders (customer_id, order_status, total_price, created_at) "
                    "VALUES ($1, 'Pending', $2, CURRENT_TIMESTAMP) RETURNING order_id",
                    order_params
                );

                int order_id = result[0][0].as<int>();
                
                // Delete from here
                for (const auto& item : order["items"]) {
                    // No threads
                    std::lock_guard<std::mutex> lock(inventory_mutex);

                    // Get menu item price
                    pqxx::params menu_params;
                    menu_params.append(item["menu_item_id"].i());
                    auto menu_result = txn.exec(
                        "SELECT price FROM Menu WHERE menu_item_id = $1", menu_params
                    );

                    if (menu_result.empty()) throw std::runtime_error("Menu item not found");
                    if (menu_result[0]["price"].is_null()) throw std::runtime_error("Menu item price not set");

                    double unit_price = menu_result[0]["price"].as<double>();
                    double subtotal = unit_price * item["quantity"].i();

                    // Check inventory
                    pqxx::params inv_check_params;
                    inv_check_params.append(item["menu_item_id"].i());
                    auto inv_result = txn.exec(
                        "SELECT quantity_available FROM Inventory WHERE menu_item_id = $1", inv_check_params
                    );

                    if (inv_result.empty() || inv_result[0]["quantity_available"].is_null()) {
                        throw std::runtime_error("Inventory not found");
                    }

                    int available_quantity = inv_result[0]["quantity_available"].as<int>();
                    if (available_quantity < item["quantity"].i()) {
                        throw std::runtime_error("Insufficient inventory");
                    }

                    // Insert order item
                    pqxx::params item_params;
                    item_params.append(order_id);
                    item_params.append(item["menu_item_id"].i());
                    item_params.append(item["quantity"].i());
                    item_params.append(subtotal);
                    txn.exec(
                        "INSERT INTO Order_Items (order_id, menu_item_id, quantity, subtotal_price) "
                        "VALUES ($1, $2, $3, $4)",
                        item_params
                    );

                    // Update inventory
                    pqxx::params inv_params;
                    inv_params.append(item["quantity"].i());
                    inv_params.append(item["menu_item_id"].i());
                    txn.exec(
                        "UPDATE Inventory SET quantity_available = quantity_available - $1 "
                        "WHERE menu_item_id = $2",
                        inv_params
                    );
                }

                // Delete to here

                // Create pending transaction
                std::string payment_method = order["payment_method"].s();
                pqxx::params trans_params;
                trans_params.append(order_id);
                trans_params.append(payment_method);
                txn.exec(
                    "INSERT INTO Transactions (order_id, payment_status, payment_method, transaction_date) "
                    "VALUES ($1, 'Pending', $2, CURRENT_TIMESTAMP)",
                    trans_params
                );

                txn.commit();

                crow::json::wvalue response;
                response["order_id"] = order_id;
                response["status"] = "success";
                return crow::response(response);
            } catch (const std::exception& e) {
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Order creation failed: ") + e.what();
                return crow::response(500, error_response);
            }
        });

        // WebSocket endpoint for real-time updates
        CROW_ROUTE(app, "/api/ws")
        .websocket(&app)
        .onopen([&](crow::websocket::connection& conn) {
            try {
                std::lock_guard<std::mutex> lock(ws_mutex);
                // Generate a unique ID for the connection
                std::string conn_id = std::to_string(reinterpret_cast<uintptr_t>(&conn));
                WebSocketConnection wsConn{&conn, false, conn_id};
                wsConnections.push_back(wsConn);
                std::cout << "New WebSocket connection established" << std::endl;
            } catch (const std::exception& e) {
                std::cerr << "Error in WebSocket onopen: " << e.what() << std::endl;
                conn.close();
            }
        })
        .onclose([&](crow::websocket::connection& conn, const std::string& reason, unsigned short code) {
            try {
                std::lock_guard<std::mutex> lock(ws_mutex);
                // Remove the connection using the unique ID
                std::string conn_id = std::to_string(reinterpret_cast<uintptr_t>(&conn));
                wsConnections.erase(
                    std::remove_if(
                        wsConnections.begin(),
                        wsConnections.end(),
                        [&conn_id](const WebSocketConnection& wsConn) {
                            return wsConn.id == conn_id;
                        }
                    ),
                    wsConnections.end()
                );
                std::cout << "WebSocket connection closed. Code: " << code << ", Reason: " << reason << std::endl;
            } catch (const std::exception& e) {
                std::cerr << "Error in WebSocket onclose: " << e.what() << std::endl;
            }
        })
        .onmessage([&](crow::websocket::connection& conn, const std::string& data, bool is_binary) {
            try {
                // Handle authentication message
                auto json = crow::json::load(data);
                if (json && json.has("type") && json["type"].s() == "auth") {
                    std::lock_guard<std::mutex> lock(ws_mutex);
                    bool isAdmin = json["isAdmin"].b();
                    std::string conn_id = std::to_string(reinterpret_cast<uintptr_t>(&conn));
                    auto it = std::find_if(wsConnections.begin(), wsConnections.end(),
                        [&conn_id](const WebSocketConnection& wsConn) {
                            return wsConn.id == conn_id;
                        });
                    if (it != wsConnections.end()) {
                        it->isAdmin = isAdmin;
                        std::cout << "Client authenticated as " << (isAdmin ? "admin" : "customer") << std::endl;
                    }
                }
            } catch (const std::exception& e) {
                std::cerr << "Error in WebSocket onmessage: " << e.what() << std::endl;
                try {
                    conn.send_text("{\"error\": \"Invalid message format\"}");
                } catch (const std::exception& e) {
                    std::cerr << "Error sending error message: " << e.what() << std::endl;
                }
            }
        });

        // Modify the order status update endpoint to broadcast changes
        CROW_ROUTE(app, "/api/orders/<int>")
        .methods("PUT"_method)
        ([&](const crow::request& req, int orderId) {
            try {
                auto updateData = crow::json::load(req.body);
                if (!updateData) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Invalid JSON data";
                    return crow::response(400, error_response);
                }

                if (!updateData.has("order_status")) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Missing required field: order_status";
                    return crow::response(400, error_response);
                }

                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                std::string orderStatus = updateData["order_status"].s();

                // Validate order status
                if (orderStatus != "Pending" && orderStatus != "In Progress" && orderStatus != "Completed") {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Invalid order status. Must be one of: Pending, In Progress, Completed";
                    return crow::response(400, error_response);
                }

                // Build the update query
                std::string update_query;
                pqxx::params params;
                
                if (updateData.has("staff_id")) {
                    // First verify that the staff exists and is an admin
                    auto staff_check = txn.exec_params(
                        "SELECT user_id FROM Users WHERE user_id = $1 AND role = 'admin'",
                        updateData["staff_id"].i()
                    );

                    if (staff_check.empty()) {
                        crow::json::wvalue error_response;
                        error_response["message"] = "Invalid staff_id or user is not an admin";
                        return crow::response(400, error_response);
                    }

                    update_query = "UPDATE Orders SET order_status = $1, staff_id = $2 WHERE order_id = $3 RETURNING *";
                    params.append(orderStatus);
                    params.append(updateData["staff_id"].i());
                    params.append(orderId);
                } else {
                    update_query = "UPDATE Orders SET order_status = $1 WHERE order_id = $2 RETURNING *";
                    params.append(orderStatus);
                    params.append(orderId);
                }

                auto result = txn.exec(update_query, params);

                if (result.empty()) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Order not found";
                    return crow::response(404, error_response);
                }

                // Construct response
                crow::json::wvalue response;
                response["order_id"] = result[0]["order_id"].as<int>();
                response["order_status"] = result[0]["order_status"].as<std::string>();
                if (!result[0]["staff_id"].is_null()) {
                    response["staff_id"] = result[0]["staff_id"].as<int>();
                }

                // Get order items
                auto items_result = txn.exec(
                    "SELECT oi.*, m.name, m.price "
                    "FROM Order_Items oi "
                    "JOIN Menu m ON oi.menu_item_id = m.menu_item_id "
                    "WHERE oi.order_id = $1",
                    orderId
                );

                // Create a new items vector for the WebSocket message
                std::vector<crow::json::wvalue> ws_items;
                for (const auto& item : items_result) {
                    crow::json::wvalue order_item;
                    order_item["menu_item_id"] = item["menu_item_id"].as<int>();
                    order_item["name"] = item["name"].as<std::string>();
                    order_item["quantity"] = item["quantity"].as<int>();
                    order_item["unit_price"] = item["price"].as<double>();
                    order_item["subtotal_price"] = item["subtotal_price"].as<double>();
                    ws_items.push_back(std::move(order_item));
                }

                // Broadcast the update to all connected clients
                crow::json::wvalue ws_message({
                    {"type", "order_update"},
                    {"data", {
                        {"order_id", result[0]["order_id"].as<int>()},
                        {"order_status", result[0]["order_status"].as<std::string>()},
                        {"items", std::move(ws_items)}
                    }}
                });

                if (!result[0]["staff_id"].is_null()) {
                    ws_message["data"]["staff_id"] = result[0]["staff_id"].as<int>();
                }

                std::string message = ws_message.dump();

                std::lock_guard<std::mutex> lock(ws_mutex);
                for (auto it = wsConnections.begin(); it != wsConnections.end(); ) {
                    try {
                        if (it->isAdmin && it->conn) {
                            it->conn->send_text(message);
                            ++it;
                        } else {
                            it = wsConnections.erase(it); // remove invalid connections
                        }
                    } catch (const std::exception& e) {
                        std::cerr << "WebSocket send error: " << e.what() << std::endl;
                        it = wsConnections.erase(it); // clean up bad connections
                    }
                }

                return crow::response(response);
            } catch (const std::exception& e) {
                std::cerr << "Error updating order: " << e.what() << std::endl;
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Failed to update order: ") + e.what();
                return crow::response(500, error_response);
            }
        });

        // Get order details endpoint
        CROW_ROUTE(app, "/api/orders/<int>")
        .methods("GET"_method)
        ([](int order_id) {
            try {
                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                pqxx::params params;
                params.append(order_id);
                auto order_result = txn.exec(
                    "SELECT o.*, c.name as customer_name, ks.name as staff_name, "
                    "t.payment_status, t.payment_method "
                    "FROM Orders o "
                    "JOIN Customers c ON o.customer_id = c.customer_id "
                    "LEFT JOIN Kitchen_Staff ks ON o.staff_id = ks.staff_id "
                    "LEFT JOIN Transactions t ON o.order_id = t.order_id "
                    "WHERE o.order_id = $1",
                    params
                );

                if (order_result.empty()) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Order not found";
                    return crow::response(404, error_response);
                }

                auto order = order_result[0];
                auto items = txn.exec(
                    "SELECT oi.*, m.name, m.price "
                    "FROM Order_Items oi "
                    "JOIN Menu m ON oi.menu_item_id = m.menu_item_id "
                    "WHERE oi.order_id = $1",
                    params
                );

                crow::json::wvalue response;
                response["order_id"] = order["order_id"].as<int>();
                response["customer_name"] = order["customer_name"].as<std::string>();
                response["staff_name"] = order["staff_name"].is_null() ? "" : order["staff_name"].as<std::string>();
                response["order_status"] = order["order_status"].as<std::string>();
                response["total_price"] = order["total_price"].as<double>();
                response["created_at"] = order["created_at"].as<std::string>();
                response["payment_status"] = order["payment_status"].is_null() ? "Pending" : order["payment_status"].as<std::string>();
                response["payment_method"] = order["payment_method"].is_null() ? "" : order["payment_method"].as<std::string>();

                std::vector<crow::json::wvalue> order_items;
                for (const auto& item : items) {
                    crow::json::wvalue order_item;
                    order_item["menu_item_id"] = item["menu_item_id"].as<int>();
                    order_item["name"] = item["name"].as<std::string>();
                    order_item["quantity"] = item["quantity"].as<int>();
                    order_item["unit_price"] = item["price"].as<double>();
                    order_item["subtotal_price"] = item["subtotal_price"].as<double>();
                    order_items.push_back(std::move(order_item));
                }
                response["items"] = std::move(order_items);

                txn.commit();
                return crow::response(response);
            } catch (const std::exception& e) {
                std::cerr << "Error fetching order details: " << e.what() << std::endl;
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Failed to fetch order details: ") + e.what();
                return crow::response(500, error_response);
            }
        });

        // Update payment status endpoint
        CROW_ROUTE(app, "/api/transactions/<int>")
        .methods("PUT"_method)
        ([](const crow::request& req, int order_id) {
            try {
                auto update = crow::json::load(req.body);
                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                std::string payment_status = update["payment_status"].s();
                pqxx::params params;
                params.append(payment_status);
                params.append(order_id);
                txn.exec(
                    "UPDATE Transactions SET payment_status = $1 "
                    "WHERE order_id = $2",
                    params
                );

                txn.commit();

                crow::json::wvalue response;
                response["status"] = "success";
                return crow::response(response);
            } catch (const std::exception& e) {
                return crow::response(500, std::string("Payment status update failed: ") + e.what());
            }
        });

        // Cancel order endpoint
        CROW_ROUTE(app, "/api/orders/<int>/cancel")
        .methods("POST"_method)
        ([](const crow::request& req, int order_id) {
            try {
                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                // Check if order exists and can be cancelled
                pqxx::params check_params;
                check_params.append(order_id);
                auto order_result = txn.exec(
                    "SELECT order_status FROM Orders WHERE order_id = $1",
                    check_params
                );

                if (order_result.empty()) {
                    return crow::response(404, "Order not found");
                }

                std::string current_status = order_result[0]["order_status"].as<std::string>();
                if (current_status == "Completed" || current_status == "Cancelled") {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Cannot cancel order in " + current_status + " status";
                    return crow::response(400, error_response);
                }

                // Update order status to cancelled
                txn.exec(
                    "UPDATE Orders SET order_status = 'Cancelled' WHERE order_id = $1",
                    check_params
                );

                // Restore inventory quantities
                txn.exec(
                    "UPDATE Inventory i "
                    "SET quantity_available = i.quantity_available + oi.quantity "
                    "FROM Order_Items oi "
                    "WHERE oi.menu_item_id = i.menu_item_id AND oi.order_id = $1",
                    check_params
                );

                // Update transaction status
                txn.exec(
                    "UPDATE Transactions "
                    "SET payment_status = 'Cancelled' "
                    "WHERE order_id = $1",
                    check_params
                );

                txn.commit();

                crow::json::wvalue response;
                response["status"] = "success";
                response["message"] = "Order cancelled successfully";
                return crow::response(response);
            } catch (const std::exception& e) {
                return crow::response(500, std::string("Order cancellation failed: ") + e.what());
            }
        });

        // Get all orders endpoint with filtering
        CROW_ROUTE(app, "/api/orders")
        .methods("GET"_method)
        ([](const crow::request& req) {
            try {
                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                // Build query based on filters
                std::string base_query = 
                    "SELECT o.*, c.name as customer_name, ks.name as staff_name, "
                    "t.payment_status, t.payment_method "
                    "FROM Orders o "
                    "JOIN Customers c ON o.customer_id = c.customer_id "
                    "LEFT JOIN Kitchen_Staff ks ON o.staff_id = ks.staff_id "
                    "LEFT JOIN Transactions t ON o.order_id = t.order_id ";

                std::string where_clause = "WHERE 1=1 ";
                pqxx::params params;
                int param_count = 1;

                // Apply status filter
                if (req.url_params.get("status") != nullptr) {
                    where_clause += "AND o.order_status = $" + std::to_string(param_count++) + " ";
                    params.append(req.url_params.get("status"));
                }

                // Apply customer filter
                if (req.url_params.get("customer_id") != nullptr) {
                    where_clause += "AND o.customer_id = $" + std::to_string(param_count++) + " ";
                    params.append(std::stoi(req.url_params.get("customer_id")));
                }

                // Apply date range filter
                if (req.url_params.get("start_date") != nullptr) {
                    where_clause += "AND o.created_at >= $" + std::to_string(param_count++) + " ";
                    params.append(req.url_params.get("start_date"));
                }
                if (req.url_params.get("end_date") != nullptr) {
                    where_clause += "AND o.created_at <= $" + std::to_string(param_count++) + " ";
                    params.append(req.url_params.get("end_date"));
                }

                // Apply sorting
                std::string order_by = " ORDER BY o.created_at DESC";
                
                auto result = txn.exec(
                    base_query + where_clause + order_by,
                    params
                );

                std::vector<crow::json::wvalue> orders;
                for (const auto& order : result) {
                    crow::json::wvalue order_obj;
                    order_obj["order_id"] = order["order_id"].as<int>();
                    order_obj["customer_name"] = order["customer_name"].as<std::string>();
                    order_obj["staff_name"] = order["staff_name"].is_null() ? "" : order["staff_name"].as<std::string>();
                    order_obj["order_status"] = order["order_status"].as<std::string>();
                    order_obj["total_price"] = order["total_price"].as<double>();
                    order_obj["created_at"] = order["created_at"].as<std::string>();
                    order_obj["payment_status"] = order["payment_status"].is_null() ? "Pending" : order["payment_status"].as<std::string>();
                    order_obj["payment_method"] = order["payment_method"].is_null() ? "" : order["payment_method"].as<std::string>();

                    // Get order items
                    pqxx::params item_params;
                    item_params.append(order["order_id"].as<int>());
                    auto items = txn.exec(
                        "SELECT oi.*, m.name, m.price "
                        "FROM Order_Items oi "
                        "JOIN Menu m ON oi.menu_item_id = m.menu_item_id "
                        "WHERE oi.order_id = $1",
                        item_params
                    );

                    std::vector<crow::json::wvalue> order_items;
                    for (const auto& item : items) {
                        crow::json::wvalue order_item;
                        order_item["menu_item_id"] = item["menu_item_id"].as<int>();
                        order_item["name"] = item["name"].as<std::string>();
                        order_item["quantity"] = item["quantity"].as<int>();
                        order_item["unit_price"] = item["price"].as<double>();
                        order_item["subtotal_price"] = item["subtotal_price"].as<double>();
                        order_items.push_back(std::move(order_item));
                    }
                    order_obj["items"] = std::move(order_items);
                    orders.push_back(std::move(order_obj));
                }

                crow::json::wvalue response;
                response["orders"] = std::move(orders);
                txn.commit();
                return crow::response(response);
            } catch (const std::exception& e) {
                std::cerr << "Error fetching orders: " << e.what() << std::endl;
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Failed to fetch orders: ") + e.what();
                return crow::response(500, error_response);
            }
        });

        // Delete order endpoint
        CROW_ROUTE(app, "/api/orders/<int>")
        .methods("DELETE"_method)
        ([&](int order_id) {
            try {
                auto& db = DatabaseConnection::getInstance();
                auto conn = db.getConnection();
                pqxx::work txn(*conn);

                // First check if order exists
                pqxx::params check_params;
                check_params.append(order_id);
                auto check_result = txn.exec(
                    "SELECT order_id FROM Orders WHERE order_id = $1",
                    check_params
                );

                if (check_result.empty()) {
                    crow::json::wvalue error_response;
                    error_response["message"] = "Order not found";
                    return crow::response(404, error_response);
                }

                // Delete order items first (due to foreign key constraint)
                txn.exec(
                    "DELETE FROM Order_Items WHERE order_id = $1",
                    check_params
                );

                // Delete transaction
                txn.exec(
                    "DELETE FROM Transactions WHERE order_id = $1",
                    check_params
                );

                // Finally delete the order
                txn.exec(
                    "DELETE FROM Orders WHERE order_id = $1",
                    check_params
                );

                txn.commit();

                // Broadcast deletion to all connected admin clients
                crow::json::wvalue ws_message({
                    {"type", "order_deleted"},
                    {"data", {
                        {"order_id", order_id}
                    }}
                });

                std::string message = ws_message.dump();
                for (auto& client : wsConnections) {
                    if (client.isAdmin) {
                        client.conn->send_text(message);
                    }
                }

                crow::json::wvalue response;
                response["status"] = "success";
                response["message"] = "Order deleted successfully";
                return crow::response(response);
            } catch (const std::exception& e) {
                std::cerr << "Error deleting order: " << e.what() << std::endl;
                crow::json::wvalue error_response;
                error_response["message"] = std::string("Failed to delete order: ") + e.what();
                return crow::response(500, error_response);
            }
        });

        // Start the server
        app.port(8080).multithreaded().run();

    } catch (const std::exception& e) {
        std::cerr << "Server error: " << e.what() << std::endl;
        return 1;
    }

    return 0;
} 