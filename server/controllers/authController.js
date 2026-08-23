const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, phone, password, role } = req.body;

    // Validation
    if (!name || !phone || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, phone, password, and role.'
      });
    }

    if (!['customer', 'mechanic'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be either customer or mechanic.'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this phone number already exists.'
      });
    }

    // Create user
    const user = await User.create({ name, phone, password, role });

    // If mechanic, create mechanic profile
    let mechanicProfile = null;
    if (role === 'mechanic') {
      mechanicProfile = await Mechanic.create({
        userId: user._id,
        shopName: req.body.shopName || `${name}'s Garage`,
        services: req.body.services || [
          { name: 'General Repair', price: 500 },
          { name: 'Tyre Puncture', price: 250 },
          { name: 'Battery Jump Start', price: 300 }
        ]
      });
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          addresses: user.addresses,
          emergencyContact: user.emergencyContact
        },
        token,
        mechanicProfile
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration.'
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide phone and password.'
      });
    }

    // Find user with password
    const user = await User.findOne({ phone }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid phone number or password.'
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid phone number or password.'
      });
    }

    const token = generateToken(user._id);

    // Get mechanic profile if applicable
    let mechanicProfile = null;
    if (user.role === 'mechanic') {
      mechanicProfile = await Mechanic.findOne({ userId: user._id });
    }

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          addresses: user.addresses,
          emergencyContact: user.emergencyContact
        },
        mechanicProfile,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login.'
    });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = req.user;
    let mechanicProfile = null;

    if (user.role === 'mechanic') {
      mechanicProfile = await Mechanic.findOne({ userId: user._id });
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          addresses: user.addresses,
          emergencyContact: user.emergencyContact
        },
        mechanicProfile
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error.'
    });
  }
};

// @desc    Update current customer profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, addresses, emergencyContact } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 50) {
        return res.status(400).json({ success: false, message: 'Name must be between 2 and 50 characters.' });
      }
      updates.name = name.trim();
    }
    if (addresses !== undefined) updates.addresses = addresses;
    if (emergencyContact !== undefined) updates.emergencyContact = emergencyContact;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.status(200).json({
      success: true,
      message: 'Profile updated.',
      data: { user: { _id: user._id, name: user.name, phone: user.phone, role: user.role, addresses: user.addresses, emergencyContact: user.emergencyContact } }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(400).json({ success: false, message: error.message || 'Invalid profile data.' });
  }
};
