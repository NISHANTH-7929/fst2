import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ProductTab from './components/ProductTab';
import CartTab from './components/CartTab';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('products');
  const [refreshCart, setRefreshCart] = useState(false);

  const handleAddToCart = () => {
    setRefreshCart(!refreshCart);
  };

  return (
    <div className="app">

      
      <div className="navbar">
        <span 
          className={`nav-link ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
        >
          Products
        </span>
        <span 
          className={`nav-link ${activeTab === 'cart' ? 'active' : ''}`}
          onClick={() => setActiveTab('cart')}
        >
          Cart
        </span>
      </div>

      <div className="content">
        {activeTab === 'products' && <ProductTab onAddToCart={handleAddToCart} />}
        {activeTab === 'cart' && <CartTab refresh={refreshCart} />}
      </div>
    </div>
  );
}

export default App;
