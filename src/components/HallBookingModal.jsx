import { useState } from 'react';
import { X } from 'lucide-react';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import PaymentModal from './PaymentModal';

const HallBookingModal = ({ restaurant, hall, onClose }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    eventDate: '',
    fromTime: '',
    toTime: '',
    guests: '',
    eventType: '',
    specialRequests: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPay, setShowPay] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data } = await axios.post('/hall-bookings', {
        restaurant: restaurant._id,
        hall: hall._id,
        ...formData,
      });
      setCreatedBooking(data);
      setShowPay(true);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to book hall';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="h-6 w-6" />
        </button>

        <h2 className="text-2xl font-bold text-gray-900 mb-4">Book Hall</h2>

        <div className="mb-4 p-3 bg-gray-50 rounded">
          <p className="text-sm text-gray-700 font-medium">{hall.name}</p>
          <p className="text-sm text-gray-600">{restaurant.name}</p>
          <p className="text-sm text-gray-600">Capacity: {hall.capacity} guests</p>
          <p className="text-sm text-orange-600 font-medium">₹{hall.pricePerDay}/day</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Date</label>
            <input
              type="date"
              name="eventDate"
              value={formData.eventDate}
              onChange={handleChange}
              min={new Date().toISOString().split('T')[0]}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From time</label>
              <input
                type="time"
                name="fromTime"
                value={formData.fromTime}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To time</label>
              <input
                type="time"
                name="toTime"
                value={formData.toTime}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Number of Guests</label>
            <input
              type="number"
              name="guests"
              value={formData.guests}
              onChange={handleChange}
              min="1"
              max={hall.capacity}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Type</label>
            <select
              name="eventType"
              value={formData.eventType}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500"
            >
              <option value="">Select event type</option>
              <option value="birthday">Birthday Party</option>
              <option value="wedding">Wedding</option>
              <option value="corporate">Corporate Event</option>
              <option value="anniversary">Anniversary</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Special Requests (Optional)</label>
            <textarea
              name="specialRequests"
              value={formData.specialRequests}
              onChange={handleChange}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 disabled:opacity-50"
            >
              {loading ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
      {showPay && createdBooking && (
        <PaymentModal
          isOpen={showPay}
          onClose={() => setShowPay(false)}
          amount={(function(){
            const [fh,fm] = String(formData.fromTime||'0:0').split(":").map(Number);
            const [th,tm] = String(formData.toTime||'0:0').split(":").map(Number);
            const minutes = Math.max(0, (th*60+tm) - (fh*60+fm));
            const hours = Math.ceil(minutes/60);
            const hourly = Number(hall.pricePerDay||0) / 24;
            return hours * hourly;
          })()}
          type="hallBooking"
          referenceId={createdBooking.bookingId}
          restaurant={restaurant}
          items={[{ name: `${hall.name} x ${formData.fromTime}-${formData.toTime}`, price: Number(hall.pricePerDay||0)/24, quantity: Math.max(1, Math.ceil(((()=>{const [fh,fm]=String(formData.fromTime||'0:0').split(":").map(Number); const [th,tm]=String(formData.toTime||'0:0').split(":").map(Number); return Math.max(0,(th*60+tm)-(fh*60+fm));})())/60)) }]}
          onSuccess={() => {
            toast.success(`Hall booked successfully! Your Booking ID is: ${createdBooking.bookingId}`);
            navigate('/');
          }}
        />
      )}
    </div>
  );
};

export default HallBookingModal;
