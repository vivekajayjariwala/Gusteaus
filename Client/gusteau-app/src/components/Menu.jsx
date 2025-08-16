import React, { useState } from 'react';
import MenuItem from './MenuItem';

const Menu = ({ items, onAddToCart }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Function to determine category based on item name
  const getItemCategory = (itemName) => {
    const name = itemName.toLowerCase();
    if (name.includes('soup') || name.includes('cheese board')) {
      return 'appetizers';
    } else if (name.includes('ratatouille') || name.includes('omelette')) {
      return 'main';
    } else if (name.includes('strawberries')) {
      return 'desserts';
    }
    return 'main'; // Default to main course if no match
  };

  // Add category to each item
  const itemsWithCategory = items.map(item => ({
    ...item,
    category: getItemCategory(item.name)
  }));

  // Filter items based on search term and category
  const filteredItems = itemsWithCategory.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-8">
      {/* Search and Filter Section */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search menu items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 bg-transparent text-white rounded-none border-b border-gray-800 focus:outline-none focus:border-white transition-colors duration-200"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 text-sm font-medium transition-colors duration-200 ${
              selectedCategory === 'all'
                ? 'text-white border-b-2 border-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setSelectedCategory('appetizers')}
            className={`px-4 py-2 text-sm font-medium transition-colors duration-200 ${
              selectedCategory === 'appetizers'
                ? 'text-white border-b-2 border-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Appetizers
          </button>
          <button
            onClick={() => setSelectedCategory('main')}
            className={`px-4 py-2 text-sm font-medium transition-colors duration-200 ${
              selectedCategory === 'main'
                ? 'text-white border-b-2 border-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Main Course
          </button>
          <button
            onClick={() => setSelectedCategory('desserts')}
            className={`px-4 py-2 text-sm font-medium transition-colors duration-200 ${
              selectedCategory === 'desserts'
                ? 'text-white border-b-2 border-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Desserts
          </button>
        </div>
      </div>

      {/* Menu Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => (
          <MenuItem key={item.menu_item_id} item={item} onAddToCart={onAddToCart} />
        ))}
      </div>

      {/* No Results Message */}
      {filteredItems.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-400 text-lg">No menu items found matching your criteria.</p>
        </div>
      )}
    </div>
  );
};

export default Menu; 