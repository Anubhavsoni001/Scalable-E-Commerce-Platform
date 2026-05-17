const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { verifyToken, requireAdmin } = require('../../../shared/middleware/auth');

// Public routes
router.get('/products', productController.getProducts);
router.get('/products/:id', productController.getProductById);
router.get('/categories', productController.getCategories);

// Admin routes
router.post('/products', verifyToken, requireAdmin, productController.createProduct);
router.put('/products/:id', verifyToken, requireAdmin, productController.updateProduct);
router.delete('/products/:id', verifyToken, requireAdmin, productController.deleteProduct);
router.post('/categories', verifyToken, requireAdmin, productController.createCategory);

// Internal route (service-to-service)
router.put('/inventory', productController.updateInventory);

module.exports = router;
