const mongoose = require('mongoose');

const CartSchema = new mongoose.Schema({
  productId: {
    type: String,
    required: true,
  },
  productName: String,
  productPrice: Number,
  productImage: String,
  quantity: {
    type: Number,
    required: true,
    default: 1,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Cart', CartSchema);
