import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, StatusBar } from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import socketService from '../services/socket';
import { requestAPI } from '../services/api';
import { showAlert } from '../utils/alert';
import Button from '../components/Button';

const RequestStatusScreen = ({ navigation, route }) => {
  const { user } = useAuth();
  const { request } = route.params || {};
  const [status, setStatus] = useState(request?.status || 'pending');
  const [mechanic, setMechanic] = useState(null);

  useEffect(() => {
    // Listen for mechanic assignment and status updates
    socketService.on('mechanic-assigned', handleAssigned);
    socketService.on('request-status-update', handleStatusUpdate);

    return () => {
      socketService.off('mechanic-assigned', handleAssigned);
      socketService.off('request-status-update', handleStatusUpdate);
    };
  }, [request?._id]);

  const handleAssigned = (data) => {
    if (data.requestId === request?._id) {
      setStatus('accepted');
      setMechanic(data.mechanic);
      setTimeout(() => {
        navigation.replace('Tracking', { request: data.request, mechanic: data.mechanic });
      }, 2000);
    }
  };

  const handleStatusUpdate = (data) => {
    if (data.requestId === request?._id) {
      setStatus(data.status);
      if (data.status === 'completed') {
        // Redirect customer to payment flow when service completes
        navigation.replace('Payment', { requestId: request._id });
      }
    }
  };

  const handleCancel = async () => {
    try {
      await requestAPI.updateStatus(request?._id, { status: 'cancelled' });
      navigation.replace('CustomerHome');
    } catch (e) {
      showAlert('Error', 'Failed to cancel request');
    }
  };

  return (
    <View style={s.container}>
      <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
      <View style={s.content}>
        {status === 'pending' ? (
          <>
            <View style={s.pulseOuter}>
              <View style={s.pulseInner}>
                <ActivityIndicator size="large" color={COLORS.textWhite} />
              </View>
            </View>
            <Text style={s.title}>Finding a Mechanic...</Text>
            <Text style={s.subtitle}>We're searching for available mechanics near you. This usually takes less than a minute.</Text>
            <View style={s.infoCard}>
              <View style={s.infoRow}>
                <Text style={s.infoLabel}>Vehicle</Text>
                <Text style={s.infoValue}>{request?.vehicleType || 'N/A'}</Text>
              </View>
              <View style={s.divider} />
              <View style={s.infoRow}>
                <Text style={s.infoLabel}>Issue</Text>
                <Text style={[s.infoValue,{color:COLORS.primary}]}>{request?.issueType || 'N/A'}</Text>
              </View>
            </View>
            <Button title="Cancel Request" onPress={handleCancel} variant="outline" size="large" style={{marginTop:24}} />
          </>
        ) : (
          <>
            <View style={s.successCircle}>
              <Text style={{fontSize:40}}>✅</Text>
            </View>
            <Text style={s.title}>Mechanic Found!</Text>
            <Text style={s.subtitle}>{mechanic?.name || 'A mechanic'} is on the way to help you.</Text>
            {mechanic && (
              <View style={s.mechanicCard}>
                <View style={s.mechAvatar}><Text style={{fontSize:28}}>🔧</Text></View>
                <View style={{flex:1,marginLeft:14}}>
                  <Text style={s.mechName}>{mechanic.name}</Text>
                  <Text style={s.mechShop}>{mechanic.shopName}</Text>
                  <Text style={s.mechRating}>⭐ {mechanic.rating || '4.5'}</Text>
                </View>
                <Button title="View Profile" onPress={() => navigation.navigate('MechanicProfile', { mechanicId: mechanic._id, customerLocation: request?.customerLocation })} variant="outline" size="small" />
              </View>
            )}
          </>
        )}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:COLORS.background },
  content: { flex:1, alignItems:'center', justifyContent:'center', paddingHorizontal:32 },
  pulseOuter: { width:120,height:120,borderRadius:60,backgroundColor:COLORS.primaryGlow,alignItems:'center',justifyContent:'center',marginBottom:32 },
  pulseInner: { width:80,height:80,borderRadius:40,backgroundColor:COLORS.primary,alignItems:'center',justifyContent:'center' },
  successCircle: { width:100,height:100,borderRadius:50,backgroundColor:COLORS.successLight,alignItems:'center',justifyContent:'center',marginBottom:24 },
  title: { ...FONTS.bold, fontSize:26, color:COLORS.text, textAlign:'center' },
  subtitle: { ...FONTS.regular, fontSize:SIZES.base, color:COLORS.textSecondary, textAlign:'center', marginTop:8, lineHeight:22 },
  infoCard: { backgroundColor:COLORS.backgroundDark, borderRadius:16, padding:16, marginTop:24, width:'100%' },
  infoRow: { flexDirection:'row', justifyContent:'space-between', paddingVertical:10 },
  infoLabel: { ...FONTS.medium, fontSize:SIZES.md, color:COLORS.textSecondary },
  infoValue: { ...FONTS.semiBold, fontSize:SIZES.md, color:COLORS.text },
  divider: { height:1, backgroundColor:COLORS.border },
  mechanicCard: { flexDirection:'row', alignItems:'center', backgroundColor:COLORS.backgroundDark, borderRadius:16, padding:16, marginTop:24, width:'100%',...SHADOWS.medium },
  mechAvatar: { width:56,height:56,borderRadius:28,backgroundColor:COLORS.primaryGlow,alignItems:'center',justifyContent:'center' },
  mechName: { ...FONTS.bold, fontSize:SIZES.lg, color:COLORS.text },
  mechShop: { ...FONTS.regular, fontSize:SIZES.sm, color:COLORS.textSecondary, marginTop:2 },
  mechRating: { ...FONTS.medium, fontSize:SIZES.sm, color:COLORS.warning, marginTop:4 },
});

export default RequestStatusScreen;
