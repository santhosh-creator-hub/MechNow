import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Dimensions, Platform } from 'react-native';
import UniversalMap, { UniversalMarker } from '../components/UniversalMap';
import * as Location from 'expo-location';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { requestAPI } from '../services/api';
import CONFIG from '../utils/config';
import { showAlert } from '../utils/alert';

const { width, height } = Dimensions.get('window');

const CustomerHomeScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const mapRef = useRef(null);
  const [location, setLocation] = useState(null);
  const [region, setRegion] = useState(CONFIG.DEFAULT_REGION);

  useEffect(() => {
    getLocation();
    checkActiveRequest();
  }, []);

  const checkActiveRequest = async () => {
    try {
      const res = await requestAPI.getActive();
      if (res.success && res.data.request) {
        const req = res.data.request;
        if (req.status === 'pending') {
          navigation.replace('RequestStatus', { request: req });
        } else if (['accepted', 'arriving', 'in-progress'].includes(req.status)) {
          navigation.replace('Tracking', { request: req, mechanic: req.mechanicId });
        } else if (req.status === 'payment_pending' || (req.status === 'completed' && req.payment && req.payment.status !== 'paid')) {
          navigation.replace('Payment', { requestId: req._id });
        }
      }
    } catch (error) {
      console.log('No active request');
    }
  };

  const getLocation = async () => {
    const onSuccess = (coords) => {
      const newRegion = { latitude: coords.latitude, longitude: coords.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 };
      setLocation(coords);
      setRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 1000);
    };

    if (Platform.OS === 'web') {
      if (!navigator.geolocation) {
        showAlert('Error', 'Geolocation is not supported by your browser');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => onSuccess({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        (err) => {
          console.error('Web location error:', err);
          showAlert('Location Error', 'Make sure location services are allowed in your browser.');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          showAlert('Permission Denied', 'Location permission is required.');
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        onSuccess(loc.coords);
      } catch (error) {
        console.error('Location error:', error);
      }
    }
  };

  return (
    <View style={s.container}>
      <UniversalMap ref={mapRef} style={s.map} region={region} showsUserLocation>
        {location && (
          <UniversalMarker coordinate={{ latitude: location.latitude, longitude: location.longitude }}>
            <View style={s.marker}><Text style={{fontSize:16}}>📍</Text></View>
          </UniversalMarker>
        )}
      </UniversalMap>

      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>Hello, {user?.name?.split(' ')[0] || 'User'} 👋</Text>
          <Text style={s.subGreeting}>Need roadside help?</Text>
        </View>
        <TouchableOpacity style={s.profileBtn} onPress={() => navigation.navigate('Profile')}>
          <Text style={{fontSize:20}}>👤</Text>
        </TouchableOpacity>
      </View>

      {/* My Location Button */}
      <TouchableOpacity style={s.locBtn} onPress={getLocation}>
        <Text style={{fontSize:18}}>📍</Text>
      </TouchableOpacity>

      {/* Bottom Card */}
      <View style={s.bottomCard}>
        <View style={s.handle} />
        <Text style={s.cardTitle}>What happened?</Text>
        <Text style={s.cardSubtitle}>Select your vehicle issue to get help fast</Text>
        <TouchableOpacity
          style={s.requestBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('IssueSelection', { location: location || CONFIG.DEFAULT_REGION })}
        >
          <View style={s.requestInner}>
            <Text style={{fontSize:24}}>🔧</Text>
            <View style={{marginLeft:14,flex:1}}>
              <Text style={s.requestTitle}>Request a Mechanic</Text>
              <Text style={s.requestSub}>Average arrival: 15 mins</Text>
            </View>
            <Text style={{fontSize:20,color:COLORS.textWhite}}>→</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex:1 },
  map: { ...StyleSheet.absoluteFillObject },
  header: { position:'absolute',top:50,left:20,right:20,flexDirection:'row',justifyContent:'space-between',alignItems:'center' },
  greeting: { ...FONTS.bold, fontSize:22, color:COLORS.text },
  subGreeting: { ...FONTS.regular, fontSize:SIZES.md, color:COLORS.textSecondary, marginTop:2 },
  profileBtn: { width:44,height:44,borderRadius:22,backgroundColor:COLORS.background,alignItems:'center',justifyContent:'center',...SHADOWS.medium },
  locBtn: { position:'absolute',right:20,bottom:280,width:48,height:48,borderRadius:24,backgroundColor:COLORS.background,alignItems:'center',justifyContent:'center',...SHADOWS.medium },
  marker: { width:36,height:36,borderRadius:18,backgroundColor:COLORS.primaryGlow,alignItems:'center',justifyContent:'center' },
  bottomCard: { position:'absolute',bottom:0,left:0,right:0,backgroundColor:COLORS.background,borderTopLeftRadius:28,borderTopRightRadius:28,paddingHorizontal:24,paddingTop:12,paddingBottom:40,...SHADOWS.large },
  handle: { width:40,height:4,borderRadius:2,backgroundColor:COLORS.border,alignSelf:'center',marginBottom:16 },
  cardTitle: { ...FONTS.bold, fontSize:SIZES.xxl, color:COLORS.text },
  cardSubtitle: { ...FONTS.regular, fontSize:SIZES.md, color:COLORS.textSecondary, marginTop:4, marginBottom:20 },
  requestBtn: { backgroundColor:COLORS.primary, borderRadius:16, padding:18,...SHADOWS.orange },
  requestInner: { flexDirection:'row', alignItems:'center' },
  requestTitle: { ...FONTS.semiBold, fontSize:SIZES.base, color:COLORS.textWhite },
  requestSub: { ...FONTS.regular, fontSize:SIZES.sm, color:'rgba(255,255,255,0.8)', marginTop:2 },
});

export default CustomerHomeScreen;
