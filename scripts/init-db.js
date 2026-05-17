// MongoDB initialization script
// This runs when the MongoDB container starts for the first time

// Create databases
const databases = [
  'ecommerce_users',
  'ecommerce_products',
  'ecommerce_orders',
  'ecommerce_payments',
  'ecommerce_notifications',
];

databases.forEach((dbName) => {
  db = db.getSiblingDB(dbName);
  db.createCollection('init');
  db.init.drop();
  print(`✅ Created database: ${dbName}`);
});

// Seed admin user in users database
db = db.getSiblingDB('ecommerce_users');
db.createCollection('users');
print('✅ Created users collection');

// Seed categories and products in products database
db = db.getSiblingDB('ecommerce_products');

db.createCollection('categories');
db.createCollection('products');

db.categories.insertMany([
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'Electronic devices and gadgets',
    isActive: true,
    sortOrder: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Clothing',
    slug: 'clothing',
    description: 'Fashion and apparel',
    isActive: true,
    sortOrder: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Books',
    slug: 'books',
    description: 'Books and literature',
    isActive: true,
    sortOrder: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Home & Garden',
    slug: 'home-garden',
    description: 'Home improvement and garden supplies',
    isActive: true,
    sortOrder: 4,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Sports & Outdoors',
    slug: 'sports-outdoors',
    description: 'Sports equipment and outdoor gear',
    isActive: true,
    sortOrder: 5,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
]);

print('✅ Seeded categories');

// Get category IDs for product seeding
const electronicsId = db.categories.findOne({ slug: 'electronics' })._id;
const clothingId = db.categories.findOne({ slug: 'clothing' })._id;
const booksId = db.categories.findOne({ slug: 'books' })._id;
const homeId = db.categories.findOne({ slug: 'home-garden' })._id;
const sportsId = db.categories.findOne({ slug: 'sports-outdoors' })._id;

db.products.insertMany([
  {
    name: 'Wireless Bluetooth Headphones',
    slug: 'wireless-bluetooth-headphones',
    description: 'Premium noise-canceling wireless headphones with 30-hour battery life, comfortable over-ear design, and crystal-clear audio quality.',
    price: 149.99,
    compareAtPrice: 199.99,
    category: electronicsId,
    brand: 'AudioTech',
    sku: 'ELEC-001',
    images: [{ url: 'https://picsum.photos/seed/headphones/400/400', alt: 'Wireless Headphones', isPrimary: true }],
    inventory: { quantity: 150, reserved: 0, lowStockThreshold: 20 },
    attributes: [{ name: 'Color', value: 'Black' }, { name: 'Battery Life', value: '30 hours' }],
    tags: ['wireless', 'bluetooth', 'noise-canceling', 'headphones'],
    rating: { average: 4.5, count: 234 },
    isActive: true,
    isFeatured: true,
    weight: 0.35,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Smart Watch Pro',
    slug: 'smart-watch-pro',
    description: 'Feature-rich smartwatch with health monitoring, GPS, water resistance, and 7-day battery life.',
    price: 299.99,
    compareAtPrice: 349.99,
    category: electronicsId,
    brand: 'TechWear',
    sku: 'ELEC-002',
    images: [{ url: 'https://picsum.photos/seed/smartwatch/400/400', alt: 'Smart Watch', isPrimary: true }],
    inventory: { quantity: 80, reserved: 0, lowStockThreshold: 15 },
    attributes: [{ name: 'Display', value: 'AMOLED' }, { name: 'Water Resistance', value: '50m' }],
    tags: ['smartwatch', 'fitness', 'health', 'wearable'],
    rating: { average: 4.3, count: 156 },
    isActive: true,
    isFeatured: true,
    weight: 0.05,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: '4K Ultra HD Webcam',
    slug: '4k-ultra-hd-webcam',
    description: 'Professional 4K webcam with auto-focus, low-light correction, and built-in microphone for video calls.',
    price: 89.99,
    category: electronicsId,
    brand: 'VisionPro',
    sku: 'ELEC-003',
    images: [{ url: 'https://picsum.photos/seed/webcam/400/400', alt: 'Webcam', isPrimary: true }],
    inventory: { quantity: 200, reserved: 0, lowStockThreshold: 30 },
    attributes: [{ name: 'Resolution', value: '4K' }],
    tags: ['webcam', '4k', 'streaming', 'video-calls'],
    rating: { average: 4.7, count: 89 },
    isActive: true,
    isFeatured: false,
    weight: 0.15,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Premium Cotton T-Shirt',
    slug: 'premium-cotton-t-shirt',
    description: 'Ultra-soft 100% organic cotton t-shirt with a modern fit. Available in multiple colors.',
    price: 29.99,
    compareAtPrice: 39.99,
    category: clothingId,
    brand: 'EcoWear',
    sku: 'CLTH-001',
    images: [{ url: 'https://picsum.photos/seed/tshirt/400/400', alt: 'Cotton T-Shirt', isPrimary: true }],
    inventory: { quantity: 500, reserved: 0, lowStockThreshold: 50 },
    attributes: [{ name: 'Material', value: 'Organic Cotton' }, { name: 'Size', value: 'M' }],
    tags: ['cotton', 'organic', 't-shirt', 'casual'],
    rating: { average: 4.6, count: 312 },
    isActive: true,
    isFeatured: true,
    weight: 0.2,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Running Shoes Elite',
    slug: 'running-shoes-elite',
    description: 'Lightweight running shoes with advanced cushioning technology and breathable mesh upper.',
    price: 129.99,
    compareAtPrice: 159.99,
    category: sportsId,
    brand: 'SpeedFit',
    sku: 'SPRT-001',
    images: [{ url: 'https://picsum.photos/seed/shoes/400/400', alt: 'Running Shoes', isPrimary: true }],
    inventory: { quantity: 120, reserved: 0, lowStockThreshold: 20 },
    attributes: [{ name: 'Size', value: '10' }, { name: 'Color', value: 'Blue/White' }],
    tags: ['running', 'shoes', 'athletic', 'fitness'],
    rating: { average: 4.8, count: 198 },
    isActive: true,
    isFeatured: true,
    weight: 0.4,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'JavaScript: The Definitive Guide',
    slug: 'javascript-the-definitive-guide',
    description: 'Comprehensive guide to the JavaScript programming language for beginners and experienced developers.',
    price: 49.99,
    category: booksId,
    brand: "O'Reilly",
    sku: 'BOOK-001',
    images: [{ url: 'https://picsum.photos/seed/jsbook/400/400', alt: 'JavaScript Book', isPrimary: true }],
    inventory: { quantity: 300, reserved: 0, lowStockThreshold: 25 },
    attributes: [{ name: 'Pages', value: '706' }, { name: 'Format', value: 'Paperback' }],
    tags: ['javascript', 'programming', 'web-development', 'learning'],
    rating: { average: 4.4, count: 567 },
    isActive: true,
    isFeatured: false,
    weight: 1.2,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Smart Home Hub',
    slug: 'smart-home-hub',
    description: 'Central smart home controller compatible with all major smart home ecosystems. Voice control enabled.',
    price: 79.99,
    compareAtPrice: 99.99,
    category: homeId,
    brand: 'HomeSmart',
    sku: 'HOME-001',
    images: [{ url: 'https://picsum.photos/seed/smarthome/400/400', alt: 'Smart Home Hub', isPrimary: true }],
    inventory: { quantity: 90, reserved: 0, lowStockThreshold: 15 },
    attributes: [{ name: 'Connectivity', value: 'WiFi, Bluetooth, Zigbee' }],
    tags: ['smart-home', 'iot', 'voice-control', 'automation'],
    rating: { average: 4.2, count: 145 },
    isActive: true,
    isFeatured: true,
    weight: 0.3,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Mechanical Keyboard RGB',
    slug: 'mechanical-keyboard-rgb',
    description: 'Full-size mechanical keyboard with customizable RGB backlighting, hot-swappable switches, and programmable macros.',
    price: 119.99,
    compareAtPrice: 149.99,
    category: electronicsId,
    brand: 'KeyCraft',
    sku: 'ELEC-004',
    images: [{ url: 'https://picsum.photos/seed/keyboard/400/400', alt: 'Mechanical Keyboard', isPrimary: true }],
    inventory: { quantity: 175, reserved: 0, lowStockThreshold: 25 },
    attributes: [{ name: 'Switch Type', value: 'Cherry MX Blue' }, { name: 'Layout', value: 'Full-size' }],
    tags: ['keyboard', 'mechanical', 'rgb', 'gaming'],
    rating: { average: 4.6, count: 278 },
    isActive: true,
    isFeatured: false,
    weight: 1.0,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
]);

print('✅ Seeded products');
print('🚀 Database initialization complete!');
