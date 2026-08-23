import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, FONTS, SIZES } from '../utils/theme';
import { mechanicAPI } from '../services/api';
import UniversalMap, { UniversalMarker } from '../components/UniversalMap';
import Button from '../components/Button';
import { showAlert } from '../utils/alert';

const normalizeServices = services => (services || []).map(service => typeof service === 'string' ? { name: service, price: 0 } : service);
const listValue = value => Array.isArray(value) && value.length ? value.join(', ') : 'Not provided';

const MechanicProfileScreen = ({ navigation, route }) => {
  const mechanicId = route?.params?.mechanicId;
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const location = route?.params?.customerLocation;

  useEffect(() => {
    const load = async () => {
      try {
        const response = await mechanicAPI.getCustomerProfile(mechanicId, location);
        setProfile(response.data.mechanic);
        setReviews(response.data.reviews || []);
      } catch (loadError) {
        setError(loadError.message || 'Unable to load mechanic profile.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [mechanicId]);

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={COLORS.primary} /><Text style={s.muted}>Loading mechanic profile...</Text></View>;
  if (error || !profile) return <View style={s.center}><Text style={s.title}>Profile unavailable</Text><Text style={s.muted}>{error || 'This mechanic profile could not be found.'}</Text><Button title="Go back" onPress={() => navigation.goBack()} variant="outline" /></View>;

  const available = profile.availabilityStatus === 'online' || profile.isAvailable;
  const coordinates = profile.location?.coordinates;
  const mapLocation = coordinates?.length === 2 ? { latitude: coordinates[1], longitude: coordinates[0] } : null;
  const call = () => profile.userId?.phone && Linking.openURL(`tel:${profile.userId.phone}`);

  return <View style={s.container}>
    <View style={s.header}><TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.back}>←</Text></TouchableOpacity><Text style={s.title}>Mechanic profile</Text><View style={{ width: 28 }} /></View>
    <ScrollView contentContainerStyle={s.content}>
      <View style={s.identity}>{profile.profilePhoto ? <Image source={{ uri: profile.profilePhoto }} style={s.avatar} /> : <View style={s.avatar}><Text style={s.avatarText}>🔧</Text></View>}<Text style={s.name}>{profile.userId?.name || 'Mechanic'}</Text><Text style={s.shop}>{profile.shopName || 'Independent mechanic'}</Text>{profile.verificationStatus === 'verified' && <Text style={s.verified}>✓ Verified Mechanic</Text>}</View>
      <View style={s.stats}><Stat label="Rating" value={profile.totalReviews ? `⭐ ${Number(profile.rating || 0).toFixed(1)}` : 'No ratings'} /><Stat label="Completed jobs" value={String(profile.totalJobs || 0)} /><Stat label="Availability" value={available ? (profile.availabilityStatus === 'busy' ? 'Busy' : 'Online') : 'Offline'} /></View>
      {profile.distanceKm !== undefined && <Text style={s.distance}>📍 {profile.distanceKm} km away · ETA ~{profile.estimatedArrival} min</Text>}
      {!available && <View style={s.warning}><Text style={s.warningText}>This mechanic is currently unavailable.</Text></View>}
      <Section title="About"><Text style={s.body}>{profile.bio || 'No biography provided.'}</Text><Text style={s.detail}>Experience: {profile.experience ? `${profile.experience} years` : 'Not provided'}</Text><Text style={s.detail}>Specializations: {listValue(profile.specializations)}</Text><Text style={s.detail}>Vehicle types: {listValue(profile.vehicleTypes)}</Text><Text style={s.detail}>Languages: {listValue(profile.languages)}</Text><Text style={s.detail}>Service area: {profile.serviceArea || 'Not provided'}</Text>{profile.averageResponseTime !== null && <Text style={s.detail}>Average response: {profile.averageResponseTime} min</Text>}</Section>
      <Section title="Services offered">{profile.services?.length ? normalizeServices(profile.services).map((service, index) => <View style={s.service} key={`${service.name}-${index}`}><Text style={s.body}>{service.name}</Text><Text style={s.price}>{service.price ? `₹${service.price}` : 'Price on request'}</Text></View>) : <Text style={s.muted}>No services listed.</Text>}</Section>
      <Section title="Customer reviews">{reviews.length ? reviews.map(review => <View style={s.review} key={review._id}><Text style={s.body}>⭐ {review.rating} · {review.customerId?.name || 'Customer'}</Text><Text style={s.muted}>{review.comment || 'No written comment.'}</Text></View>) : <Text style={s.muted}>No customer reviews yet.</Text>}</Section>
      {mapLocation && available && <View style={s.mapWrap}><Text style={s.sectionTitle}>Approximate location</Text><UniversalMap style={s.map} initialRegion={{ ...mapLocation, latitudeDelta: 0.02, longitudeDelta: 0.02 }}><UniversalMarker coordinate={mapLocation}><View style={s.marker}><Text>🔧</Text></View></UniversalMarker></UniversalMap></View>}
      <Button title="Request Assistance" onPress={() => navigation.navigate('IssueSelection', { location })} disabled={!available} size="large" /><View style={s.actions}><Button title="Call" onPress={call} variant="outline" size="small" /><Button title="Chat" onPress={() => showAlert('Chat unavailable', 'Chat is not available for this mechanic yet.')} variant="outline" size="small" /><Button title="View Location" onPress={() => mapLocation && showAlert('Location available', `${profile.distanceKm || 'Approximate'} km from you.`)} variant="outline" size="small" disabled={!mapLocation || !available} /></View>
    </ScrollView>
  </View>;
};

const Header = () => null;
const Section = ({ title, children }) => <View style={s.section}><Text style={s.sectionTitle}>{title}</Text>{children}</View>;
const Stat = ({ label, value }) => <View style={s.stat}><Text style={s.statValue}>{value}</Text><Text style={s.muted}>{label}</Text></View>;
const s = StyleSheet.create({ container: { flex: 1, backgroundColor: COLORS.background }, content: { padding: 24, paddingBottom: 40 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 56 }, back: { fontSize: 26, color: COLORS.text }, title: { ...FONTS.bold, fontSize: 20, color: COLORS.text }, identity: { alignItems: 'center', marginBottom: 20 }, avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: COLORS.primaryGlow, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }, avatarText: { fontSize: 42 }, name: { ...FONTS.bold, fontSize: 24, color: COLORS.text }, shop: { color: COLORS.textSecondary, marginTop: 4 }, verified: { color: COLORS.success, ...FONTS.semiBold, marginTop: 8 }, stats: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: COLORS.backgroundDark, borderRadius: 16, padding: 16, marginBottom: 16 }, stat: { alignItems: 'center', minWidth: 80 }, statValue: { ...FONTS.bold, color: COLORS.text, fontSize: 15 }, muted: { color: COLORS.textSecondary, marginTop: 6, textAlign: 'center' }, distance: { color: COLORS.primary, ...FONTS.semiBold, textAlign: 'center', marginBottom: 16 }, warning: { backgroundColor: COLORS.dangerLight, padding: 12, borderRadius: 10, marginBottom: 16 }, warningText: { color: COLORS.danger, textAlign: 'center' }, section: { backgroundColor: COLORS.backgroundDark, borderRadius: 16, padding: 18, marginBottom: 16 }, sectionTitle: { ...FONTS.bold, color: COLORS.text, fontSize: 16, marginBottom: 12 }, body: { color: COLORS.text, lineHeight: 21 }, detail: { color: COLORS.textSecondary, marginTop: 10 }, service: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingVertical: 10 }, price: { ...FONTS.semiBold, color: COLORS.primary }, review: { borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingVertical: 10 }, mapWrap: { height: 220, marginBottom: 16 }, map: { height: 180 }, marker: { backgroundColor: COLORS.primary, padding: 8, borderRadius: 20 }, actions: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 12 } });

export default MechanicProfileScreen;
