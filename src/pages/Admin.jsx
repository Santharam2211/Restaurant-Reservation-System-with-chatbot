import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import { Store, Users, ShoppingBag, Calendar, MessageSquare, Search } from 'lucide-react';
import AddRestaurantModal from '../components/AddRestaurantModal';
import ManageTablesModal from '../components/ManageTablesModal';
import ManageMenuModal from '../components/ManageMenuModal';
import ManageHallsModal from '../components/ManageHallsModal';
import ManageManagersModal from '../components/ManageManagersModal';
import FeedbackAnalysis from '../components/FeedbackAnalysis';

const Admin = () => {
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === 'admin';
  const [stats, setStats] = useState({
    restaurants: 0,
    reservations: 0,
    orders: 0,
    hallBookings: 0,
  });
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddRestaurant, setShowAddRestaurant] = useState(false);
  const [showManageTables, setShowManageTables] = useState(false);
  const [showManageMenu, setShowManageMenu] = useState(false);
  const [showManageHalls, setShowManageHalls] = useState(false);
  const [showManageManagers, setShowManageManagers] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [restaurantToEdit, setRestaurantToEdit] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [restaurantToDelete, setRestaurantToDelete] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [restaurantsRes, reservationsRes, ordersRes, hallsRes] = await Promise.all([
        axios.get('/restaurants'),
        axios.get('/reservations/all'),
        axios.get('/orders/all'),
        axios.get('/hall-bookings/all'),
      ]);

      const reviewsPromises = restaurantsRes.data.map(r => axios.get(`/restaurants/${r._id}/reviews`));
      const reviewsResults = await Promise.all(reviewsPromises);
      const allReviews = reviewsResults.flatMap(res => res.data);
      setReviews(allReviews);

      setStats({
        restaurants: restaurantsRes.data.length,
        reservations: reservationsRes.data.length,
        orders: ordersRes.data.length,
        hallBookings: hallsRes.data.length,
      });

      const validRestaurants = restaurantsRes.data.filter(restaurant => 
        restaurant && restaurant.name
      );

      setRestaurants(validRestaurants);
    } catch (error) {
      console.error('Error fetching admin data:', error);
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRestaurantAdded = (newRestaurant) => {
    if (restaurantToEdit) {
      setRestaurants(prev => prev.map(r => r._id === newRestaurant._id ? newRestaurant : r));
      setRestaurantToEdit(null);
    } else {
      setStats(prev => ({
        ...prev,
        restaurants: prev.restaurants + 1
      }));
      setRestaurants(prev => [...prev, newRestaurant]);
    }
  };

  const handleUpdateRestaurant = (restaurant) => {
    setRestaurantToEdit(restaurant);
    setShowAddRestaurant(true);
  };

  const handleCloseRestaurantModal = () => {
    setShowAddRestaurant(false);
    setRestaurantToEdit(null);
  };

  const handleDeleteClick = (restaurantId) => {
    setRestaurantToDelete(restaurantId);
    setShowDeleteConfirm(true);
  };

  const handleDeleteRestaurant = async () => {
    try {
      await axios.delete(`/restaurants/${restaurantToDelete}`);
      toast.success('Restaurant deleted successfully!');
      setRestaurants(prev => prev.filter(r => r._id !== restaurantToDelete));
      setStats(prev => ({
        ...prev,
        restaurants: prev.restaurants - 1
      }));
      setShowDeleteConfirm(false);
      setRestaurantToDelete(null);
    } catch (error) {
      console.error('Error deleting restaurant:', error);
      toast.error('Failed to delete restaurant');
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
    setRestaurantToDelete(null);
  };

  const filteredRestaurants = restaurants.filter(r => 
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.cuisine?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Restaurants</p>
                <p className="text-2xl font-bold text-gray-900">{stats.restaurants}</p>
              </div>
              <Store className="h-10 w-10 text-orange-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Reservations</p>
                <p className="text-2xl font-bold text-gray-900">{stats.reservations}</p>
              </div>
              <Calendar className="h-10 w-10 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Orders</p>
                <p className="text-2xl font-bold text-gray-900">{stats.orders}</p>
              </div>
              <ShoppingBag className="h-10 w-10 text-green-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Hall Bookings</p>
                <p className="text-2xl font-bold text-gray-900">{stats.hallBookings}</p>
              </div>
              <Users className="h-10 w-10 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="mt-6 bg-white rounded-lg shadow-sm p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 text-gray-900">
             <h2 className="text-xl font-bold">Restaurant Management</h2>
             <div className="relative w-full md:w-64">
               <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                 <Search className="h-4 w-4 text-gray-400" />
               </div>
               <input
                 type="text"
                 placeholder="Search restaurants..."
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
               />
             </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRestaurants.map((restaurant) => (
              <div key={restaurant._id} className="border border-gray-200 rounded-lg p-4 hover:border-orange-200 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-gray-900">{restaurant?.name || 'Unknown Restaurant'}</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdateRestaurant(restaurant)}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      Update
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteClick(restaurant._id)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-2">{restaurant.location}</p>
                <p className="text-xs text-gray-500">{restaurant.cuisine}</p>
              </div>
            ))}
            {filteredRestaurants.length === 0 && (
              <div className="col-span-full py-12 text-center text-gray-500 italic">
                No restaurants matching your search found.
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 bg-white rounded-lg shadow-sm p-8 border border-gray-100">
          <h2 className="text-2xl font-black text-gray-900 mb-8 flex items-center gap-3">
            <MessageSquare className="h-6 w-6 text-orange-600" />
            Improved Feedback Analysis
          </h2>
          <FeedbackAnalysis reviews={reviews} />
        </div>

        <div className="mt-8 bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {isAdmin && (
              <button 
                onClick={() => {
                  setRestaurantToEdit(null);
                  setShowAddRestaurant(true);
                }}
                className="bg-orange-600 text-white px-6 py-3 rounded-md hover:bg-orange-700 font-medium"
              >
                Add Restaurant
              </button>
            )}
            <button 
              onClick={() => setShowManageTables(true)}
              className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 font-medium"
            >
              Manage Tables
            </button>
            <button 
              onClick={() => setShowManageMenu(true)}
              className="bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700 font-medium"
            >
              Manage Menu
            </button>
            <button 
              onClick={() => setShowManageHalls(true)}
              className="bg-purple-600 text-white px-6 py-3 rounded-md hover:bg-purple-700 font-medium"
            >
              Manage Halls
            </button>
            {isAdmin && (
              <button 
                onClick={() => setShowManageManagers(true)}
                className="bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 font-medium"
              >
                Manage Managers
              </button>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-4">
            Click on any button above to manage {isAdmin ? 'restaurants, ' : ''}tables, menu items, party halls{isAdmin ? ', and managers' : ''}
          </p>
        </div>
      </div>

      <AddRestaurantModal
        isOpen={showAddRestaurant}
        onClose={handleCloseRestaurantModal}
        onRestaurantAdded={handleRestaurantAdded}
        restaurant={restaurantToEdit}
      />
      
      <ManageTablesModal
        isOpen={showManageTables}
        onClose={() => setShowManageTables(false)}
      />
      
      <ManageMenuModal
        isOpen={showManageMenu}
        onClose={() => setShowManageMenu(false)}
      />
      
      <ManageHallsModal
        isOpen={showManageHalls}
        onClose={() => setShowManageHalls(false)}
      />
      
      <ManageManagersModal
        isOpen={showManageManagers}
        onClose={() => setShowManageManagers(false)}
      />

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Delete Restaurant</h2>
            <p className="text-gray-700 mb-6">
              Are you sure you want to delete this restaurant? This will also delete all associated tables, menu items, and halls.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={handleCancelDelete}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteRestaurant}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
