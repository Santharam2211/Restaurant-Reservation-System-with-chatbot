import express from 'express';
import {
  createOrder,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  getOrderById,
} from '../controllers/orderController.js';
import { protect, adminOrManager } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createOrder);
router.get('/user', protect, getUserOrders);
router.get('/all', protect, adminOrManager, getAllOrders);
router.get('/:id', protect, getOrderById);
router.put('/:id', protect, adminOrManager, updateOrderStatus);

export default router;
