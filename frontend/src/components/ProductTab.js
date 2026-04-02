import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ProductTab.css';

// API Gateway URL - Routes to microservices
const API_URL = 'http://localhost:5000/api';

function ProductTab({ onAddToCart }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    image: null,
  });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, [search]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/products`, {
        params: { search },
      });
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
    setLoading(false);
  };

  const handleInputChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setFormData({ ...formData, image: files[0] });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = new FormData();
    data.append('name', formData.name);
    data.append('description', formData.description);
    data.append('price', formData.price);
    data.append('stock', formData.stock);
    if (formData.image) {
      data.append('image', formData.image);
    }

    try {
      if (editingId) {
        await axios.put(`${API_URL}/products/${editingId}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await axios.post(`${API_URL}/products`, data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      setFormData({ name: '', description: '', price: '', stock: '', image: null });
      setEditingId(null);
      setShowForm(false);
      fetchProducts();
    } catch (error) {
      alert('Error saving product: ' + error.message);
    }
  };

  const handleEdit = (product) => {
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      image: null,
    });
    setEditingId(product.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await axios.delete(`${API_URL}/products/${id}`);
        fetchProducts();
      } catch (error) {
        alert('Error deleting product');
      }
    }
  };

  const handleAddToCart = async (productId, stock) => {
    if (stock <= 0) {
      alert('Out of stock!');
      return;
    }

    try {
      await axios.post(`${API_URL}/cart`, {
        productId,
        quantity: 1,
      });
      alert('Added to cart!');
      onAddToCart();
      fetchProducts();
    } catch (error) {
      alert('Error: ' + (error.response?.data?.message || error.message));
    }
  };

  return (
    <div className="product-tab">
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
      </div>

      <button 
        className="add-product-btn"
        onClick={() => {
          setEditingId(null);
          setFormData({ name: '', description: '', price: '', stock: '', image: null });
          setShowForm(!showForm);
        }}
      >
        {showForm ? 'Close' : 'Add Product'}
      </button>

      {showForm && (
        <form className="product-form" onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder="Product name"
            value={formData.name}
            onChange={handleInputChange}
            required
          />
          <input
            type="text"
            name="description"
            placeholder="Description"
            value={formData.description}
            onChange={handleInputChange}
            required
          />
          <input
            type="number"
            name="price"
            placeholder="Price"
            value={formData.price}
            onChange={handleInputChange}
            step="0.01"
            required
          />
          <input
            type="number"
            name="stock"
            placeholder="Stock quantity"
            value={formData.stock}
            onChange={handleInputChange}
            required
          />
          <input
            type="file"
            name="image"
            accept="image/*"
            onChange={handleInputChange}
          />
          <button type="submit" className="submit-btn">
            {editingId ? 'Update' : 'Create'} Product
          </button>
        </form>
      )}

      {loading ? (
        <p className="loading">Loading products...</p>
      ) : products.length === 0 ? (
        <p className="no-products">No products found. Add one to get started!</p>
      ) : (
        <div className="products-grid">
          {products.map((product) => (
            <div key={product.id} className="product-card">
              {product.image && (
                <img src={`http://localhost:5000${product.image}`} alt={product.name} />
              )}
              <div className="product-info">
                <h3>{product.name}</h3>
                <p className="description">{product.description}</p>
                <p className="price">${product.price.toFixed(2)}</p>
                <p className="stock">
                  Stock: <span className={product.stock > 0 ? 'in-stock' : 'out-of-stock'}>
                    {product.stock}
                  </span>
                </p>
                <div className="actions">
                  <button
                    className="add-cart-btn"
                    onClick={() => handleAddToCart(product.id, product.stock)}
                    disabled={product.stock <= 0}
                  >
                    Add to Cart
                  </button>
                  <button
                    className="edit-btn"
                    onClick={() => handleEdit(product)}
                  >
                    Edit
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(product.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProductTab;
