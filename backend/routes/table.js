import express from 'express';
import {
  getTablesByRestaurant,
  createTable,
  updateTable,
  deleteTable,
} from '../controllers/tableController.js';
import { protect, adminOrManager } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.get('/restaurant/:restaurantId', getTablesByRestaurant);
router.post('/', protect, adminOrManager, upload.single('image'), createTable);
router.put('/:id', protect, adminOrManager, upload.single('image'), updateTable);
router.delete('/:id', protect, adminOrManager, deleteTable);

export default router;
