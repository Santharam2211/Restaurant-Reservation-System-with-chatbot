import { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Clock, Phone, User } from 'lucide-react';

const DeliveryMap = ({ 
  restaurantLocation, 
  deliveryLocation, 
  driverLocation, 
  estimatedTime,
  orderStatus 
}) => {
  const mapRef = useRef(null);
  const [map, setMap] = useState(null);
  const [markers, setMarkers] = useState({});
  const [routeLine, setRouteLine] = useState(null);

  // Load Leaflet dynamically
  useEffect(() => {
    if (!window.L) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = initializeMap;
      document.head.appendChild(script);
    } else {
      initializeMap();
    }

    function initializeMap() {
      if (!mapRef.current || map) return;

      const L = window.L;
      const newMap = L.map(mapRef.current).setView(
        [restaurantLocation?.lat || 20.5937, restaurantLocation?.lng || 78.9629], 
        13
      );

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(newMap);

      setMap(newMap);
    }

    return () => {
      if (map) {
        map.remove();
        setMap(null);
      }
    };
  }, []);

  // Update markers when locations change
  useEffect(() => {
    if (!map || !window.L) return;

    const L = window.L;
    const newMarkers = {};

    // Restaurant marker (green)
    if (restaurantLocation?.lat && restaurantLocation?.lng) {
      const restaurantIcon = L.divIcon({
        html: `<div style="
          background: #10b981; 
          width: 36px; 
          height: 36px; 
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        "><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M4 21V10l8-6 8 6v11"/></svg></div>`,
        className: 'custom-marker',
        iconSize: [36, 36]
      });
      
      newMarkers.restaurant = L.marker([restaurantLocation.lat, restaurantLocation.lng], { icon: restaurantIcon })
        .addTo(map)
        .bindPopup('<b>Restaurant</b><br>Preparing your order');
    }

    // Delivery location marker (orange)
    if (deliveryLocation?.lat && deliveryLocation?.lng) {
      const deliveryIcon = L.divIcon({
        html: `<div style="
          background: #f97316; 
          width: 36px; 
          height: 36px; 
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        "><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
        className: 'custom-marker',
        iconSize: [36, 36]
      });
      
      newMarkers.delivery = L.marker([deliveryLocation.lat, deliveryLocation.lng], { icon: deliveryIcon })
        .addTo(map)
        .bindPopup('<b>Delivery Location</b><br>Your address');
    }

    // Driver marker (blue) - animated
    if (driverLocation?.lat && driverLocation?.lng) {
      const driverIcon = L.divIcon({
        html: `<div style="
          background: #3b82f6; 
          width: 40px; 
          height: 40px; 
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          border: 3px solid white;
          box-shadow: 0 2px 12px rgba(59,130,246,0.5);
          animation: pulse 2s infinite;
        "><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg></div>`,
        className: 'custom-marker driver-marker',
        iconSize: [40, 40]
      });
      
      newMarkers.driver = L.marker([driverLocation.lat, driverLocation.lng], { icon: driverIcon })
        .addTo(map)
        .bindPopup('<b>Delivery Partner</b><br>On the way!');
    }

    // Draw route line between driver and delivery location
    if (driverLocation?.lat && deliveryLocation?.lat) {
      if (routeLine) {
        map.removeLayer(routeLine);
      }
      
      const newRouteLine = L.polyline(
        [
          [driverLocation.lat, driverLocation.lng],
          [deliveryLocation.lat, deliveryLocation.lng]
        ],
        {
          color: '#3b82f6',
          weight: 4,
          opacity: 0.7,
          dashArray: '10, 10'
        }
      ).addTo(map);
      
      setRouteLine(newRouteLine);
    }

    // Fit bounds to show all markers
    const allCoords = [];
    if (restaurantLocation?.lat) allCoords.push([restaurantLocation.lat, restaurantLocation.lng]);
    if (deliveryLocation?.lat) allCoords.push([deliveryLocation.lat, deliveryLocation.lng]);
    if (driverLocation?.lat) allCoords.push([driverLocation.lat, driverLocation.lng]);
    
    if (allCoords.length > 0) {
      map.fitBounds(allCoords, { padding: [50, 50] });
    }

    setMarkers(newMarkers);

    return () => {
      Object.values(newMarkers).forEach(marker => {
        if (marker) map.removeLayer(marker);
      });
    };
  }, [map, restaurantLocation, deliveryLocation, driverLocation]);

  const getStatusDisplay = () => {
    const statusConfig = {
      'pending': { color: 'yellow', text: 'Order Pending' },
      'confirmed': { color: 'blue', text: 'Order Confirmed' },
      'preparing': { color: 'orange', text: 'Preparing Food' },
      'out_for_delivery': { color: 'purple', text: 'Out for Delivery' },
      'delivered': { color: 'green', text: 'Delivered' },
      'completed': { color: 'green', text: 'Completed' }
    };
    return statusConfig[orderStatus] || { color: 'gray', text: orderStatus };
  };

  const status = getStatusDisplay();

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      {/* Status Header */}
      <div className={`p-4 bg-${status.color}-50 border-b border-${status.color}-100`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 bg-${status.color}-500 rounded-full`}>
              <Navigation className={`h-5 w-5 text-white`} />
            </div>
            <div>
              <h3 className={`font-bold text-${status.color}-900`}>{status.text}</h3>
              {estimatedTime && (
                <p className="text-sm text-gray-600 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Estimated arrival: {new Date(estimatedTime).toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>
          {driverLocation?.lat && (
            <div className="text-right">
              <p className="text-xs text-gray-500">Driver Location</p>
              <p className="text-sm font-medium text-gray-900">
                {driverLocation.lat.toFixed(4)}, {driverLocation.lng.toFixed(4)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Map Container */}
      <div 
        ref={mapRef} 
        className="w-full h-80"
        style={{ minHeight: '320px' }}
      />

      {/* Legend */}
      <div className="p-4 bg-gray-50 border-t">
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span className="text-gray-600">Restaurant</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-orange-500"></div>
            <span className="text-gray-600">Your Location</span>
          </div>
          {driverLocation?.lat && (
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse"></div>
              <span className="text-gray-600">Driver</span>
            </div>
          )}
        </div>
      </div>

      {/* Driver Info Card */}
      {driverLocation?.lat && (
        <div className="p-4 border-t bg-white">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="h-6 w-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">Delivery Partner</h4>
              <p className="text-sm text-gray-500 flex items-center gap-1">
                <Phone className="h-3 w-3" />
                On the way to your location
              </p>
            </div>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              Call
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
};

export default DeliveryMap;
