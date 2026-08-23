const express = require('express');
const router = express.Router();
const {
  createRequest,
  acceptRequest,
  updateStatus,
  getRequest,
  getActiveRequest,
  calculatePricing,
  verifyPayment,
  confirmCashPayment,
  getPublicRequest
} = require('../controllers/requestController');
const { auth, authorize } = require('../middleware/auth');

router.post('/create', auth, authorize('customer'), createRequest);
router.post('/pricing/calculate', auth, authorize('customer'), calculatePricing);
router.put('/accept/:id', auth, authorize('mechanic'), acceptRequest);
router.put('/status/:id', auth, updateStatus);
router.get('/active/me', auth, getActiveRequest);
router.get('/:id', auth, getRequest);
// Payment verification (public endpoint - verifies signature server-side)
router.post('/payment/verify', verifyPayment);
router.post('/payment/cash/:id', auth, authorize('mechanic'), confirmCashPayment);
// Public minimal request info used by hosted checkout
router.get('/public/:id', getPublicRequest);

module.exports = router;
