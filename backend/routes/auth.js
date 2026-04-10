import express from 'express';
import { register, login, getProfile, updateProfile, addWalletBalance, createManager, getManagers } from '../controllers/authController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.route('/profile')
  .get(protect, getProfile)
  .put(protect, updateProfile);

router.post('/wallet/add', protect, addWalletBalance);

router.route('/managers')
  .post(protect, admin, createManager)
  .get(protect, admin, getManagers);

export default router;
