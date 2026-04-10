import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import { X, Plus, Edit, Trash2 } from 'lucide-react';

const ManageHallsModal = ({ isOpen, onClose }) => {
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState('');
  const [halls, setHalls] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingHall, setEditingHall] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    capacity: '',
    pricePerDay: '',
    type: 'party',
    amenities: '',
    image: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchRestaurants();
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedRestaurant) {
      fetchHalls();
    }
  }, [selectedRestaurant]);

  const fetchRestaurants = async () => {
    try {
      const response = await axios.get('/restaurants');
      setRestaurants(response.data);
    } catch (error) {
      console.error('Error fetching restaurants:', error);
    }
  };

  const fetchHalls = async () => {
    try {
      const response = await axios.get(`/halls/restaurant/${selectedRestaurant}`);
      setHalls(response.data);
    } catch (error) {
      console.error('Error fetching halls:', error);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const submitData = {
        ...formData,
        restaurant: selectedRestaurant,
        amenities: formData.amenities.split(',').map(a => a.trim()).filter(a => a),
      };

      if (editingHall) {
        await axios.put(`/halls/${editingHall._id}`, submitData);
        toast.success('Hall updated successfully!');
      } else {
        await axios.post('/halls', submitData);
        toast.success('Hall added successfully!');
      }

      fetchHalls();
      resetForm();
    } catch (error) {
      console.error('Error saving hall:', error);
      setError(error.response?.data?.message || 'Failed to save hall');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (hallId) => {
    if (window.confirm('Are you sure you want to delete this hall?')) {
      try {
        await axios.delete(`/halls/${hallId}`);
        toast.success('Hall deleted successfully!');
        fetchHalls();
      } catch (error) {
        console.error('Error deleting hall:', error);
        toast.error('Failed to delete hall');
      }
    }
  };

  const handleEdit = (hall) => {
    setEditingHall(hall);
    setFormData({
      name: hall.name,
      description: hall.description,
      capacity: hall.capacity,
      pricePerDay: hall.pricePerDay,
      type: hall.type,
      amenities: hall.amenities.join(', '),
      image: hall.image,
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      capacity: '',
      pricePerDay: '',
      type: 'party',
      amenities: '',
      image: '',
    });
    setEditingHall(null);
    setShowAddForm(false);
    setError('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-900">Manage Party Halls</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Restaurant
          </label>
          <select
            value={selectedRestaurant}
            onChange={(e) => setSelectedRestaurant(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="">Choose a restaurant</option>
            {restaurants.map((restaurant) => (
              <option key={restaurant._id} value={restaurant._id}>
                {restaurant.name}
              </option>
            ))}
          </select>
        </div>

        {selectedRestaurant && (
          <>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Party Halls</h3>
              <button
                onClick={() => setShowAddForm(true)}
                className="bg-orange-600 text-white px-4 py-2 rounded-md hover:bg-orange-700 flex items-center"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Hall
              </button>
            </div>

            {showAddForm && (
              <div className="bg-gray-50 p-4 rounded-lg mb-4">
                <h4 className="text-lg font-medium text-gray-900 mb-3">
                  {editingHall ? 'Edit Hall' : 'Add New Hall'}
                </h4>

                {error && (
                  <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Hall Name *
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Hall Type
                      </label>
                      <select
                        name="type"
                        value={formData.type}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="party">Party</option>
                        <option value="banquet">Banquet</option>
                        <option value="conference">Conference</option>
                        <option value="wedding">Wedding</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description *
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      required
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Capacity *
                      </label>
                      <input
                        type="number"
                        name="capacity"
                        value={formData.capacity}
                        onChange={handleChange}
                        required
                        min="1"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Price Per Day (₹) *
                      </label>
                      <input
                        type="number"
                        name="pricePerDay"
                        value={formData.pricePerDay}
                        onChange={handleChange}
                        required
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Amenities (comma-separated)
                    </label>
                    <input
                      type="text"
                      name="amenities"
                      value={formData.amenities}
                      onChange={handleChange}
                      placeholder="e.g., Air Conditioning, Sound System, Projector"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Separate multiple amenities with commas
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Hall Image URL *
                    </label>
                    <input
                      type="url"
                      name="image"
                      value={formData.image}
                      onChange={handleChange}
                      required={!editingHall}
                      placeholder="https://example.com/hall-image.jpg"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Enter the URL of the hall image
                    </p>
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 disabled:opacity-50"
                    >
                      {loading ? 'Saving...' : editingHall ? 'Update Hall' : 'Add Hall'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {halls.map((hall) => (
                <div key={hall._id} className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-gray-900">{hall.name}</h4>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(hall)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(hall._id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1 text-sm text-gray-600">
                    <p>Capacity: {hall.capacity} guests</p>
                    <p>Type: {hall.type}</p>
                    <p>Price: ₹{hall.pricePerDay}/day</p>
                    <p>Status: <span className={`font-medium ${
                      hall.status === 'available' ? 'text-green-600' : 'text-red-600'
                    }`}>{hall.status}</span></p>
                    {hall.amenities && hall.amenities.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs font-medium text-gray-700">Amenities:</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {hall.amenities.map((amenity, index) => (
                            <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                              {amenity}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {halls.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No halls found for this restaurant.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ManageHallsModal;
