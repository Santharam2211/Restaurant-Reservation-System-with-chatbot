import express from 'express';
import {
  getHallsByRestaurant,
  createHall,
  updateHall,
  deleteHall,
} from '../controllers/hallController.js';
import { protect, adminOrManager } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.get('/restaurant/:restaurantId', getHallsByRestaurant);
router.post('/', protect, adminOrManager, upload.single('image'), createHall);
router.put('/:id', protect, adminOrManager, upload.single('image'), updateHall);
router.delete('/:id', protect, adminOrManager, deleteHall);

export default router;
