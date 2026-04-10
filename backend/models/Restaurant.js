import mongoose from 'mongoose';

const restaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
  address: {
    type: String,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  lat: {
    type: Number,
    default: 0
  },
  lng: {
    type: Number,
    default: 0
  },
  // GeoJSON Point for accurate geospatial queries
  locationGeo: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    }
  },
  phone: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    default: 4.5
  },
  cuisine: {
    type: String
  },
  openingHours: {
    type: String,
    default: '9:00 AM - 11:00 PM'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  manager: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Create geospatial index for efficient distance queries
restaurantSchema.index({ locationGeo: '2dsphere' });

// Pre-save middleware to sync lat/lng with locationGeo
restaurantSchema.pre('save', function(next) {
  if (this.lat && this.lng && (this.lat !== 0 || this.lng !== 0)) {
    this.locationGeo = {
      type: 'Point',
      coordinates: [this.lng, this.lat] // GeoJSON uses [lng, lat]
    };
  }
  next();
});

// Pre-update middleware to sync lat/lng with locationGeo
restaurantSchema.pre('findOneAndUpdate', function(next) {
  const update = this.getUpdate();
  if (update && (update.lat !== undefined || update.lng !== undefined)) {
    const lat = update.lat !== undefined ? Number(update.lat) : this._update.$set?.lat;
    const lng = update.lng !== undefined ? Number(update.lng) : this._update.$set?.lng;
    if (lat && lng && (lat !== 0 || lng !== 0)) {
      this.set({
        'locationGeo.type': 'Point',
        'locationGeo.coordinates': [lng, lat]
      });
    }
  }
  next();
});

export default mongoose.model('Restaurant', restaurantSchema);
