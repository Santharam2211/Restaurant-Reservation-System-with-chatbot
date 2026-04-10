import { useState } from 'react';
import { X } from 'lucide-react';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import PaymentModal from './PaymentModal';

const ReservationModal = ({ restaurant, table, onClose }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    date: '',
    fromTime: '',
    toTime: '',
    guests: table.capacity,
    specialRequests: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPay, setShowPay] = useState(false);
  const [createdReservation, setCreatedReservation] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data } = await axios.post('/reservations', {
        restaurant: restaurant._id,
        table: table._id,
        ...formData,
      });
      setCreatedReservation(data);
      setShowPay(true);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to create reservation';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="h-6 w-6" />
        </button>

        <h2 className="text-2xl font-bold text-gray-900 mb-4">Reserve Table</h2>

        <div className="mb-4 p-3 bg-gray-50 rounded">
          <p className="text-sm text-gray-700">Table {table.tableNumber} at {restaurant.name}</p>
          <p className="text-sm text-gray-600">Capacity: {table.capacity} guests</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input
              type="date"
              name="date"
              value={formData.date}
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
              max={table.capacity}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500"
            />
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
              {loading ? 'Reserving...' : 'Confirm Reservation'}
            </button>
          </div>
        </form>
      </div>
      {showPay && createdReservation && (
        <PaymentModal
          isOpen={showPay}
          onClose={() => setShowPay(false)}
          amount={(function(){
            const [fh,fm] = String(formData.fromTime||'0:0').split(":").map(Number);
            const [th,tm] = String(formData.toTime||'0:0').split(":").map(Number);
            const minutes = Math.max(0, (th*60+tm) - (fh*60+fm));
            const hours = Math.ceil(minutes/60);
            const rate = Number(table.pricePerHour||0);
            return hours * rate;
          })()}
          type="reservation"
          referenceId={createdReservation.reservationId}
          restaurant={restaurant}
          items={[{ name: `Table ${table.tableNumber} x ${formData.fromTime}-${formData.toTime}`, price: table.pricePerHour, quantity: Math.max(1, Math.ceil(((()=>{const [fh,fm]=String(formData.fromTime||'0:0').split(":").map(Number); const [th,tm]=String(formData.toTime||'0:0').split(":").map(Number); return Math.max(0,(th*60+tm)-(fh*60+fm));})())/60)) } ]}
          onSuccess={() => {
            toast.success(`Reservation confirmed! Your Reservation ID is: ${createdReservation.reservationId}`);
            navigate('/');
          }}
        />
      )}
    </div>
  );
};

export default ReservationModal;
