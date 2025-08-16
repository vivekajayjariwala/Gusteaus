#pragma once

#include <pqxx/pqxx>
#include <memory>
#include <string>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <mutex>

class DatabaseConnection {
public:
    static DatabaseConnection& getInstance() {
        static DatabaseConnection instance;
        return instance;
    }

    std::shared_ptr<pqxx::connection> getConnection() {
        std::lock_guard<std::mutex> lock(mutex_);
        if (!conn || !conn->is_open()) {
            initializeConnection();
        }
        return conn;
    }

private:
    DatabaseConnection() {
        loadEnvFile();
        initializeConnection();
    }

    void loadEnvFile() {
        std::ifstream envFile(".env");
        std::string line;
        
        while (std::getline(envFile, line)) {
            size_t pos = line.find('=');
            if (pos != std::string::npos) {
                std::string key = line.substr(0, pos);
                std::string value = line.substr(pos + 1);
                // Remove any trailing whitespace
                while (!value.empty() && std::isspace(value.back())) {
                    value.pop_back();
                }
                setenv(key.c_str(), value.c_str(), 1);
            }
        }
    }

    void initializeConnection() {
        try {
            std::string connString = "postgresql://";
            
            // Get environment variables
            const char* dbUser = std::getenv("DB_USER");
            const char* dbPass = std::getenv("DB_PASSWORD");
            const char* dbName = std::getenv("DB_NAME");
            const char* dbHost = std::getenv("DB_HOST");
            const char* dbPort = std::getenv("DB_PORT");
            const char* dbSslMode = std::getenv("DB_SSL_MODE");
            const char* dbRootCert = std::getenv("DB_ROOT_CERT_PATH");

            if (!dbUser || !dbPass || !dbHost || !dbPort || !dbName || !dbSslMode || !dbRootCert) {
                throw std::runtime_error("Missing required environment variables");
            }

            connString += std::string(dbUser) + ":" + std::string(dbPass);
            connString += "@" + std::string(dbHost);
            connString += ":" + std::string(dbPort);
            connString += "/" + std::string(dbName);
            connString += "?sslmode=" + std::string(dbSslMode);
            connString += "&sslrootcert=" + std::string(dbRootCert);

            std::cout << "Connecting to database..." << std::endl;
            conn = std::make_shared<pqxx::connection>(connString);
            std::cout << "Connected to database successfully" << std::endl;
        } catch (const std::exception& e) {
            std::cerr << "Database connection error: " << e.what() << std::endl;
            throw;
        }
    }

    std::shared_ptr<pqxx::connection> conn;
    std::mutex mutex_;

    // Delete copy constructor and assignment operator
    DatabaseConnection(const DatabaseConnection&) = delete;
    DatabaseConnection& operator=(const DatabaseConnection&) = delete;
}; 