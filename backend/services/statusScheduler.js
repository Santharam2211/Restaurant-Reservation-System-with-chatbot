import cron from 'node-cron';
import Reservation from '../models/Reservation.js';
import HallBooking from '../models/HallBooking.js';
import Table from '../models/Table.js';
import Hall from '../models/Hall.js';

/**
 * Check if a booking time has passed
 * @param {Date} bookingDate - The date of the booking
 * @param {String} toTime - The end time in HH:MM format
 * @returns {Boolean} - True if the booking time has passed
 */
const isBookingExpired = (bookingDate, toTime) => {
  try {
    // Validate inputs
    if (!bookingDate || !toTime) {
      return false;
    }
    
    const now = new Date();
    const [hours, minutes] = toTime.split(':').map(Number);
    
    // Validate parsed time values
    if (isNaN(hours) || isNaN(minutes)) {
      return false;
    }
    
    // Create a date object for the booking end time
    const bookingEndTime = new Date(bookingDate);
    bookingEndTime.setHours(hours, minutes, 0, 0);
    
    // Check if current time is past the booking end time
    return now > bookingEndTime;
  } catch (error) {
    console.error('Error checking booking expiry:', error);
    return false;
  }
};

/**
 * Update expired table reservations to completed status
 */
const updateExpiredReservations = async () => {
  try {
    // Find all confirmed reservations
    const reservations = await Reservation.find({
      status: { $in: ['confirmed', 'pending'] }
    });

    let updatedCount = 0;

    for (const reservation of reservations) {
      if (isBookingExpired(reservation.date, reservation.toTime)) {
        // Update reservation status to completed
        reservation.status = 'completed';
        await reservation.save();

        // Update table status to available
        await Table.findByIdAndUpdate(reservation.table, { status: 'available' });
        
        updatedCount++;
        console.log(`Reservation ${reservation.reservationId} marked as completed`);
      }
    }

    if (updatedCount > 0) {
      console.log(`Updated ${updatedCount} expired reservations to completed status`);
    }
  } catch (error) {
    console.error('Error updating expired reservations:', error);
  }
};

/**
 * Update expired hall bookings to completed status
 */
const updateExpiredHallBookings = async () => {
  try {
    // Find all confirmed hall bookings
    const hallBookings = await HallBooking.find({
      status: { $in: ['confirmed', 'pending'] }
    });

    let updatedCount = 0;

    for (const booking of hallBookings) {
      if (isBookingExpired(booking.eventDate, booking.toTime)) {
        // Update hall booking status to completed
        booking.status = 'completed';
        await booking.save();

        // Update hall status to available
        await Hall.findByIdAndUpdate(booking.hall, { status: 'available' });
        
        updatedCount++;
        console.log(`Hall booking ${booking.bookingId} marked as completed`);
      }
    }

    if (updatedCount > 0) {
      console.log(`Updated ${updatedCount} expired hall bookings to completed status`);
    }
  } catch (error) {
    console.error('Error updating expired hall bookings:', error);
  }
};

/**
 * Initialize the status scheduler
 * Runs every 5 minutes to check for expired bookings
 */
export const initializeStatusScheduler = () => {
  console.log('Status scheduler initialized - checking every 5 minutes');
  
  // Run immediately on startup
  updateExpiredReservations();
  updateExpiredHallBookings();
  
  // Schedule to run every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    console.log('Running scheduled status update check...');
    await updateExpiredReservations();
    await updateExpiredHallBookings();
  });
};
