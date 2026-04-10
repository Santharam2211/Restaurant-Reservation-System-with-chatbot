import express from 'express';
import { chatResponse } from '../controllers/chatbotController.js';

const router = express.Router();

router.post('/chatbot', chatResponse);

export default router;
