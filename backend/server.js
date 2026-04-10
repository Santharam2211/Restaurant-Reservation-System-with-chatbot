import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { initializeStatusScheduler } from './services/statusScheduler.js';

import authRoutes from './routes/auth.js';
import restaurantRoutes from './routes/restaurant.js';
import tableRoutes from './routes/table.js';
import menuRoutes from './routes/menu.js';
import hallRoutes from './routes/hall.js';
import reservationRoutes from './routes/reservation.js';
import orderRoutes from './routes/order.js';
import hallBookingRoutes from './routes/hallBooking.js';
import paymentRoutes from './routes/payment.js';
import chatbotRoutes from './routes/chatbot.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

connectDB();

// Initialize the status scheduler to auto-update expired bookings
initializeStatusScheduler();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/receipts', express.static(path.join(__dirname, 'receipts')));

app.get('/', (req, res) => {
  res.json({ message: 'Restaurant Reservation API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/halls', hallRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/hall-bookings', hallBookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api', chatbotRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
