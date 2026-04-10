import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import {
  Store, Users, ShoppingBag, Calendar, MessageSquare, Search,
  ChevronDown, TrendingUp, Clock, CheckCircle2, XCircle, Loader2,
  UtensilsCrossed, Star, RefreshCw
} from 'lucide-react';
import ManageTablesModal from '../components/ManageTablesModal';
import ManageMenuModal from '../components/ManageMenuModal';
import ManageHallsModal from '../components/ManageHallsModal';
import FeedbackAnalysis from '../components/FeedbackAnalysis';

// ── Helpers ──────────────────────────────────────────────────────────────────
const STATUS_STYLES = {
  pending:   'bg-yellow-100 text-yellow-700 border-yellow-200',
  confirmed: 'bg-blue-100 text-blue-700 border-blue-200',
  preparing: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  completed: 'bg-green-100 text-green-700 border-green-200',
  cancelled: 'bg-red-100 text-red-700 border-red-200',
};

const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${STATUS_STYLES[status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
    {status}
  </span>
);

const StatusSelect = ({ value, options, onChange, loading }) => (
  <div className="relative">
    <select
      value={value}
      onChange={onChange}
      disabled={loading}
      className={`pr-7 pl-2 py-1 rounded-full text-[10px] font-bold uppercase border cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-orange-400 ${STATUS_STYLES[value] || 'bg-gray-100 text-gray-600 border-gray-200'}`}
    >
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
    {loading
      ? <Loader2 className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 animate-spin pointer-events-none" />
      : <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 pointer-events-none opacity-60" />}
  </div>
);

// Format date nicely
const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '—';
const fmtTime = (d) => d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';

// ── Main Component ────────────────────────────────────────────────────────────
const ManagerDashboard = () => {
  const { user } = useContext(AuthContext);

  const [reservations, setReservations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [hallBookings, setHallBookings] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // Tab state
  const [activeTab, setActiveTab] = useState('reservations');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [showManageTables, setShowManageTables] = useState(false);
  const [showManageMenu, setShowManageMenu] = useState(false);
  const [showManageHalls, setShowManageHalls] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [restaurantsRes, reservationsRes, ordersRes, hallsRes] = await Promise.all([
        axios.get('/restaurants'),
        axios.get('/reservations/all'),
        axios.get('/orders/all'),
        axios.get('/hall-bookings/all'),
      ]);

      const visibleRestaurants = restaurantsRes.data;
      setRestaurants(visibleRestaurants);

      const reviewsResults = await Promise.all(
        visibleRestaurants.map(r => axios.get(`/restaurants/${r._id}/reviews`))
      );
      setReviews(reviewsResults.flatMap(r => r.data));
      setReservations(reservationsRes.data);
      setOrders(ordersRes.data);
      setHallBookings(hallsRes.data);
    } catch (err) {
      console.error('Error fetching manager data:', err);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleStatusUpdate = async (type, id, newStatus) => {
    setUpdatingId(id);
    try {
      const endpoints = {
        reservation: `/reservations/${id}`,
        order: `/orders/${id}`,
        hallBooking: `/hall-bookings/${id}`,
      };
      await axios.put(endpoints[type], { status: newStatus });
      toast.success(`Status updated to "${newStatus}"`);
      await fetchData(true);
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  // ── Filter logic ────────────────────────────────────────────────────────────
  const applyFilters = (items) => {
    return items.filter(item => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = !q ||
        item.user?.name?.toLowerCase().includes(q) ||
        item.user?.email?.toLowerCase().includes(q) ||
        item.user?.phone?.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  };

  const filteredReservations = applyFilters(reservations);
  const filteredOrders = applyFilters(orders);
  const filteredHallBookings = applyFilters(hallBookings);

  // ── Stats ────────────────────────────────────────────────────────────────────
  const totalRevenue = orders
    .filter(o => o.status === 'completed')
    .reduce((s, o) => s + (o.totalAmount || 0), 0);

  const pendingCount =
    reservations.filter(r => r.status === 'pending').length +
    orders.filter(o => o.status === 'pending').length +
    hallBookings.filter(h => h.status === 'pending').length;

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '—';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-10 w-10 text-orange-500 animate-spin mx-auto" />
          <p className="mt-4 text-gray-500 text-sm">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'reservations', label: 'Reservations', icon: Calendar, count: filteredReservations.length, color: 'blue' },
    { id: 'orders',       label: 'Orders',        icon: ShoppingBag, count: filteredOrders.length, color: 'green' },
    { id: 'halls',        label: 'Hall Bookings', icon: Users, count: filteredHallBookings.length, color: 'purple' },
    { id: 'feedback',     label: 'Feedback',      icon: MessageSquare, count: reviews.length, color: 'orange' },
  ];

  const tabColor = {
    blue:   'border-blue-500 text-blue-600',
    green:  'border-green-500 text-green-600',
    purple: 'border-purple-500 text-purple-600',
    orange: 'border-orange-500 text-orange-600',
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Header ── */}
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-orange-600 flex items-center justify-center">
                  <Store className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-black text-gray-900 tracking-tight">Manager Dashboard</h1>
                  <p className="text-xs text-gray-500">
                    {restaurants.length > 0
                      ? restaurants.map(r => r.name).join(' · ')
                      : 'No restaurants assigned'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {/* Live badge */}
              <span className="flex items-center gap-1.5 bg-green-50 text-green-700 text-xs font-bold px-3 py-1.5 rounded-full border border-green-200">
                <span className="h-1.5 w-1.5 bg-green-500 rounded-full animate-pulse" />
                Live
              </span>

              {/* Refresh */}
              <button
                onClick={() => fetchData(true)}
                disabled={refreshing}
                className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-orange-600 px-3 py-1.5 rounded-lg hover:bg-orange-50 transition-colors font-bold"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>

              {/* Welcome */}
              <span className="text-xs text-gray-500 font-medium hidden md:block">
                Welcome, <strong className="text-gray-800">{user?.name}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Total Reservations',
              value: reservations.length,
              icon: Calendar,
              bg: 'bg-blue-600',
              light: 'bg-blue-50 text-blue-700',
              sub: `${reservations.filter(r => r.status === 'pending').length} pending`,
            },
            {
              label: 'Total Orders',
              value: orders.length,
              icon: ShoppingBag,
              bg: 'bg-green-600',
              light: 'bg-green-50 text-green-700',
              sub: `${orders.filter(o => o.status === 'preparing').length} preparing`,
            },
            {
              label: 'Hall Bookings',
              value: hallBookings.length,
              icon: Users,
              bg: 'bg-purple-600',
              light: 'bg-purple-50 text-purple-700',
              sub: `${hallBookings.filter(h => h.status === 'confirmed').length} confirmed`,
            },
            {
              label: 'Revenue (completed)',
              value: `₹${totalRevenue.toLocaleString('en-IN')}`,
              icon: TrendingUp,
              bg: 'bg-orange-600',
              light: 'bg-orange-50 text-orange-700',
              sub: `${orders.filter(o => o.status === 'completed').length} orders done`,
            },
          ].map(({ label, value, icon: Icon, bg, light, sub }) => (
            <div key={label} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-start justify-between mb-3">
                <div className={`h-9 w-9 rounded-xl ${bg} flex items-center justify-center`}>
                  <Icon className="h-4 w-4 text-white" />
                </div>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${light}`}>
                  {sub}
                </span>
              </div>
              <p className="text-2xl font-black text-gray-900">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* ── Extra mini stats ── */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-yellow-100 flex items-center justify-center">
              <Clock className="h-4 w-4 text-yellow-600" />
            </div>
            <div>
              <p className="text-lg font-black text-gray-900">{pendingCount}</p>
              <p className="text-[10px] text-gray-500 font-bold uppercase">Total Pending</p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-green-100 flex items-center justify-center">
              <Star className="h-4 w-4 text-yellow-500 fill-yellow-400" />
            </div>
            <div>
              <p className="text-lg font-black text-gray-900">{avgRating}</p>
              <p className="text-[10px] text-gray-500 font-bold uppercase">Avg Rating</p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-orange-100 flex items-center justify-center">
              <UtensilsCrossed className="h-4 w-4 text-orange-600" />
            </div>
            <div>
              <p className="text-lg font-black text-gray-900">{restaurants.length}</p>
              <p className="text-[10px] text-gray-500 font-bold uppercase">My Restaurants</p>
            </div>
          </div>
        </div>

        {/* ── Filters ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-wrap gap-3 items-center">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search customer by name, email, or phone…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
            />
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase text-gray-400">Status:</span>
            {['all', 'pending', 'confirmed', 'preparing', 'completed', 'cancelled'].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border transition-colors ${
                  statusFilter === s
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-gray-100 text-gray-500 border-gray-200 hover:border-orange-300 hover:text-orange-600'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Tab bar */}
          <div className="flex border-b border-gray-100 overflow-x-auto">
            {tabs.map(({ id, label, icon: Icon, count, color }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-all ${
                  activeTab === id
                    ? `${tabColor[color]} bg-gray-50/60`
                    : 'border-transparent text-gray-400 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                  activeTab === id ? 'bg-current bg-opacity-10' : 'bg-gray-100 text-gray-500'
                }`}>
                  {count}
                </span>
              </button>
            ))}
          </div>

          {/* ── Reservations Tab ── */}
          {activeTab === 'reservations' && (
            <div className="divide-y divide-gray-50">
              {filteredReservations.length === 0 ? (
                <div className="py-16 text-center text-gray-400">
                  <Calendar className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">No reservations found</p>
                </div>
              ) : filteredReservations.map((res) => (
                <div key={res._id} className="p-5 hover:bg-orange-50/30 transition-colors grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4">
                  <div className="flex items-start gap-4">
                    <div className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 font-black text-sm flex items-center justify-center flex-shrink-0 uppercase">
                      {res.user?.name?.[0] || '?'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{res.user?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{res.user?.email} · {res.user?.phone}</p>
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-bold border border-blue-100">
                          📅 {fmt(res.date)}
                        </span>
                        {res.fromTime && (
                          <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-bold">
                            🕐 {res.fromTime}
                          </span>
                        )}
                        {res.guests && (
                          <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-bold">
                            👥 {res.guests} guests
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 md:justify-end">
                    <StatusSelect
                      value={res.status}
                      options={['pending', 'confirmed', 'completed', 'cancelled']}
                      loading={updatingId === res._id}
                      onChange={(e) => handleStatusUpdate('reservation', res._id, e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Orders Tab ── */}
          {activeTab === 'orders' && (
            <div className="divide-y divide-gray-50">
              {filteredOrders.length === 0 ? (
                <div className="py-16 text-center text-gray-400">
                  <ShoppingBag className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">No orders found</p>
                </div>
              ) : filteredOrders.map((order) => (
                <div key={order._id} className="p-5 hover:bg-green-50/20 transition-colors grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4">
                  <div className="flex items-start gap-4">
                    <div className="h-9 w-9 rounded-full bg-green-100 text-green-700 font-black text-sm flex items-center justify-center flex-shrink-0 uppercase">
                      {order.user?.name?.[0] || '?'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{order.user?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{order.user?.email} · {order.user?.phone}</p>
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        <span className="text-[10px] bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full font-bold border border-orange-100">
                          ₹{order.totalAmount?.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-bold">
                          {order.items?.length || 0} item{order.items?.length !== 1 ? 's' : ''}
                        </span>
                        <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-bold">
                          {fmt(order.createdAt)} · {fmtTime(order.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 md:justify-end">
                    <StatusSelect
                      value={order.status}
                      options={['pending', 'confirmed', 'preparing', 'completed', 'cancelled']}
                      loading={updatingId === order._id}
                      onChange={(e) => handleStatusUpdate('order', order._id, e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Hall Bookings Tab ── */}
          {activeTab === 'halls' && (
            <div className="divide-y divide-gray-50">
              {filteredHallBookings.length === 0 ? (
                <div className="py-16 text-center text-gray-400">
                  <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">No hall bookings found</p>
                </div>
              ) : filteredHallBookings.map((booking) => (
                <div key={booking._id} className="p-5 hover:bg-purple-50/20 transition-colors grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4">
                  <div className="flex items-start gap-4">
                    <div className="h-9 w-9 rounded-full bg-purple-100 text-purple-700 font-black text-sm flex items-center justify-center flex-shrink-0 uppercase">
                      {booking.user?.name?.[0] || '?'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{booking.user?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{booking.user?.email} · {booking.user?.phone}</p>
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        {booking.hall?.name && (
                          <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full font-bold border border-purple-100">
                            🏛 {booking.hall.name}
                          </span>
                        )}
                        <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-bold border border-blue-100">
                          📅 {fmt(booking.eventDate)}
                        </span>
                        {booking.totalAmount && (
                          <span className="text-[10px] bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full font-bold border border-orange-100">
                            ₹{booking.totalAmount?.toLocaleString('en-IN')}
                          </span>
                        )}
                        {booking.guests && (
                          <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-bold">
                            👥 {booking.guests}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 md:justify-end">
                    <StatusSelect
                      value={booking.status}
                      options={['pending', 'confirmed', 'completed', 'cancelled']}
                      loading={updatingId === booking._id}
                      onChange={(e) => handleStatusUpdate('hallBooking', booking._id, e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Feedback Tab ── */}
          {activeTab === 'feedback' && (
            <div className="p-6">
              <FeedbackAnalysis reviews={reviews} />
            </div>
          )}
        </div>

        {/* ── Quick Actions ── */}
        <div>
          <h2 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Manage Tables', sub: 'Seating layout & availability', icon: Users, color: 'blue', action: () => setShowManageTables(true) },
              { label: 'Manage Menu', sub: 'Items, prices & cuisines', icon: UtensilsCrossed, color: 'green', action: () => setShowManageMenu(true) },
              { label: 'Manage Halls', sub: 'Party & event venues', icon: Store, color: 'purple', action: () => setShowManageHalls(true) },
            ].map(({ label, sub, icon: Icon, color, action }) => (
              <button
                key={label}
                onClick={action}
                className={`group text-left bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all`}
              >
                <div className={`h-10 w-10 rounded-xl mb-3 flex items-center justify-center ${
                  color === 'blue' ? 'bg-blue-600' : color === 'green' ? 'bg-green-600' : 'bg-purple-600'
                }`}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <p className="font-black text-gray-900 text-sm">{label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      <ManageTablesModal isOpen={showManageTables} onClose={() => setShowManageTables(false)} />
      <ManageMenuModal isOpen={showManageMenu} onClose={() => setShowManageMenu(false)} />
      <ManageHallsModal isOpen={showManageHalls} onClose={() => setShowManageHalls(false)} />
    </div>
  );
};

export default ManagerDashboard;
