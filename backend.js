// Data Management System
class DataManager {
    constructor() {
        this.apiPath = 'https://teddy-backend-64ip.onrender.com/api';
        this.storageKeys = {
            products: 'curledmacrame_products',
            orders: 'curledmacrame_orders',
            settings: 'curledmacrame_settings',
            productTypes: 'curledmacrame_product_types',
            adminPasswordHash: 'curledmacrame_admin_password_hash',
            adminToken: 'curledmacrame_admin_token'
        };
        this.products = [];
        this.productTypes = [];
        this.settings = null;
        this.orders = [];
        this.ready = this.init();
    }

    async init() {
        await this.loadDataFromServer();
        if (!this.products.length) {
            this.loadLocalProducts();
        }
        if (!this.productTypes.length) {
            this.loadLocalTypes();
        }
        if (!this.settings) {
            this.loadLocalSettings();
        }
    }

    async loadDataFromServer() {
        try {
            const [products, types, settings] = await Promise.all([
                this.fetchJson('/products'),
                this.fetchJson('/types'),
                this.fetchJson('/settings')
            ]);
            if (Array.isArray(products)) {
                this.products = products;
            }
            if (Array.isArray(types)) {
                this.productTypes = types;
            }
            if (settings && typeof settings === 'object') {
                this.settings = settings;
            }
        } catch (e) {
            console.warn('Server unavailable, using local data fallback.', e);
        }
    }

    async fetchJson(endpoint, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };
        const response = await fetch(this.apiPath + endpoint, { ...options, headers });
        if (!response.ok) {
            const text = await response.text();
            throw new Error(`API ${endpoint} failed: ${response.status} ${text}`);
        }
        return response.json();
    }

    getAdminToken() {
        return localStorage.getItem(this.storageKeys.adminToken);
    }

    setAdminToken(token) {
        if (token) {
            localStorage.setItem(this.storageKeys.adminToken, token);
        } else {
            localStorage.removeItem(this.storageKeys.adminToken);
        }
    }

    getAuthHeaders() {
        const token = this.getAdminToken();
        return token ? { Authorization: `Bearer ${token}` } : {};
    }

    getProducts() {
        return this.products.slice();
    }

    loadLocalProducts() {
        const products = this._readLocal(this.storageKeys.products) || [];
        if (products.length) {
            this.products = products;
        } else {
            this.setDefaultProducts();
        }
    }

    saveProducts(products) {
        this.products = products.slice();
        this._writeLocal(this.storageKeys.products, this.products);
        this.updateProductDisplay();
    }

    setDefaultProducts() {
        const defaultProducts = [
            {
                id: 1,
                name: 'Wall Hanging',
                description: 'Soft neutral textures perfect for living rooms and bedrooms.',
                price: 42,
                discount: 0,
                images: ['https://curledmacrame.com/product1.png'],
                video: null,
                type: 'Wall Hangings',
                featured: true
            },
            {
                id: 2,
                name: 'Plant Hanger',
                description: 'Stylish support for your favorite plants with boho charm.',
                price: 28,
                discount: 0,
                images: ['https://curledmacrame.com/product2.png'],
                video: null,
                type: 'Plant Hangers',
                featured: true
            },
            {
                id: 3,
                name: 'Gift Set',
                description: 'Ready-to-gift bundle for housewarmings and special occasions.',
                price: 55,
                discount: 10,
                images: ['https://curledmacrame.com/product3.png'],
                video: null,
                type: 'Gift Sets',
                featured: true
            }
        ];
        this.saveProducts(defaultProducts);
    }

    // Product Types Management
    getProductTypes() {
        return this.productTypes.slice();
    }

    loadLocalTypes() {
        const types = this._readLocal(this.storageKeys.productTypes) || [];
        if (types.length) {
            this.productTypes = types;
        } else {
            this.setDefaultProductTypes();
        }
    }

    saveProductTypes(types) {
        this.productTypes = types.slice();
        this._writeLocal(this.storageKeys.productTypes, types);
    }

    setDefaultProductTypes() {
        const defaultTypes = ['Wall Hangings', 'Plant Hangers', 'Gift Sets', 'Home Decor'];
        this.saveProductTypes(defaultTypes);
    }

    addProductType(typeName) {
        const types = this.getProductTypes();
        if (!types.includes(typeName)) {
            types.push(typeName);
            this.saveProductTypes(types);
            return true;
        }
        return false;
    }

    removeProductType(typeName) {
        const types = this.getProductTypes();
        const filtered = types.filter(t => t !== typeName);
        this.saveProductTypes(filtered);
    }

    getAdminPasswordHash() {
        return localStorage.getItem(this.storageKeys.adminPasswordHash) || null;
    }

    saveAdminPasswordHash(hash) {
        localStorage.setItem(this.storageKeys.adminPasswordHash, hash);
    }

    async hashPassword(password) {
        try {
            if (window.crypto && crypto.subtle) {
                const encoder = new TextEncoder();
                const data = encoder.encode(password);
                const digest = await crypto.subtle.digest('SHA-256', data);
                return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
            }
        } catch (e) {
            console.warn('Secure hash unavailable, falling back to basic hash.');
        }

        // Fallback if crypto.subtle is unavailable in the browser
        return password.split('').reduce((hash, char) => {
            const code = char.charCodeAt(0);
            return ((hash << 5) - hash) + code;
        }, 0).toString();
    }

    getProductsByType(type) {
        const products = this.getProducts();
        return products.filter(p => p.type === type);
    }

    // Orders Management
    getOrders() {
        try {
            return JSON.parse(localStorage.getItem(this.storageKeys.orders)) || [];
        } catch (e) {
            console.error('Error loading orders:', e);
            return [];
        }
    }

    saveOrder(order) {
        try {
            const orders = this.getOrders();
            orders.unshift(order); // Add to beginning
            localStorage.setItem(this.storageKeys.orders, JSON.stringify(orders));
        } catch (e) {
            console.error('Error saving order:', e);
        }
    }

    deleteOrder(orderId) {
        try {
            const orders = this.getOrders();
            const filteredOrders = orders.filter(order => order.timestamp !== orderId);
            localStorage.setItem(this.storageKeys.orders, JSON.stringify(filteredOrders));
        } catch (e) {
            console.error('Error deleting order:', e);
        }
    }

    // Settings Management
    getSettings() {
        return this.settings;
    }

    loadLocalSettings() {
        try {
            const settings = JSON.parse(localStorage.getItem(this.storageKeys.settings));
            if (settings) {
                this.settings = settings;
            }
        } catch (e) {
            console.error('Error loading settings:', e);
        }
    }

    saveSettings(settings) {
        this.settings = settings;
        this._writeLocal(this.storageKeys.settings, settings);
        this.saveSettingsToServer(settings).catch(() => {
            console.warn('Unable to save settings to server; working locally.');
        });
    }

    async saveSettingsToServer(settings) {
        if (!this.getAdminToken()) return;
        await this.fetchJson('/settings', {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify(settings)
        });
    }

    setDefaultSettings() {
        const defaultSettings = {
            businessEmail: 'curledm@gmail.com',
            businessWhatsApp: '+917415036637'
        };
        this.saveSettings(defaultSettings);
    }

    // Cart Management
    getCart() {
        try {
            return JSON.parse(localStorage.getItem('curledmacrame_cart')) || [];
        } catch (e) {
            console.error('Error loading cart:', e);
            return [];
        }
    }

    saveCart(cart) {
        try {
            localStorage.setItem('curledmacrame_cart', JSON.stringify(cart));
            updateCartCount();
        } catch (e) {
            console.error('Error saving cart:', e);
        }
    }

    addToCart(product, quantity = 1) {
        const cart = this.getCart();
        const existingItem = cart.find(item => item.id === product.id);

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.push({ ...product, quantity });
        }

        this.saveCart(cart);
        return true;
    }

    removeFromCart(productId) {
        const cart = this.getCart();
        const filteredCart = cart.filter(item => item.id !== productId);
        this.saveCart(filteredCart);
    }

    clearCart() {
        this.saveCart([]);
    }

    getCartTotal() {
        const cart = this.getCart();
        return cart.reduce((total, item) => {
            const discountedPrice = item.discount > 0
                ? item.price * (1 - item.discount / 100)
                : item.price;
            return total + (discountedPrice * item.quantity);
        }, 0);
    }

    _readLocal(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch (e) {
            console.error(`Error reading ${key}:`, e);
            return [];
        }
    }

    _writeLocal(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.error(`Error writing ${key}:`, e);
        }
    }

    async addProductOnServer(product) {
        if (!this.getAdminToken()) return null;
        return this.fetchJson('/products', {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify(product)
        });
    }

    async updateProductOnServer(product) {
        if (!this.getAdminToken()) return null;
        return this.fetchJson(`/products/${product.id}`, {
            method: 'PUT',
            headers: this.getAuthHeaders(),
            body: JSON.stringify(product)
        });
    }

    async deleteProductOnServer(productId) {
        if (!this.getAdminToken()) return null;
        return this.fetchJson(`/products/${productId}`, {
            method: 'DELETE',
            headers: this.getAuthHeaders()
        });
    }

    // Display Methods
    updateProductDisplay() {
        const products = this.getProducts();
        const featuredGrid = document.getElementById('featured-products-grid');
        if (featuredGrid) {
            const featuredProducts = getFeaturedProducts(products, 3);
            renderProductCards(featuredProducts, featuredGrid);
            return;
        }

        const productGrid = document.querySelector('.product-grid');
        if (productGrid) {
            renderProductCards(products, productGrid);
        }
    }
}

// Initialize Data Manager
const dataManager = new DataManager();

// Admin System
let isAdminLoggedIn = false;
let currentProductMedia = { images: [], video: null };
const productSliderIndexes = {};

function showAdminLogin() {
    document.getElementById('admin-modal').style.display = 'flex';
    document.getElementById('admin-login').style.display = 'block';
    document.getElementById('admin-panel').style.display = 'none';
}

function closeAdminModal() {
    document.getElementById('admin-modal').style.display = 'none';
}

async function adminLogin() {
    const password = document.getElementById('admin-password').value;
    if (!password) {
        alert('Please enter an admin password.');
        return;
    }

    const email = 'admin@curledmacrame.com';
    let authSuccess = false;

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (response.ok) {
            const data = await response.json();
            dataManager.setAdminToken(data.token);
            authSuccess = true;
        } else {
            throw new Error('Server authentication failed');
        }
    } catch (e) {
        console.warn('Server login failed, falling back to local admin password.', e);
    }

    const storedHash = dataManager.getAdminPasswordHash();
    const loginHash = await dataManager.hashPassword(password);

    if (!storedHash) {
        dataManager.saveAdminPasswordHash(loginHash);
        isAdminLoggedIn = true;
        document.getElementById('admin-login').style.display = 'none';
        document.getElementById('admin-panel').style.display = 'block';
        loadAdminData();
        alert('✅ Admin password saved. You are now logged in.');
        return;
    }

    if (storedHash === loginHash) {
        isAdminLoggedIn = true;
        if (!authSuccess) {
            alert('⚠️ Logged in locally because the server login failed. Product upload will still work locally.');
        }
        document.getElementById('admin-login').style.display = 'none';
        document.getElementById('admin-panel').style.display = 'block';
        loadAdminData();
    } else {
        alert('Incorrect password!');
    }
}

function showTab(tabName, event) {
    // Hide all tabs
    document.querySelectorAll('.admin-tab-content').forEach(tab => {
        tab.style.display = 'none';
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    const tab = document.getElementById(tabName + '-tab');
    if (tab) {
        tab.style.display = 'block';
    }

    let activeButton = null;
    if (event && event.target) {
        activeButton = event.target;
    }
    if (!activeButton) {
        activeButton = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
    }
    if (activeButton) {
        activeButton.classList.add('active');
    }
}

function resetProductMediaPreview() {
    currentProductMedia = { images: [], video: null };
    const imagesInput = document.getElementById('product-images');
    const videoInput = document.getElementById('product-video');
    if (imagesInput) imagesInput.value = '';
    if (videoInput) videoInput.value = '';
    renderProductMediaPreview();
}

function renderProductMediaPreview() {
    const preview = document.getElementById('product-media-preview');
    if (!preview) return;
    let html = '';

    if (currentProductMedia.images.length) {
        html += '<div class="media-photos-preview">';
        currentProductMedia.images.forEach((src, index) => {
            html += `
                <div class="photo-preview-item">
                    <img src="${src}" alt="Product Photo ${index + 1}">
                    <button type="button" class="remove-media-btn" onclick="removeProductImage(${index})">Remove</button>
                </div>`;
        });
        html += '</div>';
    }

    if (currentProductMedia.video) {
        html += `
            <div class="media-video-preview">
                <video controls src="${currentProductMedia.video}"></video>
                <button type="button" class="remove-media-btn" onclick="removeProductVideo()">Remove video</button>
            </div>`;
    }

    if (!html) {
        html = '<p class="file-hint">Upload up to 10 photos and one video (max 30 seconds). Supported on mobile and desktop.</p>';
    }

    preview.innerHTML = html;
}

function parseFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function isImageFile(file) {
    const extensionPattern = /\.(jpe?g|png|gif|bmp|webp|svg|avif|heic|heif)$/i;
    if (file.type && file.type.startsWith('image/')) {
        return true;
    }
    return extensionPattern.test(file.name);
}

function handleProductImageFiles(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const maxImages = 10;
    const maxFileSize = 10 * 1024 * 1024; // 10 MB per image
    const selected = [];
    const skipped = [];

    for (const file of files) {
        if (!isImageFile(file)) {
            skipped.push(`\"${file.name}\" is not a supported image.`);
            continue;
        }
        if (file.size > maxFileSize) {
            skipped.push(`\"${file.name}\" exceeds 10MB and was skipped.`);
            continue;
        }
        if (selected.length >= maxImages - currentProductMedia.images.length) {
            break;
        }
        selected.push(file);
    }

    if (!selected.length) {
        if (skipped.length) {
            alert(skipped.join('\n'));
        }
        event.target.value = '';
        return;
    }

    Promise.all(selected.map(parseFileAsDataURL))
        .then(results => {
            currentProductMedia.images = currentProductMedia.images.concat(results).slice(0, maxImages);
            renderProductMediaPreview();
            event.target.value = '';
            if (skipped.length) {
                alert(skipped.join('\n'));
            }
        })
        .catch(() => {
            alert('Unable to load selected photo(s). Please try again.');
        });
}

function handleProductVideoFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
        alert('Please select a valid video file.');
        event.target.value = '';
        return;
    }
    if (file.size > 30 * 1024 * 1024) {
        alert('Video must be 30 seconds or less and under 30MB.');
        event.target.value = '';
        return;
    }

    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.src = url;

    video.onloadedmetadata = async function () {
        URL.revokeObjectURL(url);
        if (video.duration > 30) {
            alert('Video must be 30 seconds or shorter.');
            event.target.value = '';
            return;
        }
        try {
            currentProductMedia.video = await parseFileAsDataURL(file);
            renderProductMediaPreview();
        } catch (e) {
            alert('Unable to load selected video. Please try again.');
        }
    };

    video.onerror = function () {
        URL.revokeObjectURL(url);
        alert('Unable to read the selected video.');
        event.target.value = '';
    };
}

function removeProductImage(index) {
    if (index >= 0 && index < currentProductMedia.images.length) {
        currentProductMedia.images.splice(index, 1);
        renderProductMediaPreview();
    }
}

function removeProductVideo() {
    currentProductMedia.video = null;
    const videoInput = document.getElementById('product-video');
    if (videoInput) videoInput.value = '';
    renderProductMediaPreview();
}

function changeProductSlide(productId, direction) {
    const products = dataManager.getProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const images = getProductImages(product);
    if (!images.length) return;

    const currentIndex = productSliderIndexes[productId] || 0;
    const nextIndex = (currentIndex + direction + images.length) % images.length;
    productSliderIndexes[productId] = nextIndex;

    const slider = document.getElementById(`slider-${productId}`);
    if (!slider) return;
    const img = slider.querySelector('img');
    if (img) img.src = images[nextIndex];
    slider.querySelectorAll('.slider-dot').forEach((dot, idx) => {
        dot.classList.toggle('active', idx === nextIndex);
    });
}

function setProductSlide(productId, index) {
    const products = dataManager.getProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const images = getProductImages(product);
    if (!images.length) return;
    const slideIndex = Math.min(Math.max(0, index), images.length - 1);
    productSliderIndexes[productId] = slideIndex;

    const slider = document.getElementById(`slider-${productId}`);
    if (!slider) return;
    const img = slider.querySelector('img');
    if (img) img.src = images[slideIndex];
    slider.querySelectorAll('.slider-dot').forEach((dot, idx) => {
        dot.classList.toggle('active', idx === slideIndex);
    });
}

function getProductImages(product) {
    if (Array.isArray(product.images) && product.images.length) {
        return product.images;
    }
    if (product.image) {
        return [product.image];
    }
    return [];
}

function getCartItemImage(item) {
    if (Array.isArray(item.images) && item.images.length) {
        return item.images[0];
    }
    if (item.image) {
        return item.image;
    }
    return 'https://via.placeholder.com/120';
}

function formatCurrency(amount) {
    return `Rs ${amount.toFixed(2)}`;
}

function truncateText(text, maxLength = 30) {
    if (!text) return '';
    return text.length > maxLength ? text.slice(0, maxLength).trim() + '...' : text;
}

function getFeaturedProducts(products, limit = 3) {
    const featured = products.filter(p => p.featured);
    if (featured.length >= limit) {
        return featured.slice(0, limit);
    }
    const fallback = products.filter(p => !featured.includes(p));
    return featured.concat(fallback).slice(0, limit);
}

function renderProductCards(products, grid) {
    if (!grid) return;
    if (products.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #999;">No products available yet.</p>';
        return;
    }

    grid.innerHTML = products.map(product => {
        const images = getProductImages(product);
        const hasSlider = images.length > 1;
        const galleryHtml = images.length ? `
            <div class="product-slider" id="slider-${product.id}">
                ${hasSlider ? '<button class="slider-arrow prev" onclick="changeProductSlide(' + product.id + ', -1)" aria-label="Previous image">‹</button>' : ''}
                <img src="${images[0]}" alt="${product.name}">
                ${hasSlider ? '<button class="slider-arrow next" onclick="changeProductSlide(' + product.id + ', 1)" aria-label="Next image">›</button>' : ''}
                ${hasSlider ? '<div class="slider-dots">' + images.map((_, idx) => `<button class="slider-dot${idx === 0 ? ' active' : ''}" onclick="setProductSlide(${product.id}, ${idx})" aria-label="View image ${idx + 1}"></button>`).join('') + '</div>' : ''}
            </div>` : '';
        const videoHtml = product.video ? `
            <div class="product-video-card">
                <video controls muted playsinline preload="metadata" src="${product.video}"></video>
            </div>` : '';
        const descriptionText = truncateText(product.description, 30);

        return `
            <article class="product-card animate-card">
                ${galleryHtml}
                <div class="product-card-content">
                    <h3>${product.name}</h3>
                    <p>${descriptionText}</p>
                </div>
                <span class="price">
                    ${product.discount > 0 ? `<span class="original-price">${formatCurrency(product.price)}</span> ${formatCurrency(product.price * (1 - product.discount / 100))}` : formatCurrency(product.price)}
                    ${product.discount > 0 ? `<span class="discount-badge">${product.discount}% OFF</span>` : ''}
                </span>
                ${videoHtml}
                <div class="product-quantity">
                    <label for="qty-${product.id}">Qty</label>
                    <input id="qty-${product.id}" class="product-qty-input" type="number" min="1" value="1">
                </div>
                <button class="add-to-cart-btn" onclick="addProductToCart(${product.id})">Add to Cart 🛒</button>
            </article>`;
    }).join('');
}

function updateProductDisplay() {
    const products = this.getProducts();
    const featuredGrid = document.getElementById('featured-products-grid');
    if (featuredGrid) {
        const featuredProducts = getFeaturedProducts(products, 3);
        renderProductCards(featuredProducts, featuredGrid);
        return;
    }

    const productGrid = document.querySelector('.product-grid');
    if (productGrid) {
        renderProductCards(products, productGrid);
    }
}

function loadAllProducts() {
    const products = dataManager.getProducts();
    const grid = document.getElementById('all-products-grid');
    if (!grid) return;
    renderProductCards(products, grid);
}

function filterProductsByType(type, event) {
    const grid = document.getElementById('all-products-grid');
    if (!grid) return;

    const products = type === 'all' ? dataManager.getProducts() : dataManager.getProductsByType(type);
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    const activeBtn = event ? event.currentTarget || event.target : document.querySelector(`.filter-btn[data-type="${type}"]`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }

    renderProductCards(products, grid);
}

function loadProductsList() {
    const products = dataManager.getProducts();
    const productsList = document.getElementById('products-list');

    productsList.innerHTML = products.map(product => {
        const previewImage = getProductImages(product)[0] || 'https://via.placeholder.com/120';
        const mediaLabel = [];
        if (product.images && product.images.length > 1) mediaLabel.push(`${product.images.length} photos`);
        if (product.video) mediaLabel.push('video included');
        const productMeta = mediaLabel.length ? `<span class="product-meta">${mediaLabel.join(' • ')}</span>` : '';

        return `
            <div class="product-admin-item">
                <div style="display: flex; align-items: center; gap: 14px;">
                    <img src="${previewImage}" alt="${product.name}" loading="lazy">
                    <div class="product-info">
                        <h4>${product.name}</h4>
                        <p>${formatCurrency(product.price)} ${product.discount > 0 ? `(${product.discount}% off)` : ''}</p>
                        ${productMeta}
                    </div>
                </div>
                <div class="product-actions">
                    <button class="btn-edit" onclick="editProduct(${product.id})">Edit</button>
                    <button class="btn-delete" onclick="deleteProduct(${product.id})">Delete</button>
                </div>
            </div>`;
    }).join('');
}

function loadAdminData() {
    loadProductsList();
    loadOrdersList();
    loadSettings();
    loadProductTypes();
}

function loadOrdersList() {
    const orders = dataManager.getOrders();
    const ordersList = document.getElementById('orders-list');

    if (orders.length === 0) {
        ordersList.innerHTML = '<p>No orders yet.</p>';
        return;
    }

    ordersList.innerHTML = orders.slice(0, 50).map(order => `
        <div class="order-item">
            <h4>${order.name} - ${order.paymentType}</h4>
            <p><strong>Phone:</strong> ${order.phone}</p>
            <p><strong>Email:</strong> ${order.email}</p>
            <p><strong>Address:</strong> ${order.address}</p>
            <p><strong>Date:</strong> ${order.date}</p>
            <button class="btn-delete-order" onclick="deleteOrder(${order.timestamp})">Delete Order</button>
        </div>
    `).join('');
}

function deleteOrder(orderId) {
    if (confirm('Are you sure you want to delete this order?')) {
        dataManager.deleteOrder(orderId);
        loadOrdersList();
    }
}

// Product Types Management Functions
function loadProductTypes() {
    const types = dataManager.getProductTypes();
    const typesList = document.getElementById('types-list');

    if (!typesList) return;

    if (types.length === 0) {
        typesList.innerHTML = '<p>No product types saved yet.</p>';
        return;
    }

    typesList.innerHTML = types.map(type => `
        <div class="type-item">
            <span class="type-name">${type}</span>
            <button class="btn-delete" onclick="deleteProductType('${type}')">Delete</button>
        </div>
    `).join('');
}

function showAddTypeForm() {
    const typeName = prompt('Enter new product type:');
    if (typeName && typeName.trim()) {
        const trimmed = typeName.trim();
        if (dataManager.addProductType(trimmed)) {
            loadProductTypes();
            populateProductTypeSelect();
            loadProductTypeFilters();
            alert(`✅ Product type "${trimmed}" added successfully!`);
        } else {
            alert('This product type already exists!');
        }
    }
}

function deleteProductType(typeName) {
    if (confirm(`Are you sure you want to delete the type "${typeName}"?`)) {
        dataManager.removeProductType(typeName);
        loadProductTypes();
        populateProductTypeSelect();
        loadProductTypeFilters();
        alert('✅ Product type deleted successfully!');
    }
}

// Populate product type dropdown in add product form
function populateProductTypeSelect() {
    const types = dataManager.getProductTypes();
    const select = document.getElementById('product-type');
    if (!select) return;
    select.innerHTML = '<option value="">Select Product Type</option>';
    types.forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        select.appendChild(option);
    });
}

// Load product type filter buttons
function loadProductTypeFilters() {
    const types = dataManager.getProductTypes();
    const container = document.getElementById('product-types-filter');
    
    if (!container) return;

    container.innerHTML = '<button class="filter-btn active" data-type="all" onclick="filterProductsByType(\'all\', event)">All Products</button>';
    
    types.forEach(type => {
        const btn = document.createElement('button');
        btn.className = 'filter-btn';
        btn.textContent = type;
        btn.dataset.type = type;
        btn.onclick = (e) => filterProductsByType(type, e);
        container.appendChild(btn);
    });
}

function loadSettings() {
    const settings = dataManager.getSettings();
    if (settings) {
        document.getElementById('business-email').value = settings.businessEmail || 'curledm@gmail.com';
        document.getElementById('business-whatsapp').value = settings.businessWhatsApp || '+917415036637';
    }
    updateContactDetails();
}

function showAddProductForm() {
    document.getElementById('product-modal-title').textContent = 'Add New Product';
    document.getElementById('product-form').reset();
    populateProductTypeSelect();
    resetProductMediaPreview();
    document.getElementById('product-modal').style.display = 'flex';
}

function closeProductModal() {
    document.getElementById('product-modal').style.display = 'none';
}

function editProduct(id) {
    const products = dataManager.getProducts();
    const product = products.find(p => p.id === id);

    if (product) {
        document.getElementById('product-modal-title').textContent = 'Edit Product';
        document.getElementById('product-name').value = product.name;
        document.getElementById('product-description').value = product.description;
        document.getElementById('product-price').value = product.price;
        document.getElementById('product-discount').value = product.discount;
        document.getElementById('product-image').value = product.image || '';
        document.getElementById('product-type').value = product.type || '';
        document.getElementById('product-featured').checked = product.featured || false;

        currentProductMedia = {
            images: Array.isArray(product.images) && product.images.length ? product.images.slice() : (product.image ? [product.image] : []),
            video: product.video || null
        };
        renderProductMediaPreview();

        document.getElementById('product-form').dataset.editId = id;
        document.getElementById('product-modal').style.display = 'flex';
    }
}

function deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product?')) {
        const products = dataManager.getProducts();
        const filteredProducts = products.filter(p => p.id !== id);
        dataManager.saveProducts(filteredProducts);
        if (dataManager.getAdminToken()) {
            dataManager.deleteProductOnServer(id).catch(() => {
                console.warn('Failed to delete product on server.');
            });
        }
        loadProductsList();
    }
}

function saveSettings() {
    const businessEmail = document.getElementById('business-email').value.trim();
    const businessWhatsApp = document.getElementById('business-whatsapp').value.trim();

    if (!businessEmail || !businessWhatsApp) {
        alert('Please fill in all fields.');
        return;
    }

    dataManager.saveSettings({ businessEmail, businessWhatsApp });
    updateContactDetails();
    alert('✅ Settings saved successfully!');
}

function updateContactDetails() {
    const settings = dataManager.getSettings();
    if (settings) {
        const emailLink = document.getElementById('contact-email-link');
        if (emailLink) {
            emailLink.href = `mailto:${settings.businessEmail}`;
            emailLink.textContent = settings.businessEmail;
        }

        const whatsappLink = document.getElementById('contact-whatsapp-link');
        if (whatsappLink) {
            const whatsappNumber = settings.businessWhatsApp.replace(/[^0-9]/g, '');
            whatsappLink.href = `https://wa.me/${whatsappNumber}`;
            whatsappLink.textContent = settings.businessWhatsApp;
        }
    }
}

// Form Handlers
function initializeProductForm() {
    const productForm = document.getElementById('product-form');
    if (!productForm) return;

    productForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        const name = document.getElementById('product-name').value.trim();
        let description = document.getElementById('product-description').value.trim();
        const price = parseFloat(document.getElementById('product-price').value);
        const discount = parseInt(document.getElementById('product-discount').value) || 0;
        const image = document.getElementById('product-image').value.trim();
        const type = document.getElementById('product-type').value.trim();
        const featured = document.getElementById('product-featured').checked;
        const images = currentProductMedia.images.length ? currentProductMedia.images : (image ? [image] : []);
        const video = currentProductMedia.video || null;

        if (description.length > 30) {
            description = description.slice(0, 30).trim();
            alert('Description is limited to 30 characters and has been shortened automatically.');
        }

        if (!name || !description || !price || !type || !images.length) {
            alert('Please fill all fields and add at least one image or a valid image URL.');
            return;
        }

        const products = dataManager.getProducts();
        const editId = this.dataset.editId;

        if (editId) {
            const index = products.findIndex(p => p.id == editId);
            if (index !== -1) {
                const updatedProduct = { ...products[index], name, description, price, discount, type, featured, images, video };
                products[index] = updatedProduct;
                dataManager.saveProducts(products);
                if (dataManager.getAdminToken()) {
                    await dataManager.updateProductOnServer(updatedProduct).catch(() => {
                        console.warn('Failed to update product on server.');
                    });
                }
            }
            delete this.dataset.editId;
        } else {
            const newId = Math.max(...products.map(p => p.id), 0) + 1;
            const newProduct = { id: newId, name, description, price, discount, type, featured, images, video };
            products.push(newProduct);
            dataManager.saveProducts(products);
            if (dataManager.getAdminToken()) {
                const savedProduct = await dataManager.addProductOnServer(newProduct).catch(() => {
                    console.warn('Failed to add product to server.');
                    return null;
                });
                if (savedProduct && savedProduct.id) {
                    newProduct.id = savedProduct.id;
                    products[products.length - 1] = newProduct;
                    dataManager.saveProducts(products);
                }
            }
        }

        closeProductModal();
        loadProductsList();
    });
}

function updatePaymentMethod() {
    const qrSection = document.getElementById('qr-section');
    const checkedInput = document.querySelector('input[name="payment"]:checked');
    if (!qrSection || !checkedInput) {
        return;
    }
    const paymentMethod = checkedInput.value;
    qrSection.classList.toggle('hidden', paymentMethod !== 'qr');
}

function addProductToCart(productId) {
    const products = dataManager.getProducts();
    const product = products.find(p => p.id === productId);
    const qtyInput = document.getElementById(`qty-${productId}`);
    const quantity = qtyInput ? parseInt(qtyInput.value, 10) : 1;
    const addQuantity = Number.isInteger(quantity) && quantity > 0 ? quantity : 1;

    if (product) {
        dataManager.addToCart(product, addQuantity);
        alert(`✅ "${product.name}" added to cart!`);
        updateOrderPageSection();
    }
}

function updateCartCount() {
    const cart = dataManager.getCart();
    const count = cart.length;
    const badge = document.getElementById('cart-count');
    if (badge) {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'inline' : 'none';
    }
}

function updateOrderPageSection() {
    const cart = dataManager.getCart();
    const cartContents = document.getElementById('order-cart-contents');
    const cartEmpty = document.getElementById('order-cart-empty');
    const orderDetailsSection = document.getElementById('order-details-section');
    const orderButton = document.getElementById('order-open-cart-btn');

    if (!cartContents || !cartEmpty || !orderDetailsSection) return;

    if (cart.length === 0) {
        cartContents.innerHTML = '';
        cartEmpty.style.display = 'block';
        orderDetailsSection.classList.add('hidden');
        if (orderButton) orderButton.style.display = 'inline-flex';
        return;
    }

    cartEmpty.style.display = 'none';
    orderDetailsSection.classList.remove('hidden');
    if (orderButton) orderButton.style.display = 'none';

    const total = dataManager.getCartTotal();
    cartContents.innerHTML = cart.map(item => {
        const discountedPrice = item.discount > 0 ? item.price * (1 - item.discount / 100) : item.price;
        return `
            <div class="order-cart-item">
                <div>
                    <strong>${item.name}</strong>
                    <p>${item.quantity} x ${formatCurrency(discountedPrice)}</p>
                </div>
                <span>${formatCurrency(discountedPrice * item.quantity)}</span>
            </div>`;
    }).join('');
    cartContents.innerHTML += `
        <div class="order-cart-total">
            <strong>Total</strong>
            <strong>${formatCurrency(total)}</strong>
        </div>`;
}

function showCart() {
    document.getElementById('cart-modal').style.display = 'flex';
    loadCartItems();
}

function closeCart() {
    document.getElementById('cart-modal').style.display = 'none';
}

function loadCartItems() {
    const cart = dataManager.getCart();
    const cartList = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');

    if (cart.length === 0) {
        cartList.innerHTML = '<p style="text-align: center; padding: 40px; color: #999;">Your cart is empty 🛒</p>';
        cartTotal.textContent = formatCurrency(0);
        updateOrderPageSection();
        return;
    }

    cartList.innerHTML = cart.map(item => {
        const discountedPrice = item.discount > 0
            ? (item.price * (1 - item.discount / 100))
            : item.price;
        const imageSrc = getCartItemImage(item);
        return `
            <div class="cart-item">
                <div class="cart-item-image">
                    <img src="${imageSrc}" alt="${item.name}">
                </div>
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p class="cart-item-price">
                        ${item.discount > 0 ?
                `<span style="text-decoration: line-through; color: #999;">${formatCurrency(item.price)}</span> ${formatCurrency(discountedPrice)}` :
                `${formatCurrency(item.price)}`}
                    </p>
                    <p class="cart-item-quantity">Quantity: <strong>${item.quantity}</strong></p>
                    <p class="cart-item-subtotal">Subtotal: <strong>${formatCurrency(discountedPrice * item.quantity)}</strong></p>
                </div>
                <button class="cart-remove-btn" onclick="removeCartItem(${item.id})">Remove ✕</button>
            </div>
        `;
    }).join('');

    const total = dataManager.getCartTotal();
    cartTotal.textContent = formatCurrency(total);
    updateOrderPageSection();
}

function removeCartItem(productId) {
    dataManager.removeFromCart(productId);
    loadCartItems();
    updateOrderPageSection();
}

function checkoutCart() {
    const cart = dataManager.getCart();
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }
    showOrderSummary();
}

function showOrderSummary() {
    closeCart();
    const cart = dataManager.getCart();
    const modal = document.getElementById('order-summary-modal');
    const itemsList = document.getElementById('order-summary-items');
    const totalElem = document.getElementById('order-summary-total');
    const nameInput = document.getElementById('checkout-name');
    const phoneInput = document.getElementById('checkout-phone');
    const emailInput = document.getElementById('checkout-email');
    const addressInput = document.getElementById('checkout-address');

    if (!modal || !itemsList || !totalElem) return;

    itemsList.innerHTML = cart.map(item => {
        const discountedPrice = item.discount > 0
            ? item.price * (1 - item.discount / 100)
            : item.price;
        const lineTotal = discountedPrice * item.quantity;
        return `
            <div class="checkout-summary-item">
                <div>
                    <strong>${item.name}</strong>
                    <p>${item.quantity} x ${formatCurrency(discountedPrice)}</p>
                </div>
                <span>${formatCurrency(lineTotal)}</span>
            </div>`;
    }).join('');

    totalElem.textContent = formatCurrency(dataManager.getCartTotal());

    if (nameInput) nameInput.value = '';
    if (phoneInput) phoneInput.value = '';
    if (emailInput) emailInput.value = '';
    if (addressInput) addressInput.value = '';

    modal.style.display = 'flex';
}

function closeOrderSummary() {
    const modal = document.getElementById('order-summary-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function confirmOrderSummary() {
    const cart = dataManager.getCart();
    if (cart.length === 0) {
        alert('Please add items to your cart first.');
        return;
    }

    const name = document.getElementById('checkout-name').value.trim();
    const phone = document.getElementById('checkout-phone').value.trim();
    const email = document.getElementById('checkout-email').value.trim();
    const address = document.getElementById('checkout-address').value.trim();
    const paymentTypeInput = document.querySelector('input[name="checkout-payment"]:checked');
    const paymentType = paymentTypeInput ? paymentTypeInput.value : 'Cash on Delivery';

    if (!name || !phone || !email || !address) {
        alert('Please fill in all delivery details.');
        return;
    }

    const order = {
        name,
        phone,
        email,
        address,
        paymentType,
        cartItems: cart,
        totalAmount: dataManager.getCartTotal(),
        date: new Date().toLocaleString(),
        timestamp: Date.now()
    };

    dataManager.saveOrder(order);
    sendOrderWhatsApp(order);

    closeOrderSummary();
    dataManager.clearCart();
    loadCartItems();
    updateOrderPageSection();
    updateCartCount();

    alert('✅ Order confirmed! Your delivery details and order have been saved.');
}

function sendOrderWhatsApp(order) {
    const settings = dataManager.getSettings();
    const businessWhatsApp = settings ? settings.businessWhatsApp : '+917415036637';
    const orderLines = order.cartItems.map(item => `- ${item.name} (Qty: ${item.quantity})`).join('%0A');
    const businessMessage = `*New Order from Curled Macrame*  *Customer Details:*Name: ${order.name}Phone: ${order.phone} Email: ${order.email} Address: ${order.address} *Items:${orderLines} *Total Amount:* ${formatCurrency(order.totalAmount)} *Payment Method:* ${order.paymentType} *Order Date:* ${order.date} Please confirm this order and arrange delivery.`;
    const businessWhatsappUrl = `https://wa.me/${businessWhatsApp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(businessMessage)}`;
    window.open(businessWhatsappUrl, '_blank');
}

function scrollToProducts() {
    const productsSection = document.getElementById('products') || document.getElementById('shop-page');
    if (productsSection) {
        productsSection.scrollIntoView({ behavior: 'smooth' });
        return;
    }
    window.location.href = 'products.html';
}

function placeOrder() {
    const cart = dataManager.getCart();
    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const email = document.getElementById('email').value.trim();
    const address = document.getElementById('address').value.trim();
    const paymentMethodInput = document.querySelector('input[name="payment"]:checked');
    const paymentMethod = paymentMethodInput ? paymentMethodInput.value : 'delivery';

    if (cart.length === 0) {
        alert('Please add products to your cart before placing an order.');
        return;
    }
    if (!name || !phone || !email || !address) {
        alert('Please fill in all order details.');
        return;
    }

    const paymentType = paymentMethod === 'delivery' ? 'Cash on Delivery' : 'Online Payment (QR Code)';

    const order = {
        name,
        phone,
        email,
        address,
        paymentType,
        date: new Date().toLocaleString(),
        timestamp: Date.now()
    };
    dataManager.saveOrder(order);

    const settings = dataManager.getSettings();
    const businessWhatsApp = settings ? settings.businessWhatsApp : '+917415036637';

    const businessMessage = `*New Order from Curled Macrame* *Customer Details:Name: ${name}Phone: ${phone} Email: ${email} Address: ${address} *Payment Method:* ${paymentType} *Order Date:* ${new Date().toLocaleString()} Please confirm this order and arrange delivery.`;

    const businessWhatsappUrl = `https://wa.me/${businessWhatsApp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(businessMessage)}`;
    window.open(businessWhatsappUrl, '_blank');

    const customerMessage = `*Thank you for your order, ${name}!* 🛍️ *Order Details:*Name: ${name}Phone: ${phone}Email: ${email}Address: ${address} *Payment Method:* ${paymentType} *Order Date:* ${new Date().toLocaleString()} Your order has been received and is being processed.Our team will contact you within 24 hours to confirm delivery details.Thank you for choosing Curled Macrame! 🌿`;

    setTimeout(() => {
        const customerWhatsappUrl = `https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(customerMessage)}`;
        window.open(customerWhatsappUrl, '_blank');
    }, 2000);

    alert(`Order placed successfully! 🎉\n\nWe've sent your order details to our WhatsApp for processing and you'll receive a confirmation message shortly.\n\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\nAddress: ${address}\nPayment Method: ${paymentType}\n\nOur team will contact you soon!`);

    document.getElementById('order-form').reset();
    updatePaymentMethod();
}

let scrollTimeout;
function debounceScroll() {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
        // Lazy load images or perform other optimizations
    }, 100);
}

document.addEventListener('DOMContentLoaded', function () {
    const menuToggle = document.querySelector('.mobile-menu-toggle');
    const nav = document.querySelector('.main-nav');

    menuToggle.addEventListener('click', function () {
        nav.classList.toggle('active');
        menuToggle.classList.toggle('active');
    });

    nav.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') {
            nav.classList.remove('active');
            menuToggle.classList.remove('active');
        }
    });

    document.addEventListener('click', function (e) {
        if (!menuToggle.contains(e.target) && !nav.contains(e.target)) {
            nav.classList.remove('active');
            menuToggle.classList.remove('active');
        }
    });

    updatePaymentMethod();
    dataManager.ready.then(() => {
        dataManager.updateProductDisplay();
        updateContactDetails();
        updateCartCount();
        updateOrderPageSection();
        populateProductTypeSelect();
        initializeProductForm();
        loadProductTypeFilters();
        loadAllProducts();
    }).catch((error) => {
        console.warn('Data manager failed to initialize:', error);
        dataManager.updateProductDisplay();
        updateContactDetails();
        updateCartCount();
        updateOrderPageSection();
        populateProductTypeSelect();
        initializeProductForm();
        loadProductTypeFilters();
        loadAllProducts();
    });

    window.addEventListener('scroll', debounceScroll, { passive: true });

    window.addEventListener('error', function (e) {
        console.error('Site error:', e.error);
    });

    if ('serviceWorker' in navigator) {
        // navigator.serviceWorker.register('/sw.js');
    }
});

window.onclick = function (event) {
    const adminModal = document.getElementById('admin-modal');
    const productModal = document.getElementById('product-modal');

    if (event.target === adminModal) {
        closeAdminModal();
    }
    if (event.target === productModal) {
        closeProductModal();
    }
};
