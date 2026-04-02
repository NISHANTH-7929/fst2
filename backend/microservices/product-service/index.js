const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(require('cors')());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const DATA_FILE = path.join(__dirname, 'products.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]', 'utf8');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

function readProducts() {
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw || '[]');
}

function writeProducts(products) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(products, null, 2), 'utf8');
}

app.get('/api/health', (req, res) => res.json({ message: 'Product Service running' }));

app.get('/api/products', (req, res) => {
  const products = readProducts();
  const q = (req.query.search || '').trim().toLowerCase();
  if (!q) return res.json(products);
  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
  );
  res.json(filtered);
});

app.get('/api/products/:id', (req, res) => {
  const product = readProducts().find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
});

app.post('/api/products', upload.single('image'), (req, res) => {
  const { name, description, price, stock } = req.body;
  if (!name || !description || !price || stock === undefined) {
    return res.status(400).json({ message: 'Missing product fields' });
  }

  const products = readProducts();
  const product = {
    id: uuidv4(),
    name,
    description,
    price: Number(price),
    stock: Number(stock),
    image: req.file ? `/uploads/${path.basename(req.file.path)}` : null,
    createdAt: new Date().toISOString(),
  };
  products.push(product);
  writeProducts(products);
  res.status(201).json(product);
});

app.put('/api/products/:id', upload.single('image'), (req, res) => {
  const products = readProducts();
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Product not found' });

  const product = products[idx];
  const { name, description, price, stock } = req.body;
  if (name) product.name = name;
  if (description) product.description = description;
  if (price !== undefined) product.price = Number(price);
  if (stock !== undefined) product.stock = Number(stock);
  if (req.file) product.image = `/uploads/${path.basename(req.file.path)}`;

  products[idx] = product;
  writeProducts(products);
  res.json(product);
});

app.delete('/api/products/:id', (req, res) => {
  let products = readProducts();
  const exist = products.some(p => p.id === req.params.id);
  if (!exist) return res.status(404).json({ message: 'Product not found' });
  products = products.filter(p => p.id !== req.params.id);
  writeProducts(products);
  res.json({ message: 'Product deleted' });
});

app.patch('/api/products/:id/stock', (req, res) => {
  const products = readProducts();
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });

  const delta = Number(req.body.quantity || 0);
  if (Number.isNaN(delta)) return res.status(400).json({ message: 'quantity must be numeric' });
  if (product.stock + delta < 0) return res.status(400).json({ message: 'Insufficient stock' });

  product.stock += delta;
  writeProducts(products);
  res.json(product);
});

const port = process.env.PORT || 5001;
app.listen(port, () => console.log(`Product Service run on ${port}`));
