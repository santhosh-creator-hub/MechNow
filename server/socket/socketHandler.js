const jwt = require('jsonwebtoken');
const Mechanic = require('../models/Mechanic');

const setupSocket = (io) => {
  // Authentication middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} | User: ${socket.userId}`);

    // Join user's personal room for targeted messaging
    socket.join(`user:${socket.userId}`);
    console.log(`📍 User ${socket.userId} joined room user:${socket.userId}`);

    // Mechanic: Register socket ID for push notifications
    socket.on('mechanic-online', async (data) => {
      try {
        const mechanic = await Mechanic.findOneAndUpdate(
          { userId: socket.userId },
          { socketId: socket.id, isAvailable: true },
          { new: true }
        );
        console.log(`🔧 Mechanic online: ${socket.userId} | Socket: ${socket.id}`);
      } catch (error) {
        console.error('Mechanic online error:', error);
      }
    });

    // Mechanic: Update live location
    socket.on('update-location', async (data) => {
      try {
        const { latitude, longitude, requestId } = data;

        // Update mechanic location in DB
        const mechanic = await Mechanic.findOneAndUpdate(
          { userId: socket.userId },
          {
            location: {
              type: 'Point',
              coordinates: [longitude, latitude]
            }
          },
          { new: true }
        );

        // If there's an active request, broadcast location to customer using room
        if (requestId) {
          const Request = require('../models/Request');
          const request = await Request.findById(requestId);
          if (request && request.customerId) {
            // Emit to customer's room instead of using toString()
            io.to(`user:${request.customerId}`).emit('mechanic-location-update', {
              requestId,
              location: { lat: latitude, lng: longitude }
            });
          }
        }
      } catch (error) {
        console.error('Location update error:', error);
      }
    });

    // Customer: Request mechanic (DEPRECATED - backend already broadcasts in createRequest)
    // Kept for backward compatibility, but can be removed
    socket.on('request-mechanic', async (data) => {
      try {
        const { requestId, customerLocation } = data;
        
        // Find nearby available mechanics
        const nearbyMechanics = await Mechanic.find({
          isAvailable: true,
          location: {
            $nearSphere: {
              $geometry: {
                type: 'Point',
                coordinates: [customerLocation.lng, customerLocation.lat]
              },
              $maxDistance: 10000
            }
          }
        });

        // Emit to each mechanic's room instead of socketId
        nearbyMechanics.forEach(mechanic => {
          io.to(`user:${mechanic.userId}`).emit('new-request', {
            requestId,
            customerLocation,
            vehicleType: data.vehicleType,
            issueType: data.issueType
          });
        });

        console.log(`📡 Request ${requestId} broadcast to ${nearbyMechanics.length} mechanics`);
      } catch (error) {
        console.error('Request mechanic error:', error);
      }
    });

    // Mechanic: Accept request (accept-request socket event is now handled by HTTP PUT in controllers)
    socket.on('accept-request', async (data) => {
      try {
        const { requestId, customerId } = data;
        
        // Notify customer via room
        io.to(`user:${customerId}`).emit('mechanic-assigned', {
          requestId,
          mechanicId: socket.userId
        });

        console.log(`✅ Mechanic ${socket.userId} accepted request ${requestId}`);
      } catch (error) {
        console.error('Accept request error:', error);
      }
    });

    // Service completed
    socket.on('service-completed', async (data) => {
      try {
        const { requestId, customerId } = data;
        
        // Notify customer via room
        io.to(`user:${customerId}`).emit('service-completed', {
          requestId
        });

        console.log(`🏁 Service completed: ${requestId}`);
      } catch (error) {
        console.error('Service completed error:', error);
      }
    });

    // Disconnect - cleanup and notify customers of mechanic unavailability
    socket.on('disconnect', async () => {
      try {
        console.log(`❌ Socket disconnected: ${socket.id} | User: ${socket.userId}`);

        // Find and update mechanic
        const mechanic = await Mechanic.findOneAndUpdate(
          { userId: socket.userId },
          { socketId: null, isAvailable: false },
          { new: true }
        );

        // If mechanic had an active request, notify customer of disconnection
        if (mechanic) {
          const Request = require('../models/Request');
          const activeRequest = await Request.findOne({
            mechanicId: socket.userId,
            status: { $in: ['accepted', 'arriving', 'in-progress'] }
          });

          if (activeRequest) {
            // Notify customer that mechanic disconnected
            io.to(`user:${activeRequest.customerId}`).emit('mechanic-disconnected', {
              requestId: activeRequest._id,
              message: 'Mechanic lost connection. Reassigning...',
              timestamp: new Date()
            });

            console.log(`⚠️  Mechanic ${socket.userId} disconnected with active request ${activeRequest._id}`);
          }
        }
      } catch (error) {
        console.error('Disconnect error:', error);
      }
    });
  });
};

module.exports = setupSocket;
