const Product = require('../models/Product');
const Category = require('../models/Category');
const { ApiError, asyncHandler } = require('../../../shared/middleware/errorHandler');

/**
 * Get all products with filtering, sorting, and pagination
 */
const getProducts = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    sort = '-createdAt',
    category,
    minPrice,
    maxPrice,
    search,
    brand,
    isFeatured,
  } = req.query;

  const filter = { isActive: true };

  if (category) filter.category = category;
  if (brand) filter.brand = brand;
  if (isFeatured) filter.isFeatured = isFeatured === 'true';
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
  }
  if (search) {
    filter.$text = { $search: search };
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit)),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

/**
 * Get single product by ID
 */
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name slug');

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  res.json({ success: true, data: { product } });
});

/**
 * Create a new product (admin only)
 */
const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(req.body);
  await product.populate('category', 'name slug');

  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: { product },
  });
});

/**
 * Update a product (admin only)
 */
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).populate('category', 'name slug');

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  res.json({
    success: true,
    message: 'Product updated successfully',
    data: { product },
  });
});

/**
 * Delete a product (admin only)
 */
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  res.json({ success: true, message: 'Product deleted successfully' });
});

/**
 * Get all categories
 */
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true })
    .populate('subcategories')
    .sort('sortOrder');

  res.json({ success: true, data: { categories } });
});

/**
 * Create a category (admin only)
 */
const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);

  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    data: { category },
  });
});

/**
 * Update inventory (used by order service)
 */
const updateInventory = asyncHandler(async (req, res) => {
  const { productId, quantity, action } = req.body; // action: 'reserve' | 'release' | 'deduct'

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  switch (action) {
    case 'reserve':
      if (product.inventory.quantity - product.inventory.reserved < quantity) {
        throw new ApiError(400, 'Insufficient inventory');
      }
      product.inventory.reserved += quantity;
      break;
    case 'release':
      product.inventory.reserved = Math.max(0, product.inventory.reserved - quantity);
      break;
    case 'deduct':
      product.inventory.quantity -= quantity;
      product.inventory.reserved = Math.max(0, product.inventory.reserved - quantity);
      break;
    default:
      throw new ApiError(400, 'Invalid action');
  }

  await product.save();

  res.json({
    success: true,
    message: `Inventory ${action} successful`,
    data: { inventory: product.inventory },
  });
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  createCategory,
  updateInventory,
};
