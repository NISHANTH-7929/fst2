import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './CartTab.css';

// API Gateway URL - Routes to microservices
const API_URL = 'http://localhost:5000/api';

function CartTab({ refresh }) {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchCartItems();
  }, [refresh]);

  const fetchCartItems = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/cart`);
      setCartItems(response.data);
      calculateTotal(response.data);
    } catch (error) {
      console.error('Error fetching cart:', error);
    }
    setLoading(false);
  };

  const calculateTotal = (items) => {
    const sum = items.reduce((acc, item) => {
      return acc + (item.productPrice * item.quantity);
    }, 0);
    setTotal(sum);
  };

  const handleQuantityChange = async (cartItemId, newQuantity) => {
    if (newQuantity <= 0) {
      handleRemoveItem(cartItemId);
      return;
    }

    try {
      await axios.put(`${API_URL}/cart/${cartItemId}`, {
        quantity: newQuantity,
      });
      fetchCartItems();
    } catch (error) {
      alert('Error: ' + (error.response?.data?.message || error.message));
      fetchCartItems();
    }
  };

  const handleRemoveItem = async (cartItemId) => {
    try {
      await axios.delete(`${API_URL}/cart/${cartItemId}`);
      fetchCartItems();
    } catch (error) {
      alert('Error removing item');
    }
  };

  const handleCheckout = async () => {
    try {
      await axios.delete(`${API_URL}/cart`);
      alert('Ordered!');
      fetchCartItems();
    } catch (error) {
      alert('Error during checkout');
    }
  };

  if (loading) {
    return <p className="loading">Loading cart...</p>;
  }

  return (
    <div className="cart-tab">
      {cartItems.length === 0 ? (
        <div className="empty-cart">
          <p className="empty-message">Your cart is empty</p>
          <small>Add products from the Products tab</small>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {cartItems.map((item) => (
              <div key={item.id} className="cart-item">
                {item.productImage && (
                  <img 
                    src={`http://localhost:5000${item.productImage}`} 
                    alt={item.productName}
                    className="item-image"
                  />
                )}
                <div className="item-details">
                  <h4>{item.productName}</h4>
                  <p className="item-price">${(item.productPrice || 0).toFixed(2)}</p>
                </div>
                <div className="quantity-control">
                  <button onClick={() => handleQuantityChange(item.id, item.quantity - 1)}>−</button>
                  <span className="quantity">{item.quantity}</span>
                  <button onClick={() => handleQuantityChange(item.id, item.quantity + 1)}>+</button>
                </div>
                <div className="item-total">
                  <p className="subtotal">${((item.productPrice || 0) * item.quantity).toFixed(2)}</p>
                </div>
                <button 
                  className="remove-btn"
                  onClick={() => handleRemoveItem(item.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <div className="summary-row total">
              <span className="label">Total:</span>
              <span className="amount">${total.toFixed(2)}</span>
            </div>
            <button className="checkout-btn" onClick={handleCheckout}>
              Proceed to Checkout
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default CartTab;
