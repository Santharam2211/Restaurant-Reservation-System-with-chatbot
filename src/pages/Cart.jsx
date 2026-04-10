import { useContext, useState, useEffect } from 'react';
import { CartContext } from '../context/CartContext';
import { Trash2, Plus, Minus, MapPin, Navigation, Loader2 } from 'lucide-react';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import PaymentModal from '../components/PaymentModal';

const Cart = () => {
  const { cart, restaurant, updateQuantity, removeFromCart, getTotal, clearCart } = useContext(CartContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [deliveryType, setDeliveryType] = useState('dine-in');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryCoords, setDeliveryCoords] = useState(null);
  const [gettingLocation, setGettingLocation] = useState(false);

  // Get user's location for delivery
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setDeliveryCoords(coords);
        toast.success('Location captured successfully!');
        setGettingLocation(false);
      },
      (error) => {
        toast.error('Failed to get location: ' + error.message);
        setGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    setLoading(true);
    try {
      const orderData = {
        restaurant: restaurant._id,
        items: cart.map(item => ({
          menuItem: item._id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image,
        })),
        totalAmount: getTotal(),
        deliveryType,
        deliveryAddress: deliveryType === 'delivery' ? deliveryAddress : undefined,
        deliveryCoordinates: deliveryType === 'delivery' ? deliveryCoords : undefined,
      };

      const { data: order } = await axios.post('/orders', orderData);
      setCreatedOrder(order);
      setShowPay(true);
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error('Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0 && !createdOrder) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Your cart is empty</h2>
          <button
            onClick={() => navigate('/')}
            className="bg-orange-600 text-white px-6 py-2 rounded-md hover:bg-orange-700"
          >
            Browse Restaurants
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Your Cart</h1>

        {restaurant && (
          <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
            <h2 className="font-semibold text-gray-900">{restaurant.name}</h2>
            <p className="text-sm text-gray-600">{restaurant.location}</p>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm">
          {cart.map((item) => (
            <div key={item._id} className="flex items-center p-4 border-b last:border-b-0">
              <img
                src={(() => {
                  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                  const SERVER_BASE = API_BASE.replace(/\/?api\/?$/, '');
                  if (!item?.image) return `${SERVER_BASE}/uploads/placeholder.png`;
                  if (/^https?:\/\//i.test(item.image)) return item.image;
                  const path = item.image.startsWith('/') ? item.image : `/${item.image}`;
                  return `${SERVER_BASE}${path}`;
                })()}
                alt={item.name}
                className="w-20 h-20 object-cover rounded"
              />
              <div className="flex-1 ml-4">
                <h3 className="font-semibold text-gray-900">{item.name}</h3>
                <p className="text-orange-600 font-medium">₹{item.price}</p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => updateQuantity(item._id, item.quantity - 1)}
                  className="p-1 border border-gray-300 rounded hover:bg-gray-50"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-medium">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item._id, item.quantity + 1)}
                  className="p-1 border border-gray-300 rounded hover:bg-gray-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  onClick={() => removeFromCart(item._id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded ml-2"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>
          ))}

          <div className="p-6 bg-gray-50">
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Type</label>
              <select
                value={deliveryType}
                onChange={(e) => setDeliveryType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              >
                <option value="dine-in">Dine-in</option>
                <option value="takeaway">Takeaway</option>
                <option value="delivery">Delivery</option>
              </select>
            </div>

            {deliveryType === 'delivery' && (
              <div className="mb-4 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Address</label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Enter your delivery address"
                    rows="3"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
                
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={getCurrentLocation}
                    disabled={gettingLocation}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 font-medium text-sm disabled:opacity-50"
                  >
                    {gettingLocation ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Navigation className="h-4 w-4" />
                    )}
                    {gettingLocation ? 'Getting location...' : 'Use My Location'}
                  </button>
                  
                  {deliveryCoords && (
                    <div className="flex items-center gap-1 text-sm text-green-600">
                      <MapPin className="h-4 w-4" />
                      <span>Location set ({deliveryCoords.lat.toFixed(4)}, {deliveryCoords.lng.toFixed(4)})</span>
                    </div>
                  )}
                </div>
                
                <p className="text-xs text-gray-500">
                  * Your location helps us estimate delivery time accurately
                </p>
              </div>
            )}

            <div className="flex justify-between items-center mb-4">
              <span className="text-lg font-semibold text-gray-900">Total</span>
              <span className="text-2xl font-bold text-orange-600">₹{getTotal().toFixed(2)}</span>
            </div>
            <button
              onClick={handleCheckout}
              disabled={loading || (deliveryType === 'delivery' && !deliveryAddress.trim())}
              className="w-full bg-orange-600 text-white py-3 rounded-md hover:bg-orange-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing...' : 'Proceed to Checkout'}
            </button>
          </div>
        </div>
      </div>
      {showPay && createdOrder && (
        <PaymentModal
          isOpen={showPay}
          onClose={() => setShowPay(false)}
          amount={createdOrder.totalAmount}
          type="order"
          referenceId={createdOrder.orderId}
          restaurant={restaurant}
          items={createdOrder.items.map(i => ({ name: i.name, price: i.price, quantity: i.quantity }))}
          onSuccess={() => {
            clearCart();
            navigate('/');
          }}
        />
      )}
    </div>
  );
};

export default Cart;
