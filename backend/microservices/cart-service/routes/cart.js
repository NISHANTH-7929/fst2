const express = require('express');
const router = express.Router();
const axios = require('axios');
const Cart = require('../models/Cart');

const PRODUCT_SERVICE = process.env.PRODUCT_SERVICE_URL || 'http://localhost:5001';

// Get all cart items
router.get('/', async (req, res) => {
  try {
    const cartItems = await Cart.find();
    res.json(cartItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add to cart
router.post('/', async (req, res) => {
  const { productId, quantity } = req.body;

  if (!productId || !quantity) {
    return res.status(400).json({ message: 'Product ID and quantity are required' });
  }

  try {
    // Check if product exists and has enough stock
    const productResponse = await axios.get(`${PRODUCT_SERVICE}/api/products/${productId}`);
    const product = productResponse.data;

    if (product.stock < quantity) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    // Check if product already in cart
    const existingCartItem = await Cart.findOne({ productId });
    if (existingCartItem) {
      const newQuantity = existingCartItem.quantity + quantity;
      if (product.stock < newQuantity) {
        return res.status(400).json({ message: 'Insufficient stock' });
      }
      existingCartItem.quantity = newQuantity;
      const updatedItem = await existingCartItem.save();
      return res.status(200).json(updatedItem);
    }

    // Create new cart item and reduce stock
    const cartItem = new Cart({
      productId,
      productName: product.name,
      productPrice: product.price,
      productImage: product.image,
      quantity: parseInt(quantity),
    });

    // Update product stock
    await axios.patch(`${PRODUCT_SERVICE}/api/products/${productId}/stock`, {
      quantity: -quantity,
    });

    const savedCartItem = await cartItem.save();
    res.status(201).json(savedCartItem);
  } catch (error) {
    const message = error.response?.data?.message || error.message;
    res.status(error.response?.status || 400).json({ message });
  }
});

// Update cart item quantity
router.put('/:id', async (req, res) => {
  try {
    const cartItem = await Cart.findById(req.params.id);
    if (!cartItem) return res.status(404).json({ message: 'Cart item not found' });

    const { quantity } = req.body;
    if (!quantity) return res.status(400).json({ message: 'Quantity is required' });

    const quantityDifference = quantity - cartItem.quantity;

    // Check product stock first
    const productResponse = await axios.get(`${PRODUCT_SERVICE}/api/products/${cartItem.productId}`);
    const product = productResponse.data;

    if (quantityDifference > 0 && product.stock < quantityDifference) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    // Update product stock
    await axios.patch(`${PRODUCT_SERVICE}/api/products/${cartItem.productId}/stock`, {
      quantity: -quantityDifference,
    });

    cartItem.quantity = quantity;
    const updatedItem = await cartItem.save();
    res.json(updatedItem);
  } catch (error) {
    const message = error.response?.data?.message || error.message;
    res.status(error.response?.status || 400).json({ message });
  }
});

// Remove from cart
router.delete('/:id', async (req, res) => {
  try {
    const cartItem = await Cart.findByIdAndDelete(req.params.id);
    if (!cartItem) return res.status(404).json({ message: 'Cart item not found' });

    // Restore stock
    await axios.patch(`${PRODUCT_SERVICE}/api/products/${cartItem.productId}/stock`, {
      quantity: cartItem.quantity,
    });

    res.json({ message: 'Item removed from cart' });
  } catch (error) {
    const message = error.response?.data?.message || error.message;
    res.status(error.response?.status || 500).json({ message });
  }
});

module.exports = router;
