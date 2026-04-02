const express = require('express');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(require('cors')());

const DATA_FILE = path.join(__dirname, 'cart.json');
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]', 'utf8');

function readCart() {
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw || '[]');
}

function writeCart(items) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), 'utf8');
}

const PRODUCT_SERVICE = process.env.PRODUCT_SERVICE_URL || 'http://localhost:5001';

app.get('/api/health', (req, res) => res.json({ message: 'Cart Service running' }));

app.get('/api/cart', (req, res) => {
  const cart = readCart();
  res.json(cart);
});

app.post('/api/cart', async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    if (!productId || quantity === undefined) return res.status(400).json({ message: 'productId and quantity required' });

    const productResp = await axios.get(`${PRODUCT_SERVICE}/api/products/${productId}`);
    const product = productResp.data;

    if (product.stock < quantity) return res.status(400).json({ message: 'Insufficient stock' });

    const cartItems = readCart();
    const existing = cartItems.find(item => item.productId === productId);
    if (existing) {
      const newQty = existing.quantity + quantity;
      if (product.stock < newQty) return res.status(400).json({ message: 'Insufficient stock' });
      existing.quantity = newQty;
      writeCart(cartItems);
      await axios.patch(`${PRODUCT_SERVICE}/api/products/${productId}/stock`, { quantity: -quantity });
      return res.json(existing);
    }

    const newItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      productId,
      productName: product.name,
      productPrice: product.price,
      productImage: product.image,
      quantity,
      createdAt: new Date().toISOString(),
    };

    cartItems.push(newItem);
    writeCart(cartItems);
    await axios.patch(`${PRODUCT_SERVICE}/api/products/${productId}/stock`, { quantity: -quantity });
    res.status(201).json(newItem);
  } catch (error) {
    const message = error.response?.data?.message || error.message;
    res.status(error.response?.status || 500).json({ message });
  }
});

app.put('/api/cart/:id', async (req, res) => {
  try {
    const { quantity } = req.body;
    if (quantity === undefined) return res.status(400).json({ message: 'quantity is required' });

    const cartItems = readCart();
    const item = cartItems.find(i => i.id === req.params.id);
    if (!item) return res.status(404).json({ message: 'Cart item not found' });

    const productResp = await axios.get(`${PRODUCT_SERVICE}/api/products/${item.productId}`);
    const product = productResp.data;

    const diff = quantity - item.quantity;
    if (diff > 0 && product.stock < diff) return res.status(400).json({ message: 'Insufficient stock' });

    item.quantity = quantity;
    writeCart(cartItems);
    await axios.patch(`${PRODUCT_SERVICE}/api/products/${item.productId}/stock`, { quantity: -diff });
    res.json(item);
  } catch (error) {
    const message = error.response?.data?.message || error.message;
    res.status(error.response?.status || 500).json({ message });
  }
});

app.delete('/api/cart/:id', async (req, res) => {
  try {
    const cartItems = readCart();
    const idx = cartItems.findIndex(i => i.id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: 'Cart item not found' });

    const item = cartItems.splice(idx, 1)[0];
    writeCart(cartItems);

    await axios.patch(`${PRODUCT_SERVICE}/api/products/${item.productId}/stock`, { quantity: item.quantity });
    res.json({ message: 'Cart item removed' });
  } catch (error) {
    const message = error.response?.data?.message || error.message;
    res.status(error.response?.status || 500).json({ message });
  }
});

app.delete('/api/cart', (req, res) => {
  writeCart([]);
  res.json({ message: 'Cart cleared' });
});

const port = process.env.PORT || 5002;
app.listen(port, () => console.log(`Cart Service run on ${port}`));
