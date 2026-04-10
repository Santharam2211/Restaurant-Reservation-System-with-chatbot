import { useState, useEffect, useContext } from 'react';
import { useParams } from 'react-router-dom';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { MapPin, Phone, Clock, Plus } from 'lucide-react';
import ReservationModal from '../components/ReservationModal';
import HallBookingModal from '../components/HallBookingModal';

const RestaurantDetail = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const { addToCart } = useContext(CartContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('menu');
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [showHallModal, setShowHallModal] = useState(false);
  const [selectedTable, setSelectedTable] = useState(null);
  const [selectedHall, setSelectedHall] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    fetchRestaurantDetails();
  }, [id]);

  const fetchRestaurantDetails = async () => {
    try {
      const { data } = await axios.get(`/restaurants/${id}/details`);
      setData(data);
      setReviews(data.reviews || []);
    } catch (error) {
      console.error('Error fetching restaurant details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (item) => {
    if (!user) {
      toast.error('Please login to add items to cart');
      return;
    }
    if (!data || !data.restaurant) {
      toast.error('Restaurant data not loaded. Please try again.');
      return;
    }
    // Ensure item has an _id
    if (!item._id) {
      toast.error('Item data is incomplete. Please refresh the page.');
      return;
    }
    addToCart(item, data.restaurant);
  };

  const handleReserveTable = (table) => {
    if (!user) {
      toast.error('Please login to reserve a table');
      return;
    }
    setSelectedTable(table);
    setShowReservationModal(true);
  };

  const handleBookHall = (hall) => {
    if (!user) {
      toast.error('Please login to book a hall');
      return;
    }
    setSelectedHall(hall);
    setShowHallModal(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('Please login to leave a review');
    if (!newReview.comment) return toast.error('Please add a comment');
    
    setIsSubmittingReview(true);
    try {
      const { data: review } = await axios.post('/restaurants/reviews', {
        ...newReview,
        restaurantId: id
      });
      setReviews([ { ...review, user: { name: user.name } }, ...reviews]);
      setNewReview({ rating: 5, comment: '' });
      toast.success('Feedback submitted successfully!');
    } catch (error) {
      toast.error('Failed to submit feedback');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  if (!data) return null;

  const imageUrl = data.restaurant.image.startsWith('http')
    ? data.restaurant.image
    : `http://localhost:5000${data.restaurant.image}`;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="relative h-96">
        <img
          src={imageUrl}
          alt={data.restaurant.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-end">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 w-full">
            <h1 className="text-4xl font-bold text-white mb-2">{data.restaurant.name}</h1>
            <div className="flex flex-wrap gap-4 text-white text-sm">
              <div className="flex items-center">
                <MapPin className="h-4 w-4 mr-1" />
                {data.restaurant.address}
              </div>
              <div className="flex items-center">
                <Phone className="h-4 w-4 mr-1" />
                {data.restaurant.phone}
              </div>
              <div className="flex items-center">
                <Clock className="h-4 w-4 mr-1" />
                {data.restaurant.openingHours}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {['menu', 'tables', 'halls', 'reviews'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab
                      ? 'border-orange-600 text-orange-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'menu' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.menu.map((item) => (
                  <div key={item._id} className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                    <img
                      src={item.image.startsWith('http') ? item.image : `http://localhost:5000${item.image}`}
                      alt={item.name}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-gray-900">{item.name}</h3>
                        <span className={`px-2 py-1 text-xs rounded ${item.isVeg ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {item.isVeg ? 'Veg' : 'Non-Veg'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{item.description}</p>
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-orange-600">₹{item.price}</span>
                        <button
                          onClick={() => handleAddToCart(item)}
                          className="bg-orange-600 text-white px-4 py-2 rounded-md hover:bg-orange-700 flex items-center space-x-1"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'tables' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.tables.map((table) => (
                  <div key={table._id} className="border rounded-lg overflow-hidden">
                    <img
                      src={table.image.startsWith('http') ? table.image : `http://localhost:5000${table.image}`}
                      alt={`Table ${table.tableNumber}`}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-2">Table {table.tableNumber}</h3>
                      <p className="text-sm text-gray-600 mb-2">Capacity: {table.capacity} guests</p>
                      <p className="text-sm text-gray-600 mb-3">Type: {table.type}</p>
                      <button
                        onClick={() => handleReserveTable(table)}
                        disabled={table.status !== 'available'}
                        className={`w-full py-2 rounded-md ${
                          table.status === 'available'
                            ? 'bg-orange-600 text-white hover:bg-orange-700'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        {table.status === 'available' ? 'Reserve Table' : 'Not Available'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'halls' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {data.halls.map((hall) => (
                  <div key={hall._id} className="border rounded-lg overflow-hidden">
                    <img
                      src={hall.image.startsWith('http') ? hall.image : `http://localhost:5000${hall.image}`}
                      alt={hall.name}
                      className="w-full h-64 object-cover"
                    />
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-900 text-lg mb-2">{hall.name}</h3>
                      <p className="text-sm text-gray-600 mb-3">{hall.description}</p>
                      <div className="mb-3">
                        <p className="text-sm text-gray-700">Capacity: {hall.capacity} guests</p>
                        <p className="text-sm text-gray-700">Type: {hall.type}</p>
                      </div>
                      {hall.amenities && hall.amenities.length > 0 && (
                        <div className="mb-3">
                          <p className="text-sm font-medium text-gray-700 mb-1">Amenities:</p>
                          <div className="flex flex-wrap gap-1">
                            {hall.amenities.map((amenity, index) => (
                              <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                                {amenity}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-orange-600">₹{hall.pricePerDay}/day</span>
                        <button
                          onClick={() => handleBookHall(hall)}
                          disabled={hall.status !== 'available'}
                          className={`px-4 py-2 rounded-md ${
                            hall.status === 'available'
                              ? 'bg-orange-600 text-white hover:bg-orange-700'
                              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          }`}
                        >
                          {hall.status === 'available' ? 'Book Hall' : 'Not Available'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="max-w-3xl">
                {user && (
                  <div className="mb-8 p-6 bg-gray-50 rounded-lg border">
                    <h3 className="text-lg font-bold mb-4">Leave Feedback</h3>
                    <form onSubmit={handleReviewSubmit} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Rating</label>
                        <select 
                          value={newReview.rating} 
                          onChange={(e) => setNewReview({...newReview, rating: Number(e.target.value)})}
                          className="w-full px-3 py-2 border rounded-md"
                        >
                          {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} Stars</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Comment</label>
                        <textarea 
                          value={newReview.comment} 
                          onChange={(e) => setNewReview({...newReview, comment: e.target.value})}
                          placeholder="Tell us about your experience..."
                          className="w-full px-3 py-2 border rounded-md"
                          rows="3"
                        ></textarea>
                      </div>
                      <button 
                        type="submit" 
                        disabled={isSubmittingReview}
                        className="bg-orange-600 text-white px-6 py-2 rounded-md hover:bg-orange-700 disabled:opacity-50"
                      >
                        {isSubmittingReview ? 'Submitting...' : 'Submit Feedback'}
                      </button>
                    </form>
                  </div>
                )}

                <div className="space-y-6">
                  {reviews.length > 0 ? reviews.map((review) => (
                    <div key={review._id} className="border-b pb-6 last:border-0">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-bold text-gray-900">{review.user?.name || 'Anonymous'}</p>
                          <div className="flex items-center mt-1">
                            {[...Array(5)].map((_, i) => (
                              <svg 
                                key={i} 
                                className={`h-4 w-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                                viewBox="0 0 20 20"
                              >
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-xs text-gray-500">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </span>
                          {review.sentiment && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${
                              review.sentiment === 'positive' ? 'bg-green-100 text-green-700' :
                              review.sentiment === 'negative' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                            }`}>
                              {review.sentiment}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-gray-700">{review.comment}</p>
                    </div>
                  )) : (
                    <p className="text-gray-500 italic">No reviews yet. Be the first to leave one!</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showReservationModal && (
        <ReservationModal
          restaurant={data.restaurant}
          table={selectedTable}
          onClose={() => setShowReservationModal(false)}
        />
      )}

      {showHallModal && (
        <HallBookingModal
          restaurant={data.restaurant}
          hall={selectedHall}
          onClose={() => setShowHallModal(false)}
        />
      )}
    </div>
  );
};

export default RestaurantDetail;
