import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Linking } from 'react-native';
import UniversalMap, { UniversalMarker, UniversalPolyline } from '../components/UniversalMap';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import socketService from '../services/socket';
import { requestAPI } from '../services/api';
import { showAlert } from '../utils/alert';
import Button from '../components/Button';

const { width } = Dimensions.get('window');

const TrackingScreen = ({ navigation, route }) => {
  const { user } = useAuth();
  const { request, mechanic } = route.params || {};
  const mapRef = useRef(null);
  const [mechanicLoc, setMechanicLoc] = useState(
    mechanic?.location ? { latitude: mechanic.location.lat, longitude: mechanic.location.lng } : null
  );
  const [status, setStatus] = useState(request?.status || 'accepted');
  const customerLoc = request?.customerLocation ? { latitude: request.customerLocation.lat, longitude: request.customerLocation.lng } : null;

  useEffect(() => {
    socketService.on('mechanic-location-update', handleLocUpdate);
    socketService.on('request-status-update', handleStatusUpdate);
    socketService.on('service-completed', handleCompleted);
    socketService.on('mechanic-disconnected', handleMechanicDisconnected);
    
    return () => {
      socketService.off('mechanic-location-update', handleLocUpdate);
      socketService.off('request-status-update', handleStatusUpdate);
      socketService.off('service-completed', handleCompleted);
      socketService.off('mechanic-disconnected', handleMechanicDisconnected);
    };
  }, [request?._id]);

  const handleLocUpdate = (data) => {
    if (data.requestId === request?._id) {
      setMechanicLoc({ latitude: data.location.lat, longitude: data.location.lng });
    }
  };

  const handleStatusUpdate = (data) => {
    if (data.requestId === request?._id) {
      setStatus(data.status);
      if (data.status === 'payment_pending' || data.status === 'completed') {
        navigation.replace('Payment', { requestId: request._id });
      } else if (data.status === 'cancelled') {
        showAlert('Cancelled', 'The request was cancelled.');
        navigation.replace('CustomerHome');
      }
    }
  };

  const handleCancel = () => {
    showAlert('Cancel Request', 'Are you sure you want to cancel?', [
      { text: 'No, Keep it', style: 'cancel' },
      { text: 'Yes, Cancel', style: 'destructive', onPress: async () => {
        try {
          await requestAPI.updateStatus(request?._id, { status: 'cancelled' });
          navigation.replace('CustomerHome');
        } catch (e) {
          showAlert('Error', 'Failed to cancel request');
        }
      }}
    ]);
  };

  const handleCompleted = (data) => {
    if (data.requestId === request?._id) {
      navigation.replace('Payment', { requestId: request._id });
    }
  };

  const handleMechanicDisconnected = (data) => {
    if (data.requestId === request?._id) {
      showAlert('Connection Lost', data.message || 'Mechanic lost connection. Please wait for reassignment.');
    }
  };

  const getStatusInfo = () => {
    switch(status) {
      case 'accepted': return { label:'Mechanic Accepted', color:COLORS.info, icon:'✅' };
      case 'arriving': return { label:'On the Way', color:COLORS.primary, icon:'🚗' };
      case 'in-progress': return { label:'Fixing Your Vehicle', color:COLORS.warning, icon:'🔧' };
      default: return { label:'In Progress', color:COLORS.primary, icon:'⏳' };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <View style={s.container}>
      <UniversalMap ref={mapRef} style={s.map} 
        initialRegion={customerLoc ? { ...customerLoc, latitudeDelta:0.02, longitudeDelta:0.02 } : undefined}
        showsUserLocation>
        {customerLoc && <UniversalMarker coordinate={customerLoc}><View style={s.custMarker}><Text style={{fontSize:14}}>📍</Text></View></UniversalMarker>}
        {mechanicLoc && <UniversalMarker coordinate={mechanicLoc}><View style={s.mechMarker}><Text style={{fontSize:14}}>🔧</Text></View></UniversalMarker>}
        {customerLoc && mechanicLoc && <UniversalPolyline coordinates={[customerLoc, mechanicLoc]} strokeColor={COLORS.primary} strokeWidth={3} lineDashPattern={[10,5]} />}
      </UniversalMap>

      {/* Status Banner */}
      <View style={s.statusBanner}>
        <View style={[s.statusDot, {backgroundColor:statusInfo.color}]} />
        <Text style={s.statusText}>{statusInfo.icon} {statusInfo.label}</Text>
      </View>

      {/* Bottom Card */}
      <View style={s.bottomCard}>
        <View style={s.handle} />
        <View style={s.mechRow}>
          <View style={s.mechAvatar}><Text style={{fontSize:24}}>🔧</Text></View>
          <View style={{flex:1,marginLeft:12}}>
            <Text style={s.mechName}>{mechanic?.name || 'Mechanic'}</Text>
            <Text style={s.mechShop}>{mechanic?.shopName || ''}</Text>
          </View>
          <TouchableOpacity style={s.callBtn} onPress={() => mechanic?.phone && Linking.openURL(`tel:${mechanic.phone}`)}>
            <Text style={{fontSize:18}}>📞</Text>
          </TouchableOpacity>
        </View>
        <View style={s.etaRow}>
          <View style={s.etaItem}>
            <Text style={s.etaLabel}>ETA</Text>
            <Text style={s.etaValue}>~15 min</Text>
          </View>
          <View style={s.etaDivider} />
          <View style={s.etaItem}>
            <Text style={s.etaLabel}>Issue</Text>
            <Text style={s.etaValue}>{request?.issueType || 'N/A'}</Text>
          </View>
          <View style={s.etaDivider} />
          <View style={s.etaItem}>
            <Text style={s.etaLabel}>Rating</Text>
            <Text style={s.etaValue}>⭐ {mechanic?.rating || '4.5'}</Text>
          </View>
        </View>
        <TouchableOpacity style={s.cancelBtn} onPress={handleCancel}>
          <Text style={s.cancelText}>Cancel Request</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex:1 },
  map: { ...StyleSheet.absoluteFillObject },
  custMarker: { width:32,height:32,borderRadius:16,backgroundColor:'rgba(59,130,246,0.2)',alignItems:'center',justifyContent:'center' },
  mechMarker: { width:36,height:36,borderRadius:18,backgroundColor:COLORS.primaryGlow,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:COLORS.primary },
  statusBanner: { position:'absolute',top:50,left:20,right:20,flexDirection:'row',alignItems:'center',backgroundColor:COLORS.background,borderRadius:14,padding:14,...SHADOWS.medium },
  statusDot: { width:10,height:10,borderRadius:5,marginRight:10 },
  statusText: { ...FONTS.semiBold, fontSize:SIZES.md, color:COLORS.text },
  bottomCard: { position:'absolute',bottom:0,left:0,right:0,backgroundColor:COLORS.background,borderTopLeftRadius:28,borderTopRightRadius:28,paddingHorizontal:24,paddingTop:12,paddingBottom:36,...SHADOWS.large },
  handle: { width:40,height:4,borderRadius:2,backgroundColor:COLORS.border,alignSelf:'center',marginBottom:16 },
  mechRow: { flexDirection:'row',alignItems:'center',marginBottom:16 },
  mechAvatar: { width:50,height:50,borderRadius:25,backgroundColor:COLORS.primaryGlow,alignItems:'center',justifyContent:'center' },
  mechName: { ...FONTS.bold, fontSize:SIZES.lg, color:COLORS.text },
  mechShop: { ...FONTS.regular, fontSize:SIZES.sm, color:COLORS.textSecondary },
  callBtn: { width:44,height:44,borderRadius:22,backgroundColor:COLORS.successLight,alignItems:'center',justifyContent:'center' },
  etaRow: { flexDirection:'row',backgroundColor:COLORS.backgroundDark,borderRadius:14,padding:14 },
  etaItem: { flex:1,alignItems:'center' },
  etaLabel: { ...FONTS.regular, fontSize:SIZES.xs, color:COLORS.textSecondary },
  etaValue: { ...FONTS.semiBold, fontSize:SIZES.md, color:COLORS.text, marginTop:4 },
  etaDivider: { width:1,backgroundColor:COLORS.border },
  cancelBtn: { alignItems:'center', marginTop:16 },
  cancelText: { ...FONTS.medium, fontSize:SIZES.md, color:COLORS.danger },
});

export default TrackingScreen;
