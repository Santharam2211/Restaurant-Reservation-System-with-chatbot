import express from 'express';
import {
  getMenuByRestaurant,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '../controllers/menuController.js';
import { protect, adminOrManager } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.get('/restaurant/:restaurantId', getMenuByRestaurant);
router.post('/', protect, adminOrManager, upload.single('image'), createMenuItem);
router.put('/:id', protect, adminOrManager, upload.single('image'), updateMenuItem);
router.delete('/:id', protect, adminOrManager, deleteMenuItem);

export default router;
