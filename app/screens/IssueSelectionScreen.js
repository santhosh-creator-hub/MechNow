import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import { COLORS, FONTS, SIZES } from '../utils/theme';
import { requestAPI } from '../services/api';
import Button from '../components/Button';
import { showAlert } from '../utils/alert';

const VEHICLE_TYPES = [
  { id: 'bike', label: 'Bike', icon: '🏍️' },
  { id: 'car', label: 'Car', icon: '🚗' },
  { id: 'auto', label: 'Auto', icon: '🛺' },
  { id: 'truck', label: 'Truck', icon: '🚚' },
];

const ISSUES = [
  { id: 'Flat Tyre', icon: '🛞', desc: 'Punctured or flat tyre' },
  { id: 'Engine Failure', icon: '⚙️', desc: 'Engine won\'t start' },
  { id: 'Battery Dead', icon: '🔋', desc: 'Battery drained or dead' },
  { id: 'Brake Issue', icon: '🛑', desc: 'Brakes not working' },
  { id: 'Chain Problem', icon: '⛓️', desc: 'Chain broken or loose' },
  { id: 'Fuel Issue', icon: '⛽', desc: 'Out of fuel or leak' },
  { id: 'Overheating', icon: '🌡️', desc: 'Engine overheating' },
  { id: 'Electrical Issue', icon: '⚡', desc: 'Lights, wiring, etc.' },
  { id: 'Other', icon: '❓', desc: 'Something else' },
];

const IssueSelectionScreen = ({ navigation, route }) => {
  const { location } = route.params || {};
  const [vehicleType, setVehicleType] = useState(null);
  const [issueType, setIssueType] = useState(null);
  const [loading, setLoading] = useState(false);
  const [priceLoading, setPriceLoading] = useState(false);
  const [pricePreview, setPricePreview] = useState(null);
  const [isEmergency, setIsEmergency] = useState(false);

  useEffect(() => {
    const loadPreview = async () => {
      if (!vehicleType || !issueType) {
        setPricePreview(null);
        return;
      }

      setPriceLoading(true);
      try {
        const res = await requestAPI.calculatePricing({
          serviceName: issueType,
          issueType,
          distanceKm: 0,
          partsCost: 0,
          isEmergency,
        });
        if (res.success) {
          setPricePreview(res.data);
        }
      } catch (error) {
        setPricePreview(null);
      } finally {
        setPriceLoading(false);
      }
    };

    loadPreview();
  }, [vehicleType, issueType, isEmergency]);

  const handleSubmit = async () => {
    if (!vehicleType) return showAlert('Select Vehicle', 'Please select your vehicle type.');
    if (!issueType) return showAlert('Select Issue', 'Please select the issue you\'re facing.');
    if (!location) return showAlert('Location Error', 'Could not get your location. Go back and try again.');

    setLoading(true);
    try {
      const res = await requestAPI.create({
        vehicleType,
        issueType,
        serviceName: issueType,
        customerLocation: { lat: location.latitude, lng: location.longitude },
        distanceKm: 0,
        partsCost: 0,
        isEmergency,
      });
      if (res.success) {
        navigation.replace('RequestStatus', { request: res.data.request });
      }
    } catch (error) {
      showAlert('Error', error.message || 'Failed to create request.');
    } finally { setLoading(false); }
  };

  return (
    <View style={s.container}>
      <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={s.back} onPress={() => navigation.goBack()}>
          <Text style={{fontSize:20,color:COLORS.text}}>←</Text>
        </TouchableOpacity>

        <Text style={s.title}>What's the problem?</Text>
        <Text style={s.subtitle}>Help us understand your situation</Text>

        <Text style={s.sectionTitle}>Your Vehicle</Text>
        <View style={s.vehicleRow}>
          {VEHICLE_TYPES.map(v => (
            <TouchableOpacity key={v.id} style={[s.vehicleCard, vehicleType===v.id && s.vehicleActive]} onPress={() => setVehicleType(v.id)} activeOpacity={0.8}>
              <Text style={{fontSize:28}}>{v.icon}</Text>
              <Text style={[s.vehicleLabel, vehicleType===v.id && {color:COLORS.primary}]}>{v.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.sectionTitle}>Issue Type</Text>
        {ISSUES.map(issue => (
          <TouchableOpacity key={issue.id} style={[s.issueCard, issueType===issue.id && s.issueActive]} onPress={() => setIssueType(issue.id)} activeOpacity={0.8}>
            <Text style={{fontSize:24}}>{issue.icon}</Text>
            <View style={{flex:1,marginLeft:14}}>
              <Text style={s.issueTitle}>{issue.id}</Text>
              <Text style={s.issueDesc}>{issue.desc}</Text>
            </View>
            <View style={[s.radio, issueType===issue.id && s.radioActive]}>
              {issueType===issue.id && <View style={s.radioDot} />}
            </View>
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={s.emergencyCard} onPress={() => setIsEmergency(!isEmergency)} activeOpacity={0.8}>
          <View style={{flex:1}}>
            <Text style={s.emergencyTitle}>Emergency service</Text>
            <Text style={s.emergencyDesc}>Apply the emergency charge multiplier for urgent assistance.</Text>
          </View>
          <View style={[s.toggle, isEmergency && s.toggleActive]}>
            {isEmergency ? <View style={s.toggleDot} /> : null}
          </View>
        </TouchableOpacity>

        {pricePreview ? (
          <View style={s.quoteCard}>
            <Text style={s.quoteTitle}>Estimated quote</Text>
            {priceLoading ? (
              <Text style={s.quoteValue}>Calculating...</Text>
            ) : (
              <>
                <View style={s.quoteRow}><Text style={s.quoteLabel}>Service</Text><Text style={s.quoteValue}>₹{pricePreview.basePrice}</Text></View>
                <View style={s.quoteRow}><Text style={s.quoteLabel}>Travel</Text><Text style={s.quoteValue}>₹{pricePreview.travelCharge}</Text></View>
                <View style={s.quoteRow}><Text style={s.quoteLabel}>Parts</Text><Text style={s.quoteValue}>₹{pricePreview.partsCost}</Text></View>
                <View style={s.quoteRow}><Text style={s.quoteLabel}>Emergency</Text><Text style={s.quoteValue}>₹{pricePreview.emergencyCharge}</Text></View>
                <View style={s.divider} />
                <View style={s.quoteRow}><Text style={s.quoteTotal}>Total</Text><Text style={s.quoteTotal}>₹{pricePreview.totalPrice}</Text></View>
              </>
            )}
          </View>
        ) : null}

        <Button title="Find a Mechanic" onPress={handleSubmit} loading={loading} variant="primary" size="large" style={{marginTop:24,marginBottom:20}} />
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:COLORS.background },
  scroll: { paddingHorizontal:24, paddingTop:60, paddingBottom:40 },
  back: { width:40,height:40,borderRadius:12,backgroundColor:COLORS.backgroundDark,alignItems:'center',justifyContent:'center',marginBottom:20 },
  title: { ...FONTS.bold, fontSize:28, color:COLORS.text },
  subtitle: { ...FONTS.regular, fontSize:SIZES.md, color:COLORS.textSecondary, marginTop:4, marginBottom:24 },
  sectionTitle: { ...FONTS.semiBold, fontSize:SIZES.lg, color:COLORS.text, marginBottom:12, marginTop:8 },
  vehicleRow: { flexDirection:'row', gap:10, marginBottom:20 },
  vehicleCard: { flex:1, alignItems:'center', paddingVertical:16, backgroundColor:COLORS.backgroundDark, borderRadius:14, borderWidth:2, borderColor:'transparent' },
  vehicleActive: { borderColor:COLORS.primary, backgroundColor:COLORS.primaryGlow },
  vehicleLabel: { ...FONTS.medium, fontSize:SIZES.sm, color:COLORS.text, marginTop:6 },
  issueCard: { flexDirection:'row', alignItems:'center', backgroundColor:COLORS.backgroundDark, borderRadius:14, padding:16, marginBottom:10, borderWidth:2, borderColor:'transparent' },
  issueActive: { borderColor:COLORS.primary, backgroundColor:COLORS.primaryGlow },
  issueTitle: { ...FONTS.semiBold, fontSize:SIZES.base, color:COLORS.text },
  issueDesc: { ...FONTS.regular, fontSize:SIZES.xs, color:COLORS.textSecondary, marginTop:2 },
  radio: { width:22,height:22,borderRadius:11,borderWidth:2,borderColor:COLORS.border,alignItems:'center',justifyContent:'center' },
  radioActive: { borderColor:COLORS.primary },
  radioDot: { width:12,height:12,borderRadius:6,backgroundColor:COLORS.primary },
  emergencyCard: { flexDirection:'row', alignItems:'center', backgroundColor:COLORS.backgroundDark, borderRadius:14, padding:16, marginTop:8, marginBottom:14 },
  emergencyTitle: { ...FONTS.semiBold, fontSize:SIZES.base, color:COLORS.text },
  emergencyDesc: { ...FONTS.regular, fontSize:SIZES.xs, color:COLORS.textSecondary, marginTop:2 },
  toggle: { width:42,height:24,borderRadius:12,borderWidth:2,borderColor:COLORS.border, justifyContent:'center', paddingHorizontal:2 },
  toggleActive: { borderColor:COLORS.primary, backgroundColor:COLORS.primaryGlow },
  toggleDot: { width:18,height:18,borderRadius:9,backgroundColor:COLORS.primary },
  quoteCard: { backgroundColor:COLORS.backgroundDark, borderRadius:14, padding:16, marginBottom:8 },
  quoteTitle: { ...FONTS.semiBold, fontSize:SIZES.base, color:COLORS.text, marginBottom:8 },
  quoteRow: { flexDirection:'row', justifyContent:'space-between', paddingVertical:4 },
  quoteLabel: { ...FONTS.regular, fontSize:SIZES.sm, color:COLORS.textSecondary },
  quoteValue: { ...FONTS.medium, fontSize:SIZES.sm, color:COLORS.text },
  quoteTotal: { ...FONTS.semiBold, fontSize:SIZES.sm, color:COLORS.primary },
  divider: { height:1, backgroundColor:COLORS.border, marginVertical:6 },
});

export default IssueSelectionScreen;
