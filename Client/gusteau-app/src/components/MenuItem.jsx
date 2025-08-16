import React from 'react';

const MenuItem = ({ item, onAddToCart }) => {
  return (
    <div className="group relative bg-transparent border border-gray-800 hover:border-white transition-all duration-300">
      <div className="relative h-64 overflow-hidden">
        <img
          src={item.image || 'https://via.placeholder.com/300x200'}
          alt={item.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {!item.availability_status && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <span className="text-white text-lg font-light">Out of Stock</span>
          </div>
        )}
      </div>
      <div className="p-6">
        <h3 className="text-xl font-light text-white mb-2">{item.name}</h3>
        <p className="text-gray-400 text-sm mb-4">{item.description}</p>
        <div className="flex justify-between items-center">
          <span className="text-lg font-light text-white">${item.price.toFixed(2)}</span>
          <button
            onClick={() => onAddToCart(item)}
            disabled={!item.availability_status}
            className={`px-4 py-2 text-sm font-medium transition-colors duration-200 ${
              item.availability_status
                ? 'text-white hover:text-gray-300'
                : 'text-gray-600 cursor-not-allowed'
            }`}
          >
            {item.availability_status ? 'Add to Cart' : 'Out of Stock'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MenuItem; 