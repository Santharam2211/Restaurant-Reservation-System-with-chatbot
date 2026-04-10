import Reservation from '../models/Reservation.js';
import Table from '../models/Table.js';
import Restaurant from '../models/Restaurant.js';

const generateReservationId = () => {
  return 'RES' + Date.now() + Math.floor(Math.random() * 1000);
};

export const createReservation = async (req, res) => {
  try {
    const { restaurant, table, date, fromTime, toTime, guests, specialRequests } = req.body;

    // basic time validation
    const [fh, fm] = String(fromTime || '').split(':').map(Number);
    const [th, tm] = String(toTime || '').split(':').map(Number);
    const fromMinutes = fh * 60 + fm;
    const toMinutes = th * 60 + tm;
    if (!Number.isFinite(fromMinutes) || !Number.isFinite(toMinutes) || toMinutes <= fromMinutes) {
      return res.status(400).json({ message: 'Invalid time range' });
    }

    const reservationId = generateReservationId();

    // conflict check against PAID reservations on same table and date
    const sameDayPaid = await Reservation.find({
      table,
      date: new Date(date),
      isPaid: true,
    });
    const overlaps = sameDayPaid.some(r => {
      const [rfh, rfm] = String(r.fromTime || '0:0').split(':').map(Number);
      const [rth, rtm] = String(r.toTime || '0:0').split(':').map(Number);
      const rFrom = rfh * 60 + rfm;
      const rTo = rth * 60 + rtm;
      return Math.max(rFrom, fromMinutes) < Math.min(rTo, toMinutes);
    });
    if (overlaps) {
      return res.status(409).json({ message: 'The table is already booked for the selected time slot' });
    }

    const reservation = await Reservation.create({
      user: req.user._id,
      restaurant,
      table,
      reservationId,
      date,
      fromTime,
      toTime,
      guests,
      specialRequests,
    });

    const populatedReservation = await Reservation.findById(reservation._id)
      .populate('restaurant')
      .populate('table')
      .populate('user', 'name email phone');

    res.status(201).json(populatedReservation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUserReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({ user: req.user._id })
      .populate('restaurant')
      .populate('table')
      .sort({ createdAt: -1 });

    res.json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllReservations = async (req, res) => {
  try {
    let query = {};
    if (req.user && req.user.role === 'manager') {
      const managedRestaurants = await Restaurant.find({ manager: req.user._id }).select('_id');
      const restaurantIds = managedRestaurants.map(r => r._id);
      query = { restaurant: { $in: restaurantIds } };
    }

    const reservations = await Reservation.find(query)
      .populate('restaurant')
      .populate('table')
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateReservationStatus = async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);

    if (reservation) {
      reservation.status = req.body.status;

      if (req.body.status === 'cancelled' || req.body.status === 'completed') {
        await Table.findByIdAndUpdate(reservation.table, { status: 'available' });
      }

      const updatedReservation = await reservation.save();
      res.json(updatedReservation);
    } else {
      res.status(404).json({ message: 'Reservation not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getReservationById = async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id)
      .populate('restaurant')
      .populate('table')
      .populate('user', 'name email phone');

    if (reservation) {
      res.json(reservation);
    } else {
      res.status(404).json({ message: 'Reservation not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
