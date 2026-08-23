const Mechanic = require('../models/Mechanic');
const User = require('../models/User');
const Review = require('../models/Review');
const Request = require('../models/Request');

const normalizeServices = (services = []) => services.map(service => typeof service === 'string'
  ? { name: service, price: 0 }
  : { name: String(service.name || '').trim(), price: Number(service.price) || 0 });

const distanceInKm = (fromLat, fromLng, toLat, toLng) => {
  const radians = value => value * Math.PI / 180;
  const dLat = radians(toLat - fromLat);
  const dLng = radians(toLng - fromLng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(fromLat)) * Math.cos(radians(toLat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const requestDistance = (mechanic, request) => {
  const coordinates = mechanic.location?.coordinates || [];
  if (coordinates.length !== 2 || !request.customerLocation) return null;
  return Number(distanceInKm(coordinates[1], coordinates[0], request.customerLocation.lat, request.customerLocation.lng).toFixed(1));
};

// @desc    Update mechanic location
// @route   PUT /api/mechanic/location
// @access  Private (mechanic only)
exports.updateLocation = async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required.'
      });
    }

    const mechanic = await Mechanic.findOneAndUpdate(
      { userId: req.user._id },
      {
        location: {
          type: 'Point',
          coordinates: [longitude, latitude] // GeoJSON: [lng, lat]
        }
      },
      { new: true }
    );

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Location updated.',
      data: { mechanic }
    });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating location.'
    });
  }
};

// @desc    Toggle mechanic availability
// @route   PUT /api/mechanic/availability
// @access  Private (mechanic only)
exports.toggleAvailability = async (req, res) => {
  try {
    const { isAvailable, availabilityStatus } = req.body;
    const nextStatus = availabilityStatus || (isAvailable ? 'online' : 'offline');
    if (!['online', 'busy', 'offline'].includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid availability status.' });
    }

    const mechanic = await Mechanic.findOneAndUpdate(
      { userId: req.user._id },
      { isAvailable: nextStatus !== 'offline', availabilityStatus: nextStatus },
      { new: true }
    );

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found.'
      });
    }

    res.status(200).json({
      success: true,
      message: `Availability set to ${nextStatus}.`,
      data: { mechanic }
    });
  } catch (error) {
    console.error('Toggle availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error toggling availability.'
    });
  }
};

// @desc    Get nearby available mechanics
// @route   GET /api/mechanic/nearby
// @access  Private
exports.getNearbyMechanics = async (req, res) => {
  try {
    const { latitude, longitude, maxDistance } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required.'
      });
    }

    const maxDist = parseInt(maxDistance) || 10000; // Default 10km in meters

    const mechanics = await Mechanic.find({
      isAvailable: true,
      location: {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: maxDist
        }
      }
    }).populate('userId', 'name phone');

    res.status(200).json({
      success: true,
      count: mechanics.length,
      data: { mechanics }
    });
  } catch (error) {
    console.error('Nearby mechanics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error finding nearby mechanics.'
    });
  }
};

// @desc    Get mechanic profile
// @route   GET /api/mechanic/profile
// @access  Private (mechanic only)
exports.getProfile = async (req, res) => {
  try {
    const mechanic = await Mechanic.findOne({ userId: req.user._id })
      .populate('userId', 'name phone');

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found.'
      });
    }

    res.status(200).json({
      success: true,
      data: { mechanic }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error.'
    });
  }
};

// @desc    Get mechanic home dashboard data
// @route   GET /api/mechanic/dashboard
// @access  Private (mechanic only)
exports.getDashboard = async (req, res) => {
  try {
    const mechanic = await Mechanic.findOne({ userId: req.user._id }).populate('userId', 'name phone');
    if (!mechanic) return res.status(404).json({ success: false, message: 'Mechanic profile not found.' });

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const active = await Request.findOne({ mechanicId: req.user._id, status: { $in: ['accepted', 'arriving', 'in-progress', 'payment_pending', 'paid'] } }).populate('customerId', 'name phone');
    if (active) active._doc.distanceKm = requestDistance(mechanic, active);
    const todayRequests = await Request.find({ mechanicId: req.user._id, $or: [{ completedAt: { $gte: startOfDay } }, { 'payment.paidAt': { $gte: startOfDay } }] }).select('amount payment completedAt status');
    const pendingRequests = await Request.find({ status: 'pending' }).sort({ createdAt: -1 }).limit(30).populate('customerId', 'name');
    const nearbyRequests = pendingRequests.map(request => ({
      _id: request._id,
      customerId: request.customerId,
      vehicleType: request.vehicleType,
      issueType: request.issueType,
      description: request.description,
      customerLocation: request.customerLocation,
      amount: request.amount,
      createdAt: request.createdAt,
      distanceKm: requestDistance(mechanic, request)
    })).filter(request => request.distanceKm === null || request.distanceKm <= 10);

    res.status(200).json({
      success: true,
      data: {
        mechanic,
        activeRequest: active,
        pendingRequests: nearbyRequests,
        summary: {
          jobsCompletedToday: todayRequests.filter(request => request.completedAt || ['paid', 'completed'].includes(request.status)).length,
          earningsToday: todayRequests.filter(request => request.payment?.status === 'paid').reduce((total, request) => total + Number(request.amount || 0), 0),
          rating: mechanic.rating,
          totalJobs: mechanic.totalJobs,
          averageResponseTime: mechanic.averageResponseTime
        }
      }
    });
  } catch (error) {
    console.error('Mechanic dashboard error:', error);
    res.status(500).json({ success: false, message: 'Server error loading dashboard.' });
  }
};

// @desc    Get mechanic job history
// @route   GET /api/mechanic/jobs
// @access  Private (mechanic only)
exports.getJobs = async (req, res) => {
  try {
    const status = req.query.status;
    const activeStatuses = ['accepted', 'arriving', 'in-progress', 'payment_pending', 'paid'];
    const validStatuses = ['all', 'active', 'completed', 'cancelled'];
    if (status && !validStatuses.includes(status)) return res.status(400).json({ success: false, message: 'Invalid job filter.' });

    const jobs = await Request.find({
      mechanicId: req.user._id,
      ...(status === 'active' ? { status: { $in: activeStatuses } } : status && status !== 'all' ? { status } : {})
    }).sort({ createdAt: -1 }).populate('customerId', 'name phone');
    const allJobs = await Request.find({ mechanicId: req.user._id }).select('status amount payment');
    const summary = {
      total: allJobs.length,
      active: allJobs.filter(job => activeStatuses.includes(job.status)).length,
      completed: allJobs.filter(job => job.status === 'completed').length,
      cancelled: allJobs.filter(job => job.status === 'cancelled').length,
      earnings: allJobs.filter(job => job.payment?.status === 'paid').reduce((total, job) => total + Number(job.amount || 0), 0)
    };
    res.status(200).json({ success: true, data: { jobs, summary } });
  } catch (error) {
    console.error('Mechanic jobs error:', error);
    res.status(500).json({ success: false, message: 'Server error loading jobs.' });
  }
};

// @desc    Get confirmed mechanic earnings
// @route   GET /api/mechanic/earnings
// @access  Private (mechanic only)
exports.getEarnings = async (req, res) => {
  try {
    const transactions = await Request.find({ mechanicId: req.user._id, 'payment.status': 'paid' })
      .sort({ 'payment.paidAt': -1 }).populate('customerId', 'name');
    const now = new Date();
    const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(startOfDay); startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const paidAt = transaction => new Date(transaction.payment?.paidAt || transaction.updatedAt);
    const amount = transaction => Number(transaction.amount || 0);
    const sumSince = date => transactions.filter(transaction => paidAt(transaction) >= date).reduce((total, transaction) => total + amount(transaction), 0);
    const chart = { week: {}, month: {}, year: {} };
    transactions.forEach(transaction => {
      const date = paidAt(transaction);
      const day = date.toISOString().slice(0, 10);
      const month = date.toISOString().slice(0, 7);
      const year = String(date.getFullYear());
      chart.week[day] = (chart.week[day] || 0) + amount(transaction);
      chart.month[month] = (chart.month[month] || 0) + amount(transaction);
      chart.year[year] = (chart.year[year] || 0) + amount(transaction);
    });
    res.status(200).json({ success: true, data: {
      overview: { total: sumSince(new Date(0)), today: sumSince(startOfDay), week: sumSince(startOfWeek), month: sumSince(startOfMonth) },
      breakdown: { online: transactions.filter(transaction => transaction.payment.method === 'ONLINE').reduce((total, transaction) => total + amount(transaction), 0), cash: transactions.filter(transaction => transaction.payment.method === 'CASH').reduce((total, transaction) => total + amount(transaction), 0) },
      chart,
      transactions: transactions.slice(0, 30)
    } });
  } catch (error) {
    console.error('Mechanic earnings error:', error);
    res.status(500).json({ success: false, message: 'Server error loading earnings.' });
  }
};

// @desc    Get a customer-readable mechanic profile
// @route   GET /api/mechanic/:id
// @access  Private
exports.getCustomerProfile = async (req, res) => {
  try {
    const mechanic = await Mechanic.findOne({ userId: req.params.id }).populate('userId', 'name phone');
    if (!mechanic) return res.status(404).json({ success: false, message: 'Mechanic profile not found.' });
    const reviews = await Review.find({ mechanicId: req.params.id })
      .sort({ createdAt: -1 }).limit(20).populate('customerId', 'name');
    const isVisible = mechanic.availabilityStatus !== 'offline' || mechanic.isAvailable;
    const profile = mechanic.toObject();
    if (!isVisible) profile.location = null;
    else if (profile.location?.coordinates?.length === 2) {
      profile.location.coordinates = profile.location.coordinates.map(value => Math.round(value * 1000) / 1000);
    }
    const lat = Number(req.query.latitude);
    const lng = Number(req.query.longitude);
    if (isVisible && Number.isFinite(lat) && Number.isFinite(lng) && mechanic.location.coordinates.length === 2) {
      profile.distanceKm = Number(distanceInKm(lat, lng, mechanic.location.coordinates[1], mechanic.location.coordinates[0]).toFixed(1));
      profile.estimatedArrival = Math.max(5, Math.round(profile.distanceKm * 4));
    }
    res.status(200).json({ success: true, data: { mechanic: profile, reviews } });
  } catch (error) {
    console.error('Customer mechanic profile error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Add a review for a completed mechanic job
// @route   POST /api/mechanic/:id/reviews
// @access  Private (customer only)
exports.createReview = async (req, res) => {
  try {
    const { requestId, rating, comment } = req.body;
    const Request = require('../models/Request');
    const request = await Request.findOne({ _id: requestId, customerId: req.user._id, mechanicId: req.params.id, status: { $in: ['paid', 'completed'] } });
    if (!request) return res.status(403).json({ success: false, message: 'You can only review your completed mechanic jobs.' });
    const review = await Review.create({ mechanicId: req.params.id, customerId: req.user._id, requestId, rating, comment: comment || '' });
    const mechanic = await Mechanic.findOne({ userId: req.params.id });
    const totalReviews = (mechanic.totalReviews || 0) + 1;
    mechanic.rating = ((mechanic.rating || 0) * (totalReviews - 1) + Number(rating)) / totalReviews;
    mechanic.totalReviews = totalReviews;
    await mechanic.save();
    res.status(201).json({ success: true, message: 'Review submitted.', data: { review } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'This job has already been reviewed.' });
    res.status(400).json({ success: false, message: error.message || 'Unable to submit review.' });
  }
};

// @desc    Update mechanic profile and services
// @route   PUT /api/mechanic/profile
// @access  Private (mechanic only)
exports.updateProfile = async (req, res) => {
  try {
    const { name, shopName, profilePhoto, bio, experience, specializations, vehicleTypes, languages, services, workingHours, serviceArea } = req.body;
    const updates = {};

    if (shopName !== undefined) updates.shopName = String(shopName).trim();
    if (profilePhoto !== undefined) updates.profilePhoto = String(profilePhoto).trim();
    if (bio !== undefined) updates.bio = String(bio).trim();
    if (experience !== undefined) updates.experience = Number(experience);
    if (specializations !== undefined) updates.specializations = specializations.map(value => String(value).trim()).filter(Boolean);
    if (vehicleTypes !== undefined) updates.vehicleTypes = vehicleTypes;
    if (languages !== undefined) updates.languages = languages.map(value => String(value).trim()).filter(Boolean);
    if (serviceArea !== undefined) updates.serviceArea = String(serviceArea).trim();
    if (services !== undefined) {
      const normalizedServices = normalizeServices(services);
      if (!Array.isArray(services) || services.length === 0 || normalizedServices.some(service => !service.name || Number.isNaN(Number(service.price)) || Number(service.price) < 0)) {
        return res.status(400).json({ success: false, message: 'Add at least one service with a valid price.' });
      }
      updates.services = normalizedServices;
    }
    if (workingHours !== undefined) {
      if (!workingHours.start || !workingHours.end) {
        return res.status(400).json({ success: false, message: 'Working hours must include a start and end time.' });
      }
      updates.workingHours = workingHours;
    }

    const mechanic = await Mechanic.findOneAndUpdate(
      { userId: req.user._id },
      updates,
      { new: true, runValidators: true }
    );
    if (!mechanic) return res.status(404).json({ success: false, message: 'Mechanic profile not found.' });
    const user = name !== undefined
      ? await User.findByIdAndUpdate(req.user._id, { name: String(name).trim() }, { new: true, runValidators: true })
      : req.user;
    res.status(200).json({ success: true, message: 'Mechanic profile updated.', data: { user: { _id: user._id, name: user.name, phone: user.phone, role: user.role }, mechanic } });
  } catch (error) {
    console.error('Update mechanic profile error:', error);
    res.status(400).json({ success: false, message: error.message || 'Invalid mechanic profile data.' });
  }
};
