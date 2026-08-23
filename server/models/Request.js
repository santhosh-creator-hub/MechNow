const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  mechanicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  vehicleType: {
    type: String,
    enum: ['bike', 'car', 'auto', 'truck'],
    required: [true, 'Vehicle type is required']
  },
  issueType: {
    type: String,
    required: [true, 'Issue type is required'],
    enum: [
      'Flat Tyre',
      'Engine Failure',
      'Battery Dead',
      'Brake Issue',
      'Chain Problem',
      'Fuel Issue',
      'Overheating',
      'Electrical Issue',
      'Other'
    ]
  },
  description: {
    type: String,
    default: '',
    maxlength: 500
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'arriving', 'in-progress', 'payment_pending', 'paid', 'completed', 'cancelled'],
    default: 'pending'
  },
  customerLocation: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, default: '' }
  },
  mechanicLocation: {
    lat: { type: Number, default: null },
    lng: { type: Number, default: null }
  },
  estimatedArrival: {
    type: Number, // minutes
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  serviceName: {
    type: String,
    default: null
  },
  amount: {
    type: Number,
    default: null
  },
  priceBreakdown: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  payment: {
    orderId: { type: String, default: null },
    paymentId: { type: String, default: null },
    signature: { type: String, default: null },
    amount: { type: Number, default: null },
    method: { type: String, enum: ['ONLINE', 'CASH'], default: null },
    paidAt: { type: Date, default: null },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: ['created', 'paid', 'failed'], default: 'created' }
  }
}, {
  timestamps: true
});

// Pre-save validation to prevent status regression
requestSchema.pre('save', async function(next) {
  // Only validate status transitions if this is an update (has _id)
  if (!this.isModified('status') || !this._id) {
    return next();
  }

  const validTransitions = {
    'pending': ['accepted', 'cancelled'],
    'accepted': ['arriving', 'cancelled'],
    'arriving': ['in-progress', 'cancelled'],
    'in-progress': ['payment_pending', 'cancelled'],
    'payment_pending': ['paid', 'cancelled'],
    'paid': ['completed'],
    'completed': [],
    'cancelled': []
  };

  try {
    const currentDoc = await this.constructor.findById(this._id);
    const currentStatus = currentDoc?.status || 'pending';
    const newStatus = this.status;

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new Error(`Invalid status transition from '${currentStatus}' to '${newStatus}'`);
    }
  } catch (error) {
    if (error.message.includes('Invalid status transition')) {
      throw error;
    }
    // If document not found, allow save (it's a new doc or already deleted)
  }

  next();
});

module.exports = mongoose.model('Request', requestSchema);
