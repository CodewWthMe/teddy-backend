const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT-SECRET || 'replace-this-with-a-secure-secret';
const ADMIN_EMAIL = process.env.ADMIN-EMAIL || 'curledm@gmail.com';
const ADMIN_PASSWORD = process.env.ADMIN-PASSWORD || 'Marcam123@123';

const STORAGE_PATH = path.join(__dirname, 'server-storage');
const DATA_FILES = {
    products: path.join(STORAGE_PATH, 'products.json'),
    productTypes: path.join(STORAGE_PATH, 'productTypes.json'),
    settings: path.join(STORAGE_PATH, 'settings.json'),
    orders: path.join(STORAGE_PATH, 'orders.json')
};

app.use(cors());
app.use(bodyParser.json({ limit: '200mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '200mb' }));
app.use('/server-storage', (req, res) => res.status(404).send('Not found'));
app.use(express.static(path.join(__dirname), {
    dotfiles: 'ignore',
    index: false,
    extensions: ['html', 'css', 'js', 'png', 'jpg', 'jpeg', 'svg', 'webp']
}));

function ensureStorage() {
    if (!fs.existsSync(STORAGE_PATH)) {
        fs.mkdirSync(STORAGE_PATH, { recursive: true });
    }
    Object.values(DATA_FILES).forEach(file => {
        if (!fs.existsSync(file)) {
            fs.writeFileSync(file, '[]', 'utf-8');
        }
    });
}

function readData(fileKey) {
    try {
        const raw = fs.readFileSync(DATA_FILES[fileKey], 'utf-8');
        return JSON.parse(raw);
    } catch (err) {
        console.error(`Error reading ${fileKey}:`, err);
        return [];
    }
}

function writeData(fileKey, data) {
    try {
        fs.writeFileSync(DATA_FILES[fileKey], JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
        console.error(`Error writing ${fileKey}:`, err);
    }
}

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        req.user = user;
        next();
    });
}

app.get('/api/products', (req, res) => {
    res.json(readData('products'));
});

app.post('/api/products', authenticateToken, (req, res) => {
    const products = readData('products');
    const product = req.body;
    if (!product || !product.name || !product.description || !product.type || !product.images?.length) {
        return res.status(400).json({ error: 'Invalid product payload' });
    }
    const newId = Math.max(0, ...products.map(p => p.id || 0)) + 1;
    const newProduct = { ...product, id: newId };
    writeData('products', [...products, newProduct]);
    res.json(newProduct);
});

app.put('/api/products/:id', authenticateToken, (req, res) => {
    const products = readData('products');
    const id = parseInt(req.params.id, 10);
    const index = products.findIndex(p => p.id === id);
    if (index === -1) {
        return res.status(404).json({ error: 'Product not found' });
    }
    products[index] = { ...products[index], ...req.body, id };
    writeData('products', products);
    res.json(products[index]);
});

app.delete('/api/products/:id', authenticateToken, (req, res) => {
    const products = readData('products');
    const id = parseInt(req.params.id, 10);
    const filtered = products.filter(p => p.id !== id);
    writeData('products', filtered);
    res.json({ success: true });
});

app.get('/api/types', (req, res) => {
    res.json(readData('productTypes'));
});

app.post('/api/types', authenticateToken, (req, res) => {
    const types = readData('productTypes');
    const typeName = req.body.type;
    if (!typeName || !typeName.trim()) {
        return res.status(400).json({ error: 'Invalid type name' });
    }
    const trimmed = typeName.trim();
    if (types.includes(trimmed)) {
        return res.status(409).json({ error: 'Type already exists' });
    }
    writeData('productTypes', [...types, trimmed]);
    res.json({ success: true });
});

app.delete('/api/types', authenticateToken, (req, res) => {
    const typeName = req.body.type;
    if (!typeName || !typeName.trim()) {
        return res.status(400).json({ error: 'Invalid type name' });
    }
    const types = readData('productTypes');
    const filtered = types.filter(t => t !== typeName);
    writeData('productTypes', filtered);
    res.json({ success: true });
});

app.get('/api/settings', (req, res) => {
    res.json(readData('settings'));
});

app.post('/api/settings', authenticateToken, (req, res) => {
    const settings = req.body;
    if (!settings || !settings.businessEmail || !settings.businessWhatsApp) {
        return res.status(400).json({ error: 'Invalid settings payload' });
    }
    writeData('settings', settings);
    res.json({ success: true });
});

app.get('/api/orders', authenticateToken, (req, res) => {
    res.json(readData('orders'));
});

app.post('/api/orders', (req, res) => {
    const orders = readData('orders');
    const order = req.body;
    if (!order || !order.name || !order.address || !order.cartItems?.length) {
        return res.status(400).json({ error: 'Invalid order payload' });
    }
    const newOrder = { ...order, id: Date.now() };
    writeData('orders', [newOrder, ...orders]);
    res.json(newOrder);
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: '8h' });
    res.json({ token });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

ensureStorage();

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
