const mongoose = require('mongoose');

const mechanicSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  shopName: {
    type: String,
    trim: true,
    default: ''
  },
  profilePhoto: { type: String, trim: true, default: '' },
  bio: { type: String, trim: true, maxlength: 500, default: '' },
  experience: { type: Number, min: 0, max: 80, default: 0 },
  specializations: { type: [String], default: [] },
  vehicleTypes: { type: [String], enum: ['bike', 'car', 'auto', 'truck'], default: [] },
  languages: { type: [String], default: [] },
  services: {
    type: [{
      name: { type: String, required: true, trim: true, maxlength: 60 },
      price: { type: Number, required: true, min: 0 }
    }],
    default: [
      { name: 'General Repair', price: 500 },
      { name: 'Tyre Puncture', price: 250 },
      { name: 'Battery Jump Start', price: 300 }
    ]
  },
  workingHours: {
    start: { type: String, default: '09:00' },
    end: { type: String, default: '18:00' }
  },
  serviceArea: {
    type: String,
    trim: true,
    maxlength: 120,
    default: ''
  },
  isAvailable: {
    type: Boolean,
    default: false
  },
  availabilityStatus: {
    type: String,
    enum: ['online', 'busy', 'offline'],
    default: 'offline'
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  location: {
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
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalJobs: {
    type: Number,
    default: 0
  },
  totalReviews: { type: Number, default: 0 },
  averageResponseTime: { type: Number, default: null },
  socketId: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Create 2dsphere index for geospatial queries
mechanicSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Mechanic', mechanicSchema);
