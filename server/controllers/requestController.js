const Request = require('../models/Request');
const Mechanic = require('../models/Mechanic');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const { calculateDynamicPrice } = require('../services/pricingService');

const validatePricingPayload = (payload) => {
  const { serviceName, issueType, distanceKm, partsCost, isEmergency } = payload || {};

  if (!serviceName && !issueType) {
    throw new Error('Service name or issue type is required.');
  }

  if (distanceKm !== undefined && distanceKm !== null && (Number.isNaN(Number(distanceKm)) || Number(distanceKm) < 0)) {
    throw new Error('Distance cannot be negative.');
  }

  if (partsCost !== undefined && partsCost !== null && (Number.isNaN(Number(partsCost)) || Number(partsCost) < 0)) {
    throw new Error('Parts cost cannot be negative.');
  }

  return true;
};

// @desc    Create a new service request
// @route   POST /api/request/create
// @access  Private (customer only)
exports.createRequest = async (req, res) => {
  try {
    const { vehicleType, issueType, description, customerLocation, serviceName, distanceKm, partsCost, isEmergency } = req.body;

    if (!vehicleType || !issueType || !customerLocation) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle type, issue type, and location are required.'
      });
    }

    if (!customerLocation.lat || !customerLocation.lng) {
      return res.status(400).json({
        success: false,
        message: 'Customer location must include lat and lng.'
      });
    }

    validatePricingPayload({ serviceName, issueType, distanceKm, partsCost, isEmergency });

    const priceBreakdown = calculateDynamicPrice({
      serviceName,
      issueType,
      distanceKm,
      partsCost,
      isEmergency: Boolean(isEmergency)
    });

    // Check for active requests - prevent multiple active requests
    const activeRequest = await Request.findOne({
      customerId: req.user._id,
      status: { $in: ['pending', 'accepted', 'arriving', 'in-progress'] }
    });

    if (activeRequest) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active request. Please complete or cancel it first.',
        data: { request: activeRequest }
      });
    }

    const request = await Request.create({
      customerId: req.user._id,
      vehicleType,
      issueType,
      description: description || '',
      customerLocation,
      serviceName: priceBreakdown.serviceName,
      priceBreakdown,
      amount: priceBreakdown.totalPrice,
      payment: {
        amount: priceBreakdown.totalPrice * 100,
        status: 'created'
      }
    });

    // Find nearby mechanics to notify
    const nearbyMechanics = await Mechanic.find({
      isAvailable: true,
      location: {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [customerLocation.lng, customerLocation.lat]
          },
          $maxDistance: 10000 // 10km
        }
      }
    });

    // Emit to nearby mechanics via Socket.IO using mechanic user ID rooms
    const io = req.app.get('io');
    if (io) {
      nearbyMechanics.forEach(mechanic => {
        // Emit to mechanic's room (e.g., user:mechanicId)
        io.to(`user:${mechanic.userId}`).emit('new-request', {
          requestId: request._id,
          customerName: req.user.name,
          customerPhone: req.user.phone,
          vehicleType: request.vehicleType,
          issueType: request.issueType,
          description: request.description,
          customerLocation: request.customerLocation,
          amount: request.amount,
          createdAt: request.createdAt
        });
      });
    }

    res.status(201).json({
      success: true,
      message: 'Request created. Searching for nearby mechanics...',
      data: {
        request,
        nearbyMechanicsCount: nearbyMechanics.length
      }
    });
  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating request.'
    });
  }
};

// @desc    Accept a service request (ATOMIC - prevents double-accept)
// @route   PUT /api/request/accept/:id
// @access  Private (mechanic only)
exports.acceptRequest = async (req, res) => {
  try {
    // Get mechanic profile first
    const mechanic = await Mechanic.findOne({ userId: req.user._id });
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found.'
      });
    }

    const existingActiveRequest = await Request.findOne({
      mechanicId: req.user._id,
      status: { $in: ['accepted', 'arriving', 'in-progress', 'payment_pending', 'paid'] }
    });
    if (existingActiveRequest) {
      return res.status(409).json({ success: false, message: 'Complete your active service before accepting another request.' });
    }

    const claimedMechanic = await Mechanic.findOneAndUpdate(
      {
        userId: req.user._id,
        isAvailable: true,
        $or: [{ availabilityStatus: 'online' }, { availabilityStatus: { $exists: false } }]
      },
      { $set: { isAvailable: false, availabilityStatus: 'busy' } },
      { new: true }
    );
    if (!claimedMechanic) {
      return res.status(409).json({ success: false, message: 'You are offline or already handling another request.' });
    }

    // ATOMIC UPDATE: Only update if status is still 'pending'
    const request = await Request.findByIdAndUpdate(
      {
        _id: req.params.id,
        status: 'pending'  // CONDITION: Only accept if still pending
      },
      {
        $set: {
          mechanicId: req.user._id,
          status: 'accepted',
          mechanicLocation: {
            lat: mechanic.location.coordinates[1],
            lng: mechanic.location.coordinates[0]
          },
          estimatedArrival: 15
        }
      },
      { new: true, runValidators: true }
    );

    // If request is null, it means status was NOT pending (another mechanic already accepted)
    if (!request) {
      await Mechanic.findOneAndUpdate({ userId: req.user._id, availabilityStatus: 'busy' }, { $set: { isAvailable: true, availabilityStatus: 'online' } });
      return res.status(409).json({
        success: false,
        message: 'This request has already been accepted by another mechanic.'
      });
    }

    // Notify customer via Socket.IO using room-based routing
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${request.customerId}`).emit('mechanic-assigned', {
        requestId: request._id,
        request,
        mechanic: {
          _id: req.user._id,
          name: req.user.name,
          phone: req.user.phone,
          shopName: mechanic.shopName,
          rating: mechanic.rating,
          location: request.mechanicLocation
        }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Request accepted successfully.',
      data: { request }
    });
  } catch (error) {
    console.error('Accept request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error accepting request.'
    });
  }
};

exports.calculatePricing = async (req, res) => {
  try {
    const { serviceName, issueType, distanceKm, partsCost, isEmergency } = req.body || {};

    validatePricingPayload({ serviceName, issueType, distanceKm, partsCost, isEmergency });

    const breakdown = calculateDynamicPrice({
      serviceName,
      issueType,
      distanceKm,
      partsCost,
      isEmergency: Boolean(isEmergency)
    });

    res.status(200).json({
      success: true,
      data: breakdown
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || 'Unable to calculate pricing.'
    });
  }
};

// @desc    Update request status
// @route   PUT /api/request/status/:id
// @access  Private
exports.updateStatus = async (req, res) => {
  try {
    const { status, source } = req.body;
    const validStatuses = ['arriving', 'in-progress', 'completed', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    let request = await Request.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found.'
      });
    }

    if (req.user.role === 'mechanic' && String(request.mechanicId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this service.' });
    }
    if (req.user.role === 'customer' && String(request.customerId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You do not own this service.' });
    }
    if (req.user.role === 'customer' && status !== 'cancelled') {
      return res.status(403).json({ success: false, message: 'Customers cannot update this service status.' });
    }
    if (status === 'completed' && req.user.role !== 'mechanic') {
      return res.status(403).json({ success: false, message: 'Only the assigned mechanic can complete the service.' });
    }

    const wasInProgress = request.status === 'in-progress';
    const wasPaid = request.status === 'paid' && request.payment?.status === 'paid';
    console.log(`[REQUEST STATUS] requestId=${request._id} current=${request.status} requested=${status} payment=${request.payment?.status || 'none'} mechanicId=${request.mechanicId} customerId=${request.customerId} source=${source || 'unknown'}`);
    if (status === 'completed' && wasPaid) {
      const completedRequest = await Request.findOneAndUpdate(
        { _id: request._id, mechanicId: req.user._id, status: 'paid', 'payment.status': 'paid' },
        { $set: { status: 'completed', completedAt: new Date() } },
        { new: true, runValidators: true }
      );
      if (!completedRequest) {
        return res.status(409).json({ success: false, message: 'Payment status changed. Please refresh and try again.' });
      }
      request = completedRequest;
    }
    const nextStatus = status === 'completed' && wasInProgress ? 'payment_pending' : status;

    if (!wasPaid) request.status = nextStatus;

    if (status === 'completed' && wasInProgress) {
      request.completedAt = new Date();
      // Increment mechanic's total jobs
      await Mechanic.findOneAndUpdate(
        { userId: request.mechanicId },
        { $inc: { totalJobs: 1 } }
      );
      try {
        // Create a Razorpay order for the service charge
        const razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET
        });

        const amountRupees = request.amount || 500; // preserve the locked amount for payment
        const amountPaise = Math.round(amountRupees * 100);

        const options = {
          amount: amountPaise,
          currency: 'INR',
          receipt: `req_${request._id}`,
          notes: { requestId: String(request._id) }
        };

        const order = await razorpay.orders.create(options);

        request.payment = {
          orderId: order.id,
          amount: order.amount,
          status: 'created'
        };
      } catch (err) {
        console.error('Razorpay order creation failed:', err);
      }
    }

    if (!wasPaid) await request.save();
    if (request.status === 'cancelled') {
      await Mechanic.findOneAndUpdate({ userId: request.mechanicId }, { $set: { isAvailable: true, availabilityStatus: 'online' } });
    }
    if (request.status === 'completed') {
      await Mechanic.findOneAndUpdate({ userId: request.mechanicId }, { $set: { isAvailable: true, availabilityStatus: 'online' } });
    }

    // Notify both parties via Socket.IO using room-based routing
    const io = req.app.get('io');
    if (io) {
      const statusUpdate = {
        requestId: request._id,
        status: request.status
      };
      
      // Notify customer
      // If completed, include payment/order info for client to trigger checkout
      if (request.status === 'payment_pending' && request.payment && request.payment.orderId) {
        io.to(`user:${request.customerId}`).emit('request-status-update', {
          ...statusUpdate,
          payment: {
            orderId: request.payment.orderId,
            amount: request.payment.amount,
            currency: 'INR'
          },
          razorpayKey: process.env.RAZORPAY_KEY_ID || null
        });
      } else {
        io.to(`user:${request.customerId}`).emit('request-status-update', statusUpdate);
      }
      
      // Notify mechanic
      if (request.mechanicId) {
        io.to(`user:${request.mechanicId}`).emit('request-status-update', statusUpdate);
      }
    }

    res.status(200).json({
      success: true,
      message: `Request status updated to '${nextStatus}'.`,
      data: { request }
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating status.'
    });
  }
};

// @desc Verify Razorpay payment signature and record payment
// @route POST /api/request/payment/verify
// @access Public (signature verification prevents tampering)
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, requestId } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !requestId) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }

    const generated_signature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generated_signature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Invalid signature.' });
    }

    const request = await Request.findOne({ _id: requestId, 'payment.orderId': razorpay_order_id });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    if (request.payment?.status === 'paid' || request.status === 'paid') {
      return res.status(200).json({ success: true, message: 'Payment already recorded.', data: { request } });
    }
    if (request.status !== 'payment_pending') {
      return res.status(409).json({ success: false, message: 'Request is not awaiting payment.' });
    }

    const paidRequest = await Request.findOneAndUpdate(
      { _id: requestId, status: 'payment_pending', 'payment.status': { $ne: 'paid' } },
      { $set: { status: 'paid', 'payment.paymentId': razorpay_payment_id, 'payment.signature': razorpay_signature, 'payment.method': 'ONLINE', 'payment.paidAt': new Date(), 'payment.status': 'paid' } },
      { new: true, runValidators: true }
    );
    if (!paidRequest) {
      const currentRequest = await Request.findById(requestId);
      return res.status(200).json({ success: true, message: 'Payment already recorded.', data: { request: currentRequest } });
    }

    await Mechanic.findOneAndUpdate({ userId: paidRequest.mechanicId }, { $set: { isAvailable: true, availabilityStatus: 'online' } });

    // Notify customer and mechanic about successful payment
    const io = req.app.get('io');
    if (io) {
      const payment = { requestId: paidRequest._id, status: 'paid', method: 'ONLINE' };
      io.to(`user:${paidRequest.customerId}`).emit('payment-success', { ...payment, request: paidRequest });
      if (paidRequest.mechanicId) io.to(`user:${paidRequest.mechanicId}`).emit('payment-success', { ...payment, request: paidRequest });
    }

    res.status(200).json({ success: true, message: 'Payment verified and recorded.', data: { request: paidRequest } });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ success: false, message: 'Server error verifying payment.' });
  }
};

// @desc Confirm cash payment for an assigned service
// @route POST /api/request/payment/cash/:id
// @access Private (assigned mechanic only)
exports.confirmCashPayment = async (req, res) => {
  try {
    const paidRequest = await Request.findOneAndUpdate(
      { _id: req.params.id, mechanicId: req.user._id, status: 'payment_pending', 'payment.status': { $ne: 'paid' } },
      { $set: { status: 'paid', 'payment.method': 'CASH', 'payment.paidAt': new Date(), 'payment.paidBy': req.user._id, 'payment.status': 'paid' } },
      { new: true, runValidators: true }
    );
    if (!paidRequest) {
      const existing = await Request.findOne({ _id: req.params.id, mechanicId: req.user._id });
      if (existing?.payment?.status === 'paid') return res.status(200).json({ success: true, message: 'Payment already recorded.', data: { request: existing } });
      return res.status(409).json({ success: false, message: 'Service is not awaiting payment.' });
    }

    await Mechanic.findOneAndUpdate({ userId: paidRequest.mechanicId }, { $set: { isAvailable: true, availabilityStatus: 'online' } });

    const io = req.app.get('io');
    if (io) {
      const payment = { requestId: paidRequest._id, status: 'paid', method: 'CASH' };
      io.to(`user:${paidRequest.customerId}`).emit('payment-success', { ...payment, request: paidRequest });
      io.to(`user:${paidRequest.mechanicId}`).emit('payment-success', { ...payment, request: paidRequest });
    }
    return res.status(200).json({ success: true, message: 'Cash payment confirmed.', data: { request: paidRequest } });
  } catch (error) {
    console.error('Cash payment error:', error);
    return res.status(500).json({ success: false, message: 'Server error confirming cash payment.' });
  }
};

// @desc Publicly return minimal payment info for a request (used by hosted checkout page)
// @route GET /api/request/public/:id
// @access Public
exports.getPublicRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });

    res.status(200).json({
      success: true,
      data: {
        requestId: request._id,
        orderId: request.payment?.orderId || null,
        amount: request.payment?.amount || (request.amount ? Math.round(request.amount * 100) : null),
        razorpayKey: process.env.RAZORPAY_KEY_ID || null
      }
    });
  } catch (error) {
    console.error('Get public request error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get request by ID
// @route   GET /api/request/:id
// @access  Private
exports.getRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id)
      .populate('customerId', 'name phone')
      .populate('mechanicId', 'name phone');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found.'
      });
    }

    res.status(200).json({
      success: true,
      data: { request }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error.'
    });
  }
};

// @desc    Get active request for current user
// @route   GET /api/request/active/me
// @access  Private
exports.getActiveRequest = async (req, res) => {
  try {
    const query = req.user.role === 'customer'
      ? { customerId: req.user._id, status: { $in: ['pending', 'accepted', 'arriving', 'in-progress', 'payment_pending'] } }
      : { mechanicId: req.user._id, status: { $in: ['pending', 'accepted', 'arriving', 'in-progress', 'payment_pending', 'paid'] } };

    // Include 'completed' in search so that customers who have completed service
    // but pending payment get redirected to payment flow instead of home.
    let request = await Request.findOne({
      ...query
    })
      .populate('customerId', 'name phone')
      .populate('mechanicId', 'name phone');

    res.status(200).json({
      success: true,
      data: { request }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error.'
    });
  }
};
