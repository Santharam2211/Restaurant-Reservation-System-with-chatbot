import express from 'express';
import {
  createPayment,
  getUserPayments,
  getAllPayments,
  generateReceipt,
  downloadReceipt,
} from '../controllers/paymentController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createPayment);
router.post('/receipt', protect, generateReceipt);
router.get('/receipt/:filename', downloadReceipt);
router.get('/user', protect, getUserPayments);
router.get('/all', protect, admin, getAllPayments);

export default router;
