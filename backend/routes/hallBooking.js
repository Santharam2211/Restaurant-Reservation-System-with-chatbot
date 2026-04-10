import express from 'express';
import {
  createHallBooking,
  getUserHallBookings,
  getAllHallBookings,
  updateHallBookingStatus,
  getHallBookingById,
} from '../controllers/hallBookingController.js';
import { protect, adminOrManager } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createHallBooking);
router.get('/user', protect, getUserHallBookings);
router.get('/all', protect, adminOrManager, getAllHallBookings);
router.get('/:id', protect, getHallBookingById);
router.put('/:id', protect, adminOrManager, updateHallBookingStatus);

export default router;
