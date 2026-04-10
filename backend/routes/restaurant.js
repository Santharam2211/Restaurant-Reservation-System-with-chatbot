import express from 'express';
import {
  getAllRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  getRestaurantDetails,
  addReview,
  getRestaurantReviews,
  searchNearbyRestaurants,
} from '../controllers/restaurantController.js';
import { protect, admin, optionalProtect } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Search nearby restaurants endpoint (must be before /:id routes)
router.get('/search/nearby', searchNearbyRestaurants);

router.get('/', optionalProtect, getAllRestaurants);
router.get('/:id', getRestaurantById);
router.get('/:id/details', getRestaurantDetails);
router.get('/:id/reviews', getRestaurantReviews);
router.post('/reviews', protect, addReview);
router.post('/', protect, admin, upload.single('image'), createRestaurant);
router.put('/:id', protect, admin, upload.single('image'), updateRestaurant);
router.delete('/:id', protect, admin, deleteRestaurant);

export default router;
