const express = require('express');
const router = express.Router();
const {
  updateLocation,
  toggleAvailability,
  getNearbyMechanics,
  getProfile,
  getDashboard,
  updateProfile,
  getCustomerProfile,
  createReview,
  getJobs,
  getEarnings
} = require('../controllers/mechanicController');
const { auth, authorize } = require('../middleware/auth');

router.put('/location', auth, authorize('mechanic'), updateLocation);
router.put('/availability', auth, authorize('mechanic'), toggleAvailability);
router.get('/nearby', auth, getNearbyMechanics);
router.get('/profile', auth, authorize('mechanic'), getProfile);
router.get('/dashboard', auth, authorize('mechanic'), getDashboard);
router.get('/jobs', auth, authorize('mechanic'), getJobs);
router.get('/earnings', auth, authorize('mechanic'), getEarnings);
router.put('/profile', auth, authorize('mechanic'), updateProfile);
router.post('/:id/reviews', auth, authorize('customer'), createReview);
router.get('/:id', auth, getCustomerProfile);

module.exports = router;
