import { useState, useEffect, useRef } from 'react';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import { X, MapPin, Navigation, Search, Loader2 } from 'lucide-react';

// Reverse geocode: lat/lng → address strings (uses Nominatim, no API key needed)
const reverseGeocode = async (lat, lng) => {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();
    const addr = data.address || {};
    const city =
      addr.city || addr.town || addr.village || addr.county || addr.state_district || addr.state || '';
    const street = [addr.road, addr.house_number, addr.suburb].filter(Boolean).join(', ');
    const full = data.display_name || '';
    return { city, street, full };
  } catch {
    return { city: '', street: '', full: '' };
  }
};

// Forward geocode: city name → lat/lng
const forwardGeocode = async (query) => {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();
    if (data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon), label: data[0].display_name };
    }
    return null;
  } catch {
    return null;
  }
};

const AddRestaurantModal = ({ isOpen, onClose, onRestaurantAdded, restaurant: restaurantToEdit }) => {
  const defaultFormData = {
    name: '',
    description: '',
    address: '',
    location: '',
    phone: '',
    cuisine: '',
    openingHours: '9:00 AM - 11:00 PM',
    image: '',
    manager: '',
  };

  const [formData, setFormData] = useState(defaultFormData);
  const [markerPos, setMarkerPos] = useState({ lat: 13.0827, lng: 80.2707 });
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [geocoding, setGeocoding] = useState(false);

  // Refs for vanilla Leaflet map
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  const isEditMode = !!restaurantToEdit;

  // Helper: move map pin to new position + reverse geocode to fill address fields
  const movePinAndGeocode = async (lat, lng, skipReverseGeocode = false) => {
    setMarkerPos({ lat, lng });

    // Move marker on map
    if (markerRef.current && mapInstanceRef.current) {
      markerRef.current.setLatLng([lat, lng]);
      mapInstanceRef.current.setView([lat, lng], 14);
    }

    if (skipReverseGeocode) return;

    // Reverse geocode to get address strings
    setGeocoding(true);
    const { city, street } = await reverseGeocode(lat, lng);
    setGeocoding(false);

    setFormData((prev) => ({
      ...prev,
      location: city || prev.location,
      address: street || prev.address,
    }));
  };

  // ── Initialise / cleanup vanilla Leaflet when modal opens ──
  useEffect(() => {
    if (!isOpen) {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
      return;
    }

    const timer = setTimeout(() => {
      if (!mapContainerRef.current || mapInstanceRef.current) return;

      import('leaflet').then((L) => {
        const Leaflet = L.default || L;

        delete Leaflet.Icon.Default.prototype._getIconUrl;
        Leaflet.Icon.Default.mergeOptions({
          iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
          iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
          shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        });

        const initialLat = restaurantToEdit?.lat || 13.0827;
        const initialLng = restaurantToEdit?.lng || 80.2707;

        const map = Leaflet.map(mapContainerRef.current).setView([initialLat, initialLng], 13);

        Leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
        }).addTo(map);

        const marker = Leaflet.marker([initialLat, initialLng], { draggable: true }).addTo(map);
        markerRef.current = marker;

        // Click on map → move marker + reverse geocode
        map.on('click', async (e) => {
          marker.setLatLng(e.latlng);
          await movePinAndGeocode(e.latlng.lat, e.latlng.lng);
        });

        // Drag marker → reverse geocode on drag end
        marker.on('dragend', async () => {
          const pos = marker.getLatLng();
          await movePinAndGeocode(pos.lat, pos.lng);
        });

        mapInstanceRef.current = map;
      }).catch((err) => console.error('Leaflet load error:', err));
    }, 150);

    return () => clearTimeout(timer);
  }, [isOpen]);

  // ── Populate form when editing ──
  useEffect(() => {
    if (!isOpen) return;
    if (restaurantToEdit) {
      setFormData({
        name: restaurantToEdit.name || '',
        description: restaurantToEdit.description || '',
        address: restaurantToEdit.address || '',
        location: restaurantToEdit.location || '',
        phone: restaurantToEdit.phone || '',
        cuisine: restaurantToEdit.cuisine || '',
        openingHours: restaurantToEdit.openingHours || '9:00 AM - 11:00 PM',
        image: restaurantToEdit.image || '',
        manager: restaurantToEdit.manager?._id || restaurantToEdit.manager || '',
      });
      const lat = restaurantToEdit.lat || 13.0827;
      const lng = restaurantToEdit.lng || 80.2707;
      setMarkerPos({ lat, lng });
      setCitySearch(restaurantToEdit.location || '');
    } else {
      setFormData(defaultFormData);
      setMarkerPos({ lat: 13.0827, lng: 80.2707 });
      setCitySearch('');
    }
    setError('');

    axios.get('/auth/managers')
      .then(({ data }) => setManagers(data))
      .catch((err) => console.error('Failed to fetch managers', err));
  }, [restaurantToEdit, isOpen]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  // "Use My Location" button
  const handleUseMyLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocation not supported'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await movePinAndGeocode(pos.coords.latitude, pos.coords.longitude);
        setLocating(false);
        toast.success('Location captured!');
      },
      () => { toast.error('Could not access location'); setLocating(false); }
    );
  };

  // City/place name search → forward geocode → move pin + fill fields
  const handleCitySearch = async (e) => {
    e.preventDefault();
    if (!citySearch.trim()) return;
    setGeocoding(true);
    const result = await forwardGeocode(citySearch.trim());
    setGeocoding(false);
    if (!result) {
      toast.error('Location not found. Try a different name.');
      return;
    }
    await movePinAndGeocode(result.lat, result.lng);
    // Also update the location field from the search query
    setFormData((prev) => ({ ...prev, location: citySearch.trim() }));
    toast.success(`Moved to "${citySearch}"`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const payload = { ...formData, lat: markerPos.lat, lng: markerPos.lng };
    try {
      let response;
      if (isEditMode) {
        response = await axios.put(`/restaurants/${restaurantToEdit._id}`, payload);
        toast.success(`"${formData.name}" updated!`);
      } else {
        response = await axios.post('/restaurants', payload);
        toast.success(`"${formData.name}" added!`);
      }
      onRestaurantAdded(response.data);
      onClose();
    } catch (err) {
      console.error('Restaurant save error:', err);
      setError(err.response?.data?.message || `Failed to ${isEditMode ? 'update' : 'add'} restaurant.`);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] overflow-y-auto">

        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-2xl sticky top-0 z-[1000]">
          <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-orange-600" />
            {isEditMode ? 'Update Restaurant' : 'Add New Restaurant'}
          </h2>
          <button type="button" onClick={onClose}
            className="p-2 rounded-full hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm font-semibold">
            ⚠️ {error}
          </div>
        )}

        <div className="p-6">
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* ── Left: Text Details ── */}
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b pb-2">Restaurant Info</p>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Restaurant Name *</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 text-sm" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Cuisine Type</label>
                    <input type="text" name="cuisine" value={formData.cuisine} onChange={handleChange}
                      placeholder="e.g., Indian, Italian, Chinese"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 text-sm" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Description *</label>
                    <textarea name="description" value={formData.description} onChange={handleChange} required rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 text-sm" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">Phone *</label>
                      <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">Opening Hours</label>
                      <input type="text" name="openingHours" value={formData.openingHours} onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 text-sm" />
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b pb-2">Manager & Image</p>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Assign Manager</label>
                    <select name="manager" value={formData.manager} onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 text-sm">
                      <option value="">— Select a manager (optional) —</option>
                      {managers.map(m => (
                        <option key={m._id} value={m._id}>{m.name} ({m.email})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Image URL *</label>
                    <input type="url" name="image" value={formData.image} onChange={handleChange} required
                      placeholder="https://example.com/image.jpg"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 text-sm" />
                    {formData.image && (
                      <img src={formData.image} alt="Preview"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        className="mt-2 h-16 w-full object-cover rounded-lg border border-gray-200" />
                    )}
                  </div>
                </div>
              </div>

              {/* ── Right: Map ── */}
              <div className="space-y-4">
                <div className="bg-orange-50 rounded-xl p-4 border-2 border-orange-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-orange-200 pb-2">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-orange-700">Pin Location on Map</p>
                      <p className="text-[10px] text-orange-400 mt-0.5 italic">
                        Search a city, click the map, or drag the pin
                      </p>
                    </div>
                    <button type="button" onClick={handleUseMyLocation} disabled={locating || geocoding}
                      className="flex items-center gap-1 text-[10px] bg-orange-600 text-white px-3 py-1.5 rounded-full font-bold hover:bg-orange-700 disabled:opacity-50 transition-colors whitespace-nowrap">
                      {locating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
                      {locating ? 'Getting…' : 'My Location'}
                    </button>
                  </div>

                  {/* City / Place Search */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Search city or place name…"
                        value={citySearch}
                        onChange={(e) => setCitySearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleCitySearch(e)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg text-gray-900 text-xs focus:outline-none focus:ring-2 focus:ring-orange-400"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCitySearch}
                      disabled={geocoding || !citySearch.trim()}
                      className="px-3 py-2 bg-orange-600 text-white rounded-lg text-xs font-bold hover:bg-orange-700 disabled:opacity-50 transition-colors flex items-center gap-1"
                    >
                      {geocoding ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Go'}
                    </button>
                  </div>

                  {/* Leaflet map container */}
                  <div
                    ref={mapContainerRef}
                    className="rounded-lg border-2 border-orange-200 overflow-hidden"
                    style={{ height: '230px', zIndex: 0, position: 'relative' }}
                  />

                  {/* Geocoding status */}
                  {geocoding && (
                    <p className="text-[10px] text-orange-500 italic flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" /> Looking up address…
                    </p>
                  )}
                </div>

                {/* Auto-filled address fields (editable) */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b pb-2">
                    Address  
                    <span className="ml-2 font-normal normal-case text-orange-500 italic">
                      (auto-filled from map — you can edit)
                    </span>
                  </p>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">City / Region *</label>
                    <input type="text" name="location" value={formData.location} onChange={handleChange} required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 text-sm" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Street Address *</label>
                    <input type="text" name="address" value={formData.address} onChange={handleChange} required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 text-sm" />
                  </div>

                  {/* Coordinate readout */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="bg-white rounded-lg p-2 border text-center">
                      <p className="text-[9px] font-black uppercase text-gray-400">Latitude</p>
                      <p className="text-xs font-mono font-bold text-gray-700">{markerPos.lat.toFixed(5)}</p>
                    </div>
                    <div className="bg-white rounded-lg p-2 border text-center">
                      <p className="text-[9px] font-black uppercase text-gray-400">Longitude</p>
                      <p className="text-xs font-mono font-bold text-gray-700">{markerPos.lng.toFixed(5)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
              <button type="button" onClick={onClose}
                className="px-6 py-2.5 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 font-semibold transition-colors text-sm">
                Cancel
              </button>
              <button type="submit" disabled={loading}
                className="px-8 py-2.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-60 font-bold transition-all shadow-md text-sm">
                {loading ? 'Saving…' : (isEditMode ? 'Update Restaurant' : 'Add Restaurant')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddRestaurantModal;
