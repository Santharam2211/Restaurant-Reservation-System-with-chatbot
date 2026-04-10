import express from 'express';
import {
  createReservation,
  getUserReservations,
  getAllReservations,
  updateReservationStatus,
  getReservationById,
} from '../controllers/reservationController.js';
import { protect, adminOrManager } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createReservation);
router.get('/user', protect, getUserReservations);
router.get('/all', protect, adminOrManager, getAllReservations);
router.get('/:id', protect, getReservationById);
router.put('/:id', protect, adminOrManager, updateReservationStatus);

export default router;
