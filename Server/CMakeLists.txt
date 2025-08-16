cmake_minimum_required(VERSION 3.10)
project(guesteau_server)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Find required packages
find_package(OpenSSL REQUIRED)
find_package(Threads REQUIRED)
find_package(Boost REQUIRED COMPONENTS system)

# Find libpqxx and libpq
find_library(PQXX_LIB pqxx)
find_library(PQ_LIB pq PATHS /opt/homebrew/opt/libpq/lib)

if(NOT PQXX_LIB)
    message(FATAL_ERROR "libpqxx not found")
endif()

if(NOT PQ_LIB)
    message(FATAL_ERROR "libpq not found")
endif()

# Include directories for PostgreSQL
include_directories(/opt/homebrew/opt/libpq/include)

# Include Crow as a header-only library
include(FetchContent)
FetchContent_Declare(
    Crow
    GIT_REPOSITORY https://github.com/CrowCpp/Crow.git
    GIT_TAG master
)
FetchContent_MakeAvailable(Crow)

# Add include directories
include_directories(${CMAKE_SOURCE_DIR}/include)

# Add source files
file(GLOB SOURCES "src/*.cpp")

# Create executable
add_executable(guesteau_server ${SOURCES})

# Link libraries
target_link_libraries(guesteau_server
    PRIVATE
    Crow::Crow
    OpenSSL::SSL
    OpenSSL::Crypto
    ${PQXX_LIB}
    ${PQ_LIB}
    Threads::Threads
    Boost::system
) 