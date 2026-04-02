const express = require('express');
const axios = require('axios');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());

const PRODUCT_SERVICE = process.env.PRODUCT_SERVICE_URL || 'http://localhost:5001';
const CART_SERVICE = process.env.CART_SERVICE_URL || 'http://localhost:5002';

// Set up proxies BEFORE body parsers to avoid consuming streams
app.all('/api/products*', createProxyMiddleware({ 
  target: PRODUCT_SERVICE, 
  changeOrigin: true
}));
app.all('/api/cart*', createProxyMiddleware({ 
  target: CART_SERVICE, 
  changeOrigin: true
}));
app.all('/uploads*', createProxyMiddleware({ 
  target: PRODUCT_SERVICE, 
  changeOrigin: true
}));

app.use(express.json());

// =====================
// PRODUCT ROUTES
// =====================

// Proxies handle all the product and cart routes natively.

// =====================
// HEALTH CHECKS
// =====================

app.get('/api/health', (req, res) => {
  res.json({ message: 'API Gateway running' });
});

app.get('/api/services/status', async (req, res) => {
  try {
    const productStatus = await axios.get(`${PRODUCT_SERVICE}/api/health`);
    const cartStatus = await axios.get(`${CART_SERVICE}/api/health`);
    
    res.json({
      gateway: 'running',
      productService: productStatus.data,
      cartService: cartStatus.data,
    });
  } catch (error) {
    res.status(503).json({ 
      message: 'One or more services are down',
      error: error.message 
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✓ API Gateway running on port ${PORT}`);
  console.log(`  → Product Service: ${PRODUCT_SERVICE}`);
  console.log(`  → Cart Service: ${CART_SERVICE}`);
});
