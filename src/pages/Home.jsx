import { useState, useEffect } from 'react';
import axios from '../api/axios';
import RestaurantCard from '../components/RestaurantCard';
import { Search, MapPin, Navigation, SlidersHorizontal, AlertCircle, Loader2, XCircle } from 'lucide-react';

const deg2rad = (deg) => deg * (Math.PI / 180);

/**
 * Haversine distance in km between two points.
 * Returns null if either coordinate set is invalid.
 */
const haversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * A restaurant has a real pinned location if its lat/lng are stored
 * (not undefined/null) and are not both exactly 0 (the default placeholder).
 */
const hasPinnedLocation = (r) => {
  const lat = Number(r.lat);
  const lng = Number(r.lng);
  return !isNaN(lat) && !isNaN(lng) && !(lat === 0 && lng === 0);
};

const Home = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [userCoords, setUserCoords] = useState(null);   // { lat, lng }
  const [nearbyMode, setNearbyMode] = useState(false);
  const [maxRange, setMaxRange] = useState(10);          // km
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [useServerSearch, setUseServerSearch] = useState(true); // Toggle for server-side search
  const [nearbyRestaurants, setNearbyRestaurants] = useState([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);

  useEffect(() => { fetchRestaurants(); }, []);

  const fetchRestaurants = async () => {
    try {
      const { data } = await axios.get('/restaurants');
      setRestaurants(data);
    } catch (err) {
      console.error('Error fetching restaurants:', err);
    } finally {
      setLoading(false);
    }
  };

  // ─── Geolocation ────────────────────────────────────────────────────────────
  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Your browser does not support geolocation.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        console.log('[Nearby] User location detected:', coords);
        setUserCoords(coords);
        setNearbyMode(true);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setLocationError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. Please allow location access in your browser settings and try again.'
            : 'Could not determine your location. Please try again.'
        );
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const toggleNearby = () => {
    if (nearbyMode) {
      setNearbyMode(false);
      return;
    }
    if (userCoords) {
      setNearbyMode(true);
    } else {
      requestLocation();
    }
  };

  // ─── Compute distances ──────────────────────────────────────────────────────
  const enriched = restaurants.map((r) => {
    const rLat = Number(r.lat);
    const rLng = Number(r.lng);
    const pinned = hasPinnedLocation(r);
    const distance =
      userCoords && pinned
        ? haversine(userCoords.lat, userCoords.lng, rLat, rLng)
        : null;
    return { ...r, _pinned: pinned, distance };
  });

  // ─── Fetch nearby restaurants from server ───────────────────────────────────
  useEffect(() => {
    if (!useServerSearch || !nearbyMode || !userCoords) return;
    
    const fetchNearby = async () => {
      setNearbyLoading(true);
      try {
        const { data } = await axios.get('/restaurants/search/nearby', {
          params: {
            lat: userCoords.lat,
            lng: userCoords.lng,
            radius: maxRange,
            searchTerm: searchTerm
          }
        });
        setNearbyRestaurants(data.restaurants || []);
      } catch (err) {
        console.error('Error fetching nearby restaurants:', err);
        // Fall back to client-side filtering on error
        setNearbyRestaurants([]);
      } finally {
        setNearbyLoading(false);
      }
    };
    
    // Debounce the API call
    const timeoutId = setTimeout(fetchNearby, 300);
    return () => clearTimeout(timeoutId);
  }, [userCoords, maxRange, searchTerm, nearbyMode, useServerSearch]);

  // ─── Keyword search ─────────────────────────────────────────────────────────
  const afterSearch = searchTerm
    ? enriched.filter((r) => {
        const q = searchTerm.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.location?.toLowerCase().includes(q) ||
          r.cuisine?.toLowerCase().includes(q)
        );
      })
    : enriched;

  // ─── Nearby split (client-side fallback when server search is disabled) ─────
  const withinRange = nearbyMode && userCoords && !useServerSearch
    ? afterSearch
        .filter((r) => r._pinned && r.distance !== null && r.distance <= maxRange)
        .sort((a, b) => a.distance - b.distance)
    : useServerSearch ? nearbyRestaurants : [];

  const tooFar = nearbyMode && userCoords && !useServerSearch
    ? afterSearch
        .filter((r) => r._pinned && r.distance !== null && r.distance > maxRange)
        .sort((a, b) => a.distance - b.distance)
    : [];

  const noLocation = nearbyMode && userCoords && !useServerSearch
    ? afterSearch.filter((r) => !r._pinned)
    : [];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-10 w-10 text-orange-500 animate-spin mx-auto" />
          <p className="mt-4 text-gray-500 text-sm">Loading restaurants…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Hero ── */}
      <div className="bg-gradient-to-br from-orange-500 to-orange-700 text-white pt-14 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-extrabold mb-1 tracking-tight">Discover Restaurants</h1>
          <p className="text-orange-100 mb-8 text-sm">Book tables, order food, and reserve party halls</p>

          <div className="max-w-3xl space-y-3">
            {/* Search + Nearby buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by name, location, or cuisine…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 shadow-lg"
                />
              </div>

              <button
                onClick={toggleNearby}
                disabled={locating}
                className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg transition-all whitespace-nowrap ${
                  nearbyMode
                    ? 'bg-white text-orange-600 ring-2 ring-orange-100'
                    : 'bg-orange-900 text-white hover:bg-orange-800'
                }`}
              >
                {locating
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <Navigation className={`h-4 w-4 ${nearbyMode ? 'animate-pulse' : ''}`} />}
                {locating ? 'Detecting…' : nearbyMode ? '📍 Nearby ON' : 'Find Nearby'}
              </button>
            </div>

            {/* Range slider — visible whenever nearby mode is on */}
            {nearbyMode && userCoords && (
              <div className="bg-white/15 backdrop-blur-sm rounded-xl px-5 pt-4 pb-3 space-y-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-white flex-shrink-0" />
                  <span className="text-xs font-bold text-white flex-1">
                    Max distance from me
                  </span>
                  <span className="text-xs font-black bg-orange-700 text-white px-2.5 py-1 rounded-full min-w-[60px] text-center">
                    {maxRange} km
                  </span>
                  <button
                    onClick={() => { setNearbyMode(false); }}
                    className="text-orange-200 hover:text-white transition-colors"
                    title="Turn off nearby filter"
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                </div>

                <input
                  type="range"
                  min={1}
                  max={100}
                  step={1}
                  value={maxRange}
                  onChange={(e) => setMaxRange(Number(e.target.value))}
                  className="w-full cursor-pointer accent-white h-2 rounded-full"
                />

                <div className="flex items-center justify-between">
                  <div className="flex gap-1.5 flex-wrap">
                    {[2, 5, 10, 25, 50, 100].map((v) => (
                      <button
                        key={v}
                        onClick={() => setMaxRange(v)}
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full transition-colors ${
                          maxRange === v
                            ? 'bg-white text-orange-600'
                            : 'bg-white/20 text-white hover:bg-white/30'
                        }`}
                      >
                        {v} km
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-[10px] text-orange-200 cursor-pointer hover:text-white transition-colors">
                      <input
                        type="checkbox"
                        checked={useServerSearch}
                        onChange={(e) => setUseServerSearch(e.target.checked)}
                        className="accent-orange-500 w-3 h-3"
                      />
                      Server search
                    </label>
                    <span className="text-[10px] text-orange-200">100 km max</span>
                  </div>
                </div>
              </div>
            )}

            {/* User coords debug hint */}
            {userCoords && nearbyMode && (
              <p className="text-orange-100 text-[11px] flex items-center gap-1 pl-1">
                <MapPin className="h-3 w-3 flex-shrink-0" />
                Your location: {userCoords.lat.toFixed(4)}°, {userCoords.lng.toFixed(4)}°
                · Showing restaurants within {maxRange} km
              </p>
            )}

            {/* Hint when location known but nearby not active */}
            {userCoords && !nearbyMode && (
              <p className="text-orange-100 text-xs flex items-center gap-1 pl-1">
                <MapPin className="h-3 w-3" />
                Location ready — click <strong className="mx-1">Find Nearby</strong> to filter by distance
              </p>
            )}

            {/* Location error */}
            {locationError && (
              <div className="flex items-start gap-2 bg-red-500/25 border border-red-300/40 rounded-xl px-4 py-3 text-white text-xs">
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Location unavailable</p>
                  <p className="text-red-100 mt-0.5">{locationError}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Results ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">

        {nearbyMode && userCoords ? (
          <>
            {/* ── Within range ── */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Within {maxRange} km of you
                  </h2>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {withinRange.length} restaurant{withinRange.length !== 1 ? 's' : ''} · sorted closest first
                  </p>
                </div>
                <button
                  onClick={() => setMaxRange((r) => Math.min(100, r + 10))}
                  className="text-xs px-3 py-1.5 rounded-full bg-orange-100 text-orange-700 font-bold hover:bg-orange-200 transition-colors"
                >
                  + Expand 10 km
                </button>
              </div>

              {withinRange.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center shadow-sm border border-gray-100">
                  <Navigation className="h-10 w-10 text-gray-200 mx-auto mb-3" />
                  <h3 className="text-gray-600 font-bold">No restaurants within {maxRange} km</h3>
                  <p className="text-gray-400 text-sm mt-1 mb-4">
                    Try expanding the range using the slider above
                  </p>
                  <div className="flex gap-2 justify-center flex-wrap">
                    {[5, 10, 25, 50, 100].map((v) => (
                      <button
                        key={v}
                        onClick={() => setMaxRange(v)}
                        className="px-4 py-2 bg-orange-500 text-white text-sm rounded-lg font-bold hover:bg-orange-600 transition-colors"
                      >
                        Search {v} km
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {nearbyLoading ? (
                    <div className="col-span-full flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 text-orange-500 animate-spin" />
                      <span className="ml-3 text-gray-500">Finding nearby restaurants...</span>
                    </div>
                  ) : (
                    withinRange.map((r) => <RestaurantCard key={r._id} restaurant={r} />)
                  )}
                </div>
              )}
            </section>

            {/* ── Too far - collapsed ── */}
            {tooFar.length > 0 && (
              <section>
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex-1 h-px bg-gray-200" />
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest whitespace-nowrap">
                    {tooFar.length} restaurant{tooFar.length !== 1 ? 's' : ''} beyond {maxRange} km
                  </p>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-50">
                  {tooFar.map((r) => <RestaurantCard key={r._id} restaurant={r} />)}
                </div>
              </section>
            )}

            {/* ── No location data ── */}
            {noLocation.length > 0 && (
              <section>
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex-1 h-px bg-gray-200" />
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest whitespace-nowrap">
                    {noLocation.length} restaurant{noLocation.length !== 1 ? 's' : ''} — no location set
                  </p>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-40">
                  {noLocation.map((r) => <RestaurantCard key={r._id} restaurant={r} />)}
                </div>
              </section>
            )}
          </>
        ) : (
          // ── All restaurants (normal view) ──
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900">All Restaurants</h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  {afterSearch.length} restaurant{afterSearch.length !== 1 ? 's' : ''}
                  {searchTerm && ` matching "${searchTerm}"`}
                </p>
              </div>
            </div>

            {afterSearch.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
                <Search className="h-12 w-12 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-500 font-semibold">No restaurants match your search</p>
                <button
                  onClick={() => setSearchTerm('')}
                  className="mt-4 px-4 py-2 text-sm bg-gray-100 rounded-lg text-gray-600 font-bold hover:bg-gray-200 transition-colors"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {afterSearch.map((r) => <RestaurantCard key={r._id} restaurant={r} />)}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default Home;
