import HallBooking from '../models/HallBooking.js';
import Hall from '../models/Hall.js';
import Restaurant from '../models/Restaurant.js';

const generateBookingId = () => {
  return 'HB' + Date.now() + Math.floor(Math.random() * 1000);
};

export const createHallBooking = async (req, res) => {
  try {
    const { restaurant, hall, eventDate, fromTime, toTime, guests, eventType, specialRequests } = req.body;

    // time validation
    const [fh, fm] = String(fromTime || '').split(':').map(Number);
    const [th, tm] = String(toTime || '').split(':').map(Number);
    const fromMinutes = fh * 60 + fm;
    const toMinutes = th * 60 + tm;
    if (!Number.isFinite(fromMinutes) || !Number.isFinite(toMinutes) || toMinutes <= fromMinutes) {
      return res.status(400).json({ message: 'Invalid time range' });
    }

    const bookingId = generateBookingId();

    // conflict check against PAID bookings on same hall and date
    const sameDayPaid = await HallBooking.find({
      hall,
      eventDate: new Date(eventDate),
      isPaid: true,
    });
    const overlaps = sameDayPaid.some(b => {
      const [bfh, bfm] = String(b.fromTime || '0:0').split(':').map(Number);
      const [bth, btm] = String(b.toTime || '0:0').split(':').map(Number);
      const bFrom = bfh * 60 + bfm;
      const bTo = bth * 60 + btm;
      return Math.max(bFrom, fromMinutes) < Math.min(bTo, toMinutes);
    });
    if (overlaps) {
      return res.status(409).json({ message: 'The hall is already booked for the selected time slot' });
    }

    // compute duration-based amount using hall.pricePerDay
    const hallDoc = await Hall.findById(hall);
    const hourlyRate = Number(hallDoc?.pricePerDay || 0) / 24;
    const hours = Math.max(1, Math.ceil((toMinutes - fromMinutes) / 60));
    const totalAmount = hours * hourlyRate;

    const booking = await HallBooking.create({
      user: req.user._id,
      restaurant,
      hall,
      bookingId,
      eventDate,
      fromTime,
      toTime,
      guests,
      eventType,
      specialRequests,
      totalAmount,
    });

    const populatedBooking = await HallBooking.findById(booking._id)
      .populate('restaurant')
      .populate('hall')
      .populate('user', 'name email phone');

    res.status(201).json(populatedBooking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUserHallBookings = async (req, res) => {
  try {
    const bookings = await HallBooking.find({ user: req.user._id })
      .populate('restaurant')
      .populate('hall')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllHallBookings = async (req, res) => {
  try {
    let query = {};
    if (req.user && req.user.role === 'manager') {
      const managedRestaurants = await Restaurant.find({ manager: req.user._id }).select('_id');
      const restaurantIds = managedRestaurants.map(r => r._id);
      query = { restaurant: { $in: restaurantIds } };
    }

    const bookings = await HallBooking.find(query)
      .populate('restaurant')
      .populate('hall')
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateHallBookingStatus = async (req, res) => {
  try {
    const booking = await HallBooking.findById(req.params.id);

    if (booking) {
      booking.status = req.body.status;

      if (req.body.status === 'cancelled' || req.body.status === 'completed') {
        await Hall.findByIdAndUpdate(booking.hall, { status: 'available' });
      }

      const updatedBooking = await booking.save();
      res.json(updatedBooking);
    } else {
      res.status(404).json({ message: 'Hall booking not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getHallBookingById = async (req, res) => {
  try {
    const booking = await HallBooking.findById(req.params.id)
      .populate('restaurant')
      .populate('hall')
      .populate('user', 'name email phone');

    if (booking) {
      res.json(booking);
    } else {
      res.status(404).json({ message: 'Hall booking not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
