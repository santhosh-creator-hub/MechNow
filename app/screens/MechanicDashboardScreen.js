import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, StatusBar, Platform, Linking, ActivityIndicator, Image } from 'react-native';
import UniversalMap, { UniversalMarker } from '../components/UniversalMap';
import * as Location from 'expo-location';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { mechanicAPI, requestAPI } from '../services/api';
import socketService from '../services/socket';
import Button from '../components/Button';
import { showAlert } from '../utils/alert';
import RequestPopup from '../components/RequestPopup';
import CONFIG from '../utils/config';
import MechanicBottomNav from '../components/MechanicBottomNav';

const MechanicDashboardScreen = ({ navigation }) => {
  const { user, mechanicProfile } = useAuth();
  const mapRef = useRef(null);
  const locationWatcher = useRef(null);
  const [isOnline, setIsOnline] = useState(mechanicProfile?.isAvailable || false);
  const [availabilityStatus, setAvailabilityStatus] = useState(mechanicProfile?.availabilityStatus || (mechanicProfile?.isAvailable ? 'online' : 'offline'));
  const [location, setLocation] = useState(null);
  const [incomingRequest, setIncomingRequest] = useState(null);
  const [showPopup, setShowPopup] = useState(false);
  const [activeRequest, setActiveRequest] = useState(null);
  const [acceptLoading, setAcceptLoading] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    initLocation();
    checkActiveRequest();
    loadDashboard();
    setupSocketListeners();
    if (mechanicProfile?.isAvailable) {
      socketService.goOnline();
      startLocationWatch().catch(() => {});
    }
    return () => {
      if (locationWatcher.current) locationWatcher.current.remove();
      cleanupSocketListeners();
    };
  }, []);

  const loadDashboard = async () => {
    try {
      setLoadError('');
      const response = await mechanicAPI.getDashboard();
      if (response.success) {
        setPendingRequests(response.data.pendingRequests || []);
        setSummary(response.data.summary);
        if (!activeRequest && response.data.activeRequest) setActiveRequest(response.data.activeRequest);
        setIsOnline(response.data.mechanic.availabilityStatus !== 'offline' && response.data.mechanic.isAvailable);
        setAvailabilityStatus(response.data.mechanic.availabilityStatus || (response.data.mechanic.isAvailable ? 'online' : 'offline'));
      }
    } catch (error) {
      setLoadError(error.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const initLocation = async () => {
    const onSuccess = (coords) => {
      setLocation(coords);
      mapRef.current?.animateToRegion({
        latitude: coords.latitude, longitude: coords.longitude,
        latitudeDelta: 0.01, longitudeDelta: 0.01,
      }, 1000);
    };

    if (Platform.OS === 'web') {
      if (!navigator.geolocation) return setLocation(CONFIG.DEFAULT_REGION);
      navigator.geolocation.getCurrentPosition(
        (pos) => onSuccess({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        (err) => {
          console.log('Web location error, using fallback:', err);
          setLocation(CONFIG.DEFAULT_REGION);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          showAlert('Permission Required', 'Location permission is needed.');
          setLocation(CONFIG.DEFAULT_REGION);
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        onSuccess(loc.coords);
      } catch (e) {
        console.log('Location error, using fallback:', e);
        setLocation(CONFIG.DEFAULT_REGION);
      }
    }
  };

  const checkActiveRequest = async () => {
    try {
      const res = await requestAPI.getActive();
      if (res.success && res.data.request) setActiveRequest(res.data.request);
    } catch (e) { console.log('No active request'); }
  };

  const setupSocketListeners = () => {
    socketService.on('new-request', handleNewRequest);
    socketService.on('request-status-update', handleStatusUpdate);
    socketService.on('payment-success', handlePaymentSuccess);
  };

  const cleanupSocketListeners = () => {
    socketService.off('new-request', handleNewRequest);
    socketService.off('request-status-update', handleStatusUpdate);
    socketService.off('payment-success', handlePaymentSuccess);
  };

  const handleNewRequest = (data) => {
    setIncomingRequest(data);
    setPendingRequests(current => [{ ...data.request, _id: data.requestId, customerId: data.customerId, customerName: data.customerName, amount: data.amount }, ...current.filter(request => String(request._id) !== String(data.requestId))]);
    setNotificationCount(count => count + 1);
    setShowPopup(true);
  };

  const handleStatusUpdate = (data) => {
    setActiveRequest((current) => current && String(data.requestId) === String(current._id)
      ? (data.status === 'cancelled' ? null : { ...current, status: data.status, payment: data.payment || current.payment })
      : current);
    loadDashboard();
  };

  const handlePaymentSuccess = async (data) => {
    if (data.request) {
      setActiveRequest(current => current && String(data.requestId) === String(current._id) ? data.request : current);
      return;
    }
    try {
      const response = await requestAPI.getById(data.requestId);
      if (response.success && response.data.request) {
        setActiveRequest(current => current && String(data.requestId) === String(current._id) ? response.data.request : current);
      }
    } catch (error) {
      console.error('Unable to reconcile payment state:', error.message);
    }
  };

  const toggleOnline = async (val) => {
    setIsOnline(val);
    try {
      await mechanicAPI.toggleAvailability({ isAvailable: val });
        setAvailabilityStatus(val ? 'online' : 'offline');
      if (val) {
        socketService.goOnline();
        startLocationWatch().catch(() => {});
        const locToSend = location || CONFIG.DEFAULT_REGION;
        await mechanicAPI.updateLocation({ latitude: locToSend.latitude, longitude: locToSend.longitude });
      } else {
        stopLocationWatch();
      }
    } catch (error) {
      showAlert('Error', error.message || 'Failed to update status.');
      setIsOnline(!val);
    }
  };

  const startLocationWatch = async () => {
    locationWatcher.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 50, timeInterval: 10000 },
      (loc) => {
        setLocation(loc.coords);
        socketService.updateLocation(loc.coords.latitude, loc.coords.longitude,
          activeRequest?._id || null);
        mechanicAPI.updateLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude }).catch(() => {});
      }
    );
  };

  const stopLocationWatch = () => {
    if (locationWatcher.current) { locationWatcher.current.remove(); locationWatcher.current = null; }
  };

  const handleAccept = async () => {
    if (!incomingRequest) return;
    setAcceptLoading(true);
    try {
      const reqId = incomingRequest.requestId || incomingRequest.request?._id;
      const res = await requestAPI.accept(reqId);
      if (res.success) {
        const custId = incomingRequest.request?.customerId || incomingRequest.customerId;
        socketService.acceptRequest(reqId, custId);
        setActiveRequest(res.data.request);
        setShowPopup(false);
        setIncomingRequest(null);
      }
    } catch (error) {
      showAlert('Error', error.message || 'Could not accept request.');
    } finally { setAcceptLoading(false); }
  };

  const handleReject = () => {
    if (incomingRequest?.requestId) setPendingRequests(current => current.filter(request => String(request._id) !== String(incomingRequest.requestId)));
    setShowPopup(false);
    setIncomingRequest(null);
  };

  const viewCustomer = request => request?.customerLocation && mapRef.current?.animateToRegion({ latitude: request.customerLocation.lat, longitude: request.customerLocation.lng, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 700);
  const callCustomer = request => request?.customerPhone && Linking.openURL(`tel:${request.customerPhone}`);

  const handleUpdateStatus = async (newStatus) => {
    if (!activeRequest || statusUpdating) return;
    setStatusUpdating(true);
    try {
      const res = await requestAPI.updateStatus(activeRequest._id, { status: newStatus, source: 'mechanic-dashboard' });
      if (res.success) {
        if (newStatus === 'completed' && res.data.request.status === 'payment_pending') {
          const custId = activeRequest.customerId?._id || activeRequest.customerId;
          socketService.serviceCompleted(activeRequest._id, custId);
          setActiveRequest(res.data.request);
          showAlert('Payment Pending', 'Service is complete. Waiting for customer payment.');
        } else if (newStatus === 'completed' && res.data.request.status === 'completed') {
          setActiveRequest(null);
          await loadDashboard();
        } else {
          setActiveRequest({ ...activeRequest, status: newStatus });
        }
      }
    } catch (error) {
      showAlert('Error', error.message || 'Failed to update status.');
    } finally { setStatusUpdating(false); }
  };

  const handleCashPayment = () => {
    if (!activeRequest) return;
    showAlert('Confirm Cash Payment', 'Confirm that the customer paid the service amount in cash?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: async () => {
        try {
          const res = await requestAPI.confirmCashPayment(activeRequest._id);
          if (res.success) setActiveRequest(res.data.request);
        } catch (error) {
          showAlert('Payment Not Confirmed', error.message || 'Unable to confirm cash payment.');
        }
      } }
    ]);
  };

  const getStatusActions = () => {
    if (!activeRequest) return null;
    if (activeRequest.status === 'payment_pending') return (
      <View>
        <Text style={s.paymentWaiting}>⏳ Waiting for Customer Payment</Text>
        <Text style={s.paymentStatus}>Payment Status: PENDING</Text>
        <Button title="Paid in Cash" onPress={handleCashPayment} variant="primary" size="large" />
      </View>
    );
    if (activeRequest.status === 'paid') return (
      <View>
        <Text style={s.paymentReceived}>✅ Payment Received</Text>
        <Text style={s.paymentStatus}>Payment Method: {activeRequest.payment?.method === 'CASH' ? 'Cash' : 'Online'}</Text>
        <Button title={statusUpdating ? 'Completing...' : 'Complete Service'} onPress={() => handleUpdateStatus('completed')} loading={statusUpdating} disabled={statusUpdating} variant="primary" size="large" />
      </View>
    );
    switch (activeRequest.status) {
      case 'accepted':
        return <Button title="🚗  I'm On My Way" onPress={() => handleUpdateStatus('arriving')} variant="primary" size="large" />;
      case 'arriving':
        return <Button title="🔧  Start Working" onPress={() => handleUpdateStatus('in-progress')} variant="secondary" size="large" />;
      case 'in-progress':
        return <Button title="✅  Complete Service" onPress={() => handleUpdateStatus('completed')} variant="primary" size="large" />;
      default: return null;
    }
  };

  return (
    <View style={s.container}>
      <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />

      {/* Map */}
      <UniversalMap ref={mapRef} style={s.map} initialRegion={CONFIG.DEFAULT_REGION} showsUserLocation>
        {location && <UniversalMarker coordinate={{latitude:location.latitude,longitude:location.longitude}}>
          <View style={s.mechMarker}><Text style={{fontSize:16}}>🔧</Text></View>
        </UniversalMarker>}
        {pendingRequests.map(request => request.customerLocation && <UniversalMarker key={String(request._id)} coordinate={{ latitude: request.customerLocation.lat, longitude: request.customerLocation.lng }} />)}
        {activeRequest?.customerLocation && <UniversalMarker coordinate={{ latitude: activeRequest.customerLocation.lat, longitude: activeRequest.customerLocation.lng }} />}
      </UniversalMap>

      {/* Header */}
      <View style={s.header}>
        <View style={s.identityRow}>
          {mechanicProfile?.profilePhoto ? <Image source={{ uri: mechanicProfile.profilePhoto }} style={s.headerAvatar} /> : <View style={s.headerAvatar}><Text>🔧</Text></View>}
          <View>
          <Text style={s.name}>{user?.name || 'Mechanic'}</Text>
          <Text style={s.shop}>{mechanicProfile?.shopName || ''}</Text>
          <Text style={s.headerStats}>{summary?.totalReviews ? `⭐ ${Number(summary.rating || 0).toFixed(1)}` : 'No ratings'} · {summary?.totalJobs || 0} jobs</Text>
          </View>
        </View>
        <View style={s.headerRight}>
          <TouchableOpacity style={s.notificationButton} onPress={() => setNotificationCount(0)}><Text>🔔</Text>{notificationCount > 0 && <Text style={s.notificationCount}>{notificationCount}</Text>}</TouchableOpacity>
          <View style={[s.statusBadge, {backgroundColor: availabilityStatus === 'offline' ? COLORS.dangerLight : availabilityStatus === 'busy' ? COLORS.warningLight : COLORS.successLight}]}>
            <View style={[s.statusDot, {backgroundColor: availabilityStatus === 'offline' ? COLORS.danger : availabilityStatus === 'busy' ? COLORS.warning : COLORS.success}]} />
          <Text
            style={[s.statusLabel, { color: availabilityStatus === 'offline' ? COLORS.danger : availabilityStatus === 'busy' ? COLORS.warning : COLORS.success }]}
          >
            {availabilityStatus === 'busy' ? 'Busy' : availabilityStatus === 'online' ? 'Online' : 'Offline'}
            </Text>
          </View>
          <Switch value={isOnline} onValueChange={toggleOnline}
            trackColor={{false:COLORS.border, true:COLORS.primaryLight}}
            thumbColor={isOnline ? COLORS.primary : '#ccc'} />
        </View>
      </View>

      {/* Bottom Panel */}
      <ScrollView style={s.bottom} contentContainerStyle={s.bottomContent}>
        <View style={s.handle} />
        {loading ? <View style={s.state}><ActivityIndicator color={COLORS.primary} /><Text style={s.idleDesc}>Loading your dashboard...</Text></View> : loadError ? <View style={s.state}><Text style={s.idleTitle}>Dashboard unavailable</Text><Text style={s.idleDesc}>{loadError}</Text><Button title="Retry" onPress={loadDashboard} variant="outline" size="small" /></View> : activeRequest ? (
          <View>
            <Text style={s.activeTitle}>Active Service</Text>
            <View style={s.activeCard}>
              <View style={s.activeRow}><Text style={s.aLabel}>Customer</Text><Text style={s.aValue}>{activeRequest.customerId?.name || 'Customer'}</Text></View>
              <View style={s.divider} />
              <View style={s.activeRow}><Text style={s.aLabel}>Issue</Text><Text style={[s.aValue,{color:COLORS.primary}]}>{activeRequest.issueType}</Text></View>
              <View style={s.divider} />
              <View style={s.activeRow}><Text style={s.aLabel}>Vehicle</Text><Text style={s.aValue}>{activeRequest.vehicleType}</Text></View>
              <View style={s.divider} />
              <View style={s.activeRow}><Text style={s.aLabel}>ETA</Text><Text style={s.aValue}>{activeRequest.estimatedArrival ? `~${activeRequest.estimatedArrival} min` : 'Not available'}</Text></View>
              <View style={s.divider} />
              <View style={s.activeRow}><Text style={s.aLabel}>Distance</Text><Text style={s.aValue}>{activeRequest.distanceKm ? `${activeRequest.distanceKm} km` : 'Not available'}</Text></View>
            </View>
            <View style={s.jobActions}><Button title="Navigate" onPress={() => viewCustomer(activeRequest)} variant="outline" size="small" /><Button title="Call" onPress={() => callCustomer(activeRequest)} variant="outline" size="small" /><Button title="Chat" onPress={() => showAlert('Chat unavailable', 'Chat is not available yet.')} variant="outline" size="small" /></View>
            <View style={{marginTop:12}}>
              {getStatusActions()}
              {activeRequest.status !== 'paid' && <TouchableOpacity style={{alignItems:'center', marginTop:16}} onPress={() => {
                showAlert('Cancel Service', 'Are you sure you want to cancel this job?', [
                  { text: 'No', style: 'cancel' },
                  { text: 'Yes, Cancel', style: 'destructive', onPress: () => handleUpdateStatus('cancelled') }
                ]);
              }}>
                <Text style={{...FONTS.medium, fontSize:SIZES.md, color:COLORS.danger}}>Cancel Job</Text>
              </TouchableOpacity>}
            </View>
          </View>
        ) : (
          <View style={s.idleContent}>
            <Text style={{fontSize:40,marginBottom:12}}>{isOnline ? '📡' : '😴'}</Text>
            <Text style={s.idleTitle}>{isOnline ? 'Looking for orders' : 'You\'re Offline'}</Text>
            <Text style={s.idleDesc}>{isOnline ? 'You\'ll be notified when a customer nearby needs help.' : 'Go online to start receiving service requests.'}</Text>
          </View>
        )}
        {!activeRequest && isOnline && pendingRequests.length > 0 && <View style={s.pendingSection}><Text style={s.activeTitle}>Nearby requests</Text>{pendingRequests.slice(0, 3).map(request => <View style={s.pendingCard} key={String(request._id)}><View style={{ flex: 1 }}><Text style={s.aValue}>{request.issueType || request.serviceName}</Text><Text style={s.aLabel}>{request.customerId?.name || request.customerName || 'Customer'} · {request.vehicleType}</Text><Text style={s.pendingMeta}>{request.distanceKm !== null && request.distanceKm !== undefined ? `${request.distanceKm} km · ` : ''}{request.amount ? `₹${request.amount}` : 'Price pending'}</Text></View><Button title="Accept" onPress={() => { setIncomingRequest({ requestId: request._id, request, customerId: request.customerId?._id || request.customerId, customerName: request.customerId?.name || request.customerName, customerLocation: request.customerLocation, vehicleType: request.vehicleType, issueType: request.issueType, description: request.description }); setShowPopup(true); }} size="small" /></View>)}</View>}
        {summary && <View style={s.summary}><Stat label="Today" value={String(summary.jobsCompletedToday)} /><Stat label="Earnings" value={`₹${summary.earningsToday || 0}`} /><Stat label="Rating" value={summary.totalReviews ? `⭐ ${Number(summary.rating || 0).toFixed(1)}` : 'N/A'} /></View>}
      </ScrollView>

      <MechanicBottomNav
        active="home"
        onSelect={(section) => {
          if (section === 'home') loadDashboard();
          if (section === 'profile') navigation.navigate('Profile');
          if (section === 'jobs') navigation.navigate('MechanicJobs');
          if (section === 'earnings') navigation.navigate('MechanicEarnings');
        }}
      />

      {/* Incoming Request Popup */}
      <RequestPopup
        visible={showPopup}
        request={incomingRequest ? {
          customerName: incomingRequest.customerName,
          vehicleType: incomingRequest.vehicleType || incomingRequest.request?.vehicleType,
          issueType: incomingRequest.issueType || incomingRequest.request?.issueType,
          description: incomingRequest.description || incomingRequest.request?.description,
          amount: incomingRequest.amount || incomingRequest.request?.amount,
          distanceKm: incomingRequest.distanceKm || incomingRequest.request?.distanceKm,
          createdAt: incomingRequest.createdAt || incomingRequest.request?.createdAt,
        } : null}
        onAccept={handleAccept}
        onReject={handleReject}
        loading={acceptLoading}
      />
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex:1 },
  map: { ...StyleSheet.absoluteFillObject },
  mechMarker: { width:40,height:40,borderRadius:20,backgroundColor:COLORS.primaryGlow,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:COLORS.primary },
  header: { position:'absolute',top:82,left:20,right:20,flexDirection:'row',justifyContent:'space-between',alignItems:'center',backgroundColor:COLORS.background,borderRadius:16,padding:16,...SHADOWS.medium },
  name: { ...FONTS.bold, fontSize:SIZES.lg, color:COLORS.text },
  shop: { ...FONTS.regular, fontSize:SIZES.sm, color:COLORS.textSecondary },
  headerRight: { flexDirection:'row', alignItems:'center', gap:8 },
  statusBadge: { flexDirection:'row', alignItems:'center', paddingHorizontal:10, paddingVertical:6, borderRadius:20 },
  statusDot: { width:8,height:8,borderRadius:4,marginRight:6 },
  statusLabel: { ...FONTS.semiBold, fontSize:SIZES.xs },
  bottom: { position:'absolute',bottom:0,left:0,right:0,maxHeight:'68%',backgroundColor:COLORS.background,borderTopLeftRadius:28,borderTopRightRadius:28,paddingHorizontal:24,paddingTop:12,...SHADOWS.large },
  bottomContent: { paddingBottom:36 },
  handle: { width:40,height:4,borderRadius:2,backgroundColor:COLORS.border,alignSelf:'center',marginBottom:16 },
  activeTitle: { ...FONTS.bold, fontSize:SIZES.xl, color:COLORS.text, marginBottom:12 },
  activeCard: { backgroundColor:COLORS.backgroundDark, borderRadius:14, padding:14 },
  activeRow: { flexDirection:'row', justifyContent:'space-between', paddingVertical:8 },
  aLabel: { ...FONTS.medium, fontSize:SIZES.md, color:COLORS.textSecondary },
  aValue: { ...FONTS.semiBold, fontSize:SIZES.md, color:COLORS.text },
  paymentWaiting: { ...FONTS.bold, fontSize:SIZES.lg, color:COLORS.warning, textAlign:'center', marginBottom:6 },
  paymentReceived: { ...FONTS.bold, fontSize:SIZES.lg, color:COLORS.success, textAlign:'center', marginBottom:6 },
  paymentStatus: { ...FONTS.medium, fontSize:SIZES.md, color:COLORS.textSecondary, textAlign:'center', marginBottom:12 },
  divider: { height:1, backgroundColor:COLORS.border },
  idleContent: { alignItems:'center', paddingVertical:20 },
  idleTitle: { ...FONTS.bold, fontSize:SIZES.xl, color:COLORS.text },
  idleDesc: { ...FONTS.regular, fontSize:SIZES.md, color:COLORS.textSecondary, textAlign:'center', marginTop:6, lineHeight:20 },
  profileBtnBottom: { alignItems:'center', marginTop:16 },
  profileTextBottom: { ...FONTS.medium, fontSize:SIZES.md, color:COLORS.primary },
  identityRow: { flexDirection:'row', alignItems:'center' },
  headerAvatar: { width:42,height:42,borderRadius:21,backgroundColor:COLORS.primaryGlow,alignItems:'center',justifyContent:'center',marginRight:10 },
  headerStats: { ...FONTS.medium, fontSize:SIZES.xs, color:COLORS.textSecondary, marginTop:4 },
  notificationButton: { width:36,height:36,borderRadius:18,backgroundColor:COLORS.backgroundDark,alignItems:'center',justifyContent:'center',marginRight:4 },
  notificationCount: { position:'absolute',top:-4,right:-4,minWidth:16,height:16,borderRadius:8,backgroundColor:COLORS.danger,color:COLORS.textWhite,textAlign:'center',fontSize:10 },
  state: { alignItems:'center',paddingVertical:18 },
  jobActions: { flexDirection:'row',justifyContent:'space-between',gap:8,marginTop:12 },
  pendingSection: { marginTop:16 },
  pendingCard: { flexDirection:'row',alignItems:'center',backgroundColor:COLORS.backgroundDark,borderRadius:12,padding:12,marginTop:8 },
  pendingMeta: { ...FONTS.medium,fontSize:SIZES.sm,color:COLORS.primary,marginTop:4 },
  summary: { flexDirection:'row',justifyContent:'space-around',borderTopWidth:1,borderTopColor:COLORS.border,marginTop:16,paddingTop:12 },
  summaryItem: { alignItems:'center' },
  summaryValue: { ...FONTS.bold,fontSize:SIZES.md,color:COLORS.text },
  summaryLabel: { ...FONTS.regular,fontSize:SIZES.xs,color:COLORS.textSecondary,marginTop:2 },
});

const Stat = ({ label, value }) => <View style={s.summaryItem}><Text style={s.summaryValue}>{value}</Text><Text style={s.summaryLabel}>{label}</Text></View>;

export default MechanicDashboardScreen;
