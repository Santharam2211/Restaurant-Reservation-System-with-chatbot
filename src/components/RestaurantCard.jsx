import { MapPin, Star, Phone, Navigation } from 'lucide-react';
import { Link } from 'react-router-dom';

const RestaurantCard = ({ restaurant }) => {
  const imageUrl = restaurant.image.startsWith('http')
    ? restaurant.image
    : `http://localhost:5000${restaurant.image}`;

  // Format distance: show meters when < 1km, otherwise show km with 1 decimal
  const formatDistance = (distance) => {
    if (distance == null) return null;
    if (distance < 1) {
      return `${Math.round(distance * 1000)} m`;
    }
    return `${distance.toFixed(1)} km`;
  };

  const distanceLabel = formatDistance(restaurant.distance);

  return (
    <Link to={`/restaurant/${restaurant._id}`}>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 group">
        <div className="h-56 relative overflow-hidden">
          <img
            src={imageUrl}
            alt={restaurant.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
          <div className="absolute top-4 right-4 bg-white/95 px-3 py-1 rounded-full shadow-lg flex items-center gap-1">
            <Star className="h-4 w-4 text-orange-500 fill-current" />
            <span className="text-xs font-black text-gray-900">{restaurant.rating.toFixed(1)}</span>
          </div>
          {distanceLabel && (
            <div className="absolute bottom-4 left-4 bg-orange-600 text-white px-3 py-1 rounded-full shadow-lg flex items-center gap-1 text-[10px] font-black uppercase tracking-widest animate-fade-in">
              <Navigation className="h-3 w-3" /> {distanceLabel} Away
            </div>
          )}
        </div>
        <div className="p-6">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xl font-bold text-gray-900 group-hover:text-orange-600 transition-colors">{restaurant.name}</h3>
            <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-1 rounded-full font-black uppercase tracking-tighter">{restaurant.cuisine}</span>
          </div>
          <p className="text-gray-500 text-sm mb-4 line-clamp-2 h-10">{restaurant.description}</p>

          <div className="space-y-2">
            <div className="flex items-center text-gray-600 text-[11px] font-bold">
              <MapPin className="h-3 w-3 mr-2 text-orange-600" />
              <span className="truncate">{restaurant.location}</span>
            </div>

            <div className="flex items-center text-gray-600 text-[11px] font-bold">
              <Phone className="h-3 w-3 mr-2 text-orange-600" />
              <span>{restaurant.phone}</span>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-50 flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400">View Details</span>
            <div className="h-2 w-2 bg-orange-500 rounded-full animate-pulse"></div>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default RestaurantCard;
