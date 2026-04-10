import { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import { User, Mail, Phone, Wallet, Save, CreditCard, Clock, CheckCircle, XCircle, Package, MapPin, Download } from 'lucide-react';
import DeliveryMap from '../components/DeliveryMap';

const Profile = () => {
  const { user, updateProfile, addWalletBalance } = useContext(AuthContext);
  
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    password: '',
  });
  
  const [walletAmount, setWalletAmount] = useState('');
  const [walletPassword, setWalletPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [walletLoading, setWalletLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [txLoading, setTxLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    if (user) {
      fetchTransactions();
      fetchOrders();
    }
  }, [user]);

  const fetchTransactions = async () => {
    try {
      const { data } = await axios.get('/payments/user');
      setTransactions(data);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setTxLoading(false);
    }
  };

  const fetchOrders = async () => {
    try {
      const { data } = await axios.get('/orders/user');
      setOrders(data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleDownloadReceipt = async (tx) => {
    try {
      const loadingToast = toast.loading('Generating receipt...');
      
      // If it's an order, let's try to find the actual order details to pass to the receipt
      let orderItems = [];
      let restaurantInfo = {};
      
      if (tx.type === 'order') {
        const order = orders.find(o => o.orderId === tx.referenceId);
        if (order) {
          orderItems = order.items || [];
          restaurantInfo = order.restaurant || {};
        }
      } else if (tx.type === 'wallet_topup') {
        orderItems = [{ name: 'Wallet Credit Recharge', quantity: 1, price: tx.amount }];
        restaurantInfo = { name: 'Smart Restaurant System', address: 'Digital Wallet Services' };
      }

      const { data } = await axios.post('/payments/receipt', {
        paymentId: tx.paymentId,
        items: orderItems,
        restaurant: restaurantInfo,
        totalAmount: tx.amount
      });
      
      toast.dismiss(loadingToast);
      
      const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const SERVER_BASE = API_BASE.replace(/\/?api\/?$/, '');
      const link = document.createElement('a');
      link.href = `${API_BASE}/payments/receipt/${data.filename}`;
      link.setAttribute('download', data.filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      toast.error('Failed to generate receipt');
    }
  };

  const handleProfileChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const dataToSubmit = { ...profileData };
    if (!dataToSubmit.password) {
      delete dataToSubmit.password; // Don't send empty password if not changing
    }

    const res = await updateProfile(dataToSubmit);
    if (res.success) {
      toast.success('Profile updated successfully!');
      setProfileData(prev => ({ ...prev, password: '' }));
    } else {
      toast.error(res.message);
    }
    setLoading(false);
  };

  const handleAddWallet = async (e) => {
    e.preventDefault();
    if (!walletAmount || Number(walletAmount) <= 0) {
      return toast.error('Please enter a valid amount');
    }
    if (!walletPassword) {
      return toast.error('Please enter your password to confirm');
    }

    setWalletLoading(true);
    const res = await addWalletBalance(Number(walletAmount), walletPassword);
    if (res.success) {
      toast.success(`Successfully added ₹${walletAmount} to wallet!`);
      setWalletAmount('');
      setWalletPassword('');
      fetchTransactions(); // Refresh transactions
    } else {
      toast.error(res.message);
    }
    setWalletLoading(false);
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Profile</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Profile form */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <User className="h-5 w-5 text-orange-600" />
                Personal Information
              </h2>
              
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <User className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        name="name"
                        value={profileData.name}
                        onChange={handleProfileChange}
                        className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Mail className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="email"
                        name="email"
                        value={profileData.email}
                        onChange={handleProfileChange}
                        className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Phone className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="tel"
                        name="phone"
                        value={profileData.phone}
                        onChange={handleProfileChange}
                        className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      New Password (Optional)
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={profileData.password}
                      onChange={handleProfileChange}
                      placeholder="Leave blank to keep current"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex justify-center items-center gap-2 w-full md:w-auto px-6 py-2.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-bold disabled:opacity-50 transition-all shadow-md hover:shadow-orange-200"
                  >
                    <Save className="h-4 w-4" />
                    {loading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>

            {/* Transaction History */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
               <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <Clock className="h-5 w-5 text-blue-600" />
                    Transaction History
                  </h2>
               </div>
               <div className="overflow-x-auto">
                 {txLoading ? (
                   <div className="p-8 text-center text-gray-500 italic">Loading transactions...</div>
                 ) : transactions.length > 0 ? (
                   <table className="w-full text-left">
                     <thead>
                       <tr className="bg-gray-50 text-gray-500 text-[10px] uppercase tracking-widest font-black">
                         <th className="px-6 py-3">Date</th>
                         <th className="px-6 py-3">Type</th>
                         <th className="px-6 py-3">Method</th>
                         <th className="px-6 py-3">Amount</th>
                         <th className="px-6 py-3">Status</th>
                         <th className="px-6 py-3 text-right">Action</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-100">
                       {transactions.map((tx) => (
                         <tr key={tx._id} className="hover:bg-gray-50 transition-colors">
                           <td className="px-6 py-4">
                              <p className="text-sm font-medium text-gray-900">{new Date(tx.createdAt).toLocaleDateString()}</p>
                              <p className="text-[10px] text-gray-400">{new Date(tx.createdAt).toLocaleTimeString()}</p>
                           </td>
                           <td className="px-6 py-4">
                              <span className="text-[10px] font-bold uppercase py-1 px-2 rounded-full bg-gray-100 text-gray-600">
                                {tx.type}
                              </span>
                           </td>
                           <td className="px-6 py-4 text-sm text-gray-600 capitalize">
                              {tx.paymentMethod}
                           </td>
                           <td className="px-6 py-4">
                              <p className={`text-sm font-black ${tx.type === 'wallet_topup' ? 'text-green-600' : 'text-red-600'}`}>
                                {tx.type === 'wallet_topup' ? '+' : '-'} ₹{tx.amount}
                              </p>
                           </td>
                           <td className="px-6 py-4">
                              {tx.status === 'completed' ? (
                                <div className="flex items-center gap-1 text-green-600 text-xs font-bold">
                                  <CheckCircle className="h-3 w-3" /> SUCCESS
                                </div>
                              ) : (
                                <div className="flex items-center gap-1 text-red-600 text-xs font-bold">
                                  <XCircle className="h-3 w-3" /> FAILED
                                </div>
                              )}
                           </td>
                           <td className="px-6 py-4 text-right">
                              {tx.status === 'completed' && (
                                <button
                                  onClick={() => handleDownloadReceipt(tx)}
                                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors inline-flex items-center gap-2 text-xs font-bold"
                                  title="Download Receipt"
                                >
                                  <Download className="h-4 w-4" />
                                  <span>PDF</span>
                                </button>
                              )}
                           </td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                 ) : (
                   <div className="p-12 text-center">
                     <Clock className="h-10 w-10 text-gray-200 mx-auto mb-3" />
                     <p className="text-gray-500 italic">No transactions yet.</p>
                   </div>
                 )}
               </div>
            </div>

            {/* Orders History */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
               <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <Package className="h-5 w-5 text-orange-600" />
                    My Orders
                  </h2>
               </div>
               <div className="overflow-x-auto">
                 {ordersLoading ? (
                   <div className="p-8 text-center text-gray-500 italic">Loading orders...</div>
                 ) : orders.length > 0 ? (
                   <div className="divide-y divide-gray-100">
                     {orders.map((order) => (
                       <div key={order._id} className="p-6 hover:bg-gray-50 transition-colors">
                         <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                           <div>
                             <div className="flex items-center gap-2 mb-1">
                               <span className="font-bold text-gray-900">{order.orderId}</span>
                               <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                 order.status === 'delivered' || order.status === 'completed' 
                                   ? 'bg-green-100 text-green-700'
                                   : order.status === 'cancelled'
                                   ? 'bg-red-100 text-red-700'
                                   : 'bg-blue-100 text-blue-700'
                               }`}>
                                 {order.status}
                               </span>
                             </div>
                             <p className="text-sm text-gray-600">{order.restaurant?.name}</p>
                             <p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString()}</p>
                           </div>
                           <div className="text-right">
                             <p className="font-bold text-gray-900">₹{order.totalAmount}</p>
                             <p className="text-xs text-gray-500 capitalize">{order.deliveryType}</p>
                           </div>
                         </div>
                         
                         {/* Items summary */}
                         <div className="text-sm text-gray-600 mb-3">
                           {order.items?.slice(0, 2).map((item, idx) => (
                             <span key={idx}>
                               {item.name} x{item.quantity}
                               {idx < Math.min(order.items.length, 2) - 1 ? ', ' : ''}
                             </span>
                           ))}
                           {order.items?.length > 2 && ` +${order.items.length - 2} more`}
                         </div>
                         
                         {/* Delivery tracking for delivery orders */}
                         {order.deliveryType === 'delivery' && (
                           <div className="mt-4">
                             {selectedOrder === order._id ? (
                               <div className="space-y-4">
                                 <DeliveryMap
                                   restaurantLocation={order.restaurant ? { lat: order.restaurant.lat, lng: order.restaurant.lng } : null}
                                   deliveryLocation={order.deliveryCoordinates}
                                   driverLocation={order.driverLocation}
                                   estimatedTime={order.estimatedDeliveryTime}
                                   orderStatus={order.status}
                                 />
                                 <button
                                   onClick={() => setSelectedOrder(null)}
                                   className="w-full py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
                                 >
                                   Hide Tracking
                                 </button>
                               </div>
                             ) : (
                               <button
                                 onClick={() => setSelectedOrder(order._id)}
                                 className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
                               >
                                 <MapPin className="h-4 w-4" />
                                 Track Delivery
                               </button>
                             )}
                           </div>
                         )}
                       </div>
                     ))}
                   </div>
                 ) : (
                   <div className="p-12 text-center">
                     <Package className="h-10 w-10 text-gray-200 mx-auto mb-3" />
                     <p className="text-gray-500 italic">No orders yet.</p>
                   </div>
                 )}
               </div>
            </div>
          </div>

          <div className="space-y-8">
            {/* Wallet summary */}
            <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-black rounded-2xl shadow-xl p-8 text-white relative overflow-hidden">
               <div className="absolute -top-10 -right-10 w-40 h-40 bg-orange-600 rounded-full opacity-10 blur-3xl"></div>
               <div className="relative z-10">
                 <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-white/10 rounded-lg">
                      <Wallet className="h-6 w-6 text-orange-400" />
                    </div>
                    <span className="text-sm font-bold tracking-widest uppercase text-gray-400">Total Balance</span>
                 </div>
                 <h3 className="text-5xl font-black mb-1">₹{user.walletBalance || 0}</h3>
                 <div className="h-1 w-12 bg-orange-500 rounded-full mt-4"></div>
               </div>
            </div>

            {/* Top up section */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-gray-600" />
                Add Money to Wallet
              </h2>
              <form onSubmit={handleAddWallet} className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black uppercase text-gray-400 mb-2">
                    Select Amount
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[100, 500, 1000].map(amt => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setWalletAmount(amt.toString())}
                        className={`py-3 border rounded-lg text-sm font-bold transition-all ${
                          walletAmount === amt.toString() 
                          ? 'bg-orange-600 border-orange-600 text-white shadow-lg' 
                          : 'bg-white border-gray-100 text-gray-600 hover:border-orange-500 hover:text-orange-600'
                        }`}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="block text-[10px] font-black uppercase text-gray-400 mb-2">
                    Custom Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">₹</span>
                    <input
                      type="number"
                      min="1"
                      value={walletAmount}
                      onChange={(e) => setWalletAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full pl-8 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 font-bold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-gray-400 mb-2">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={walletPassword}
                    onChange={(e) => setWalletPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={walletLoading || !walletAmount || !walletPassword}
                  className="w-full py-3 bg-gray-900 text-white rounded-lg hover:bg-black font-black uppercase tracking-widest text-xs disabled:opacity-50 transition-all shadow-lg active:scale-[0.98]"
                >
                  {walletLoading ? 'Processing...' : 'Secure Recharge'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
