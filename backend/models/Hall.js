import mongoose from 'mongoose';

const hallSchema = new mongoose.Schema({
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true
  },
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
  capacity: {
    type: Number,
    required: true
  },
  pricePerDay: {
    type: Number,
    required: true
  },
  amenities: [{
    type: String
  }],
  type: {
    type: String,
    enum: ['banquet', 'conference', 'party', 'wedding'],
    default: 'party'
  },
  status: {
    type: String,
    enum: ['available', 'booked'],
    default: 'available'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('Hall', hallSchema);
