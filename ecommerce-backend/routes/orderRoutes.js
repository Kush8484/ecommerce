const express = require('express');
const router = express.Router();
const { createOrder, getMyOrders, getOrderById, getOrders, updateOrderStatus, getDashboardStats } = require('../controllers/orderController');
const { protect, optionalProtect, admin } = require('../middleware/authMiddleware');

// Admin
router.get('/stats/dashboard', protect, admin, getDashboardStats);
router.get('/all', protect, admin, getOrders);
router.put('/:id/status', protect, admin, updateOrderStatus);

// Create order — works for BOTH guests and logged-in users
router.route('/').post(optionalProtect, createOrder);

// User (requires login)
router.get('/myorders', protect, getMyOrders);
router.get('/:id', protect, getOrderById);

module.exports = router;