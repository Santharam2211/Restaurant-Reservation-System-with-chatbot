import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true
  },
  orderId: {
    type: String,
    required: true,
    unique: true
  },
  items: [{
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Menu',
      required: true
    },
    name: String,
    price: Number,
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    image: String
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  isPaid: {
    type: Boolean,
    default: false
  },
  paidAt: {
    type: Date
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'completed', 'cancelled'],
    default: 'pending'
  },
  deliveryType: {
    type: String,
    enum: ['dine-in', 'takeaway', 'delivery'],
    default: 'dine-in'
  },
  deliveryAddress: {
    type: String
  },
  deliveryCoordinates: {
    lat: { type: Number, default: null },
    lng: { type: Number, default: null }
  },
  deliveryLocationGeo: {
    type: {
      type: String,
      enum: ['Point'],
    },
    coordinates: {
      type: [Number],
    }
  },
  driverLocation: {
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    updatedAt: { type: Date, default: null }
  },
  estimatedDeliveryTime: {
    type: Date,
    default: null
  },
  specialInstructions: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Geospatial index for delivery location queries
orderSchema.index({ deliveryLocationGeo: '2dsphere' });

// Pre-save middleware to sync delivery coordinates with GeoJSON
orderSchema.pre('save', function(next) {
  if (this.deliveryCoordinates && this.deliveryCoordinates.lat && this.deliveryCoordinates.lng) {
    this.deliveryLocationGeo = {
      type: 'Point',
      coordinates: [this.deliveryCoordinates.lng, this.deliveryCoordinates.lat]
    };
  }
  next();
});

export default mongoose.model('Order', orderSchema);
