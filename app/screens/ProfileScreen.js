import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ScrollView, TextInput } from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import { showAlert } from '../utils/alert';
import { mechanicAPI } from '../services/api';

const ProfileScreen = ({ navigation }) => {
  const { user, mechanicProfile, logout, updateProfile, setMechanicProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [shopName, setShopName] = useState(mechanicProfile?.shopName || '');
  const [profilePhoto, setProfilePhoto] = useState(mechanicProfile?.profilePhoto || '');
  const [bio, setBio] = useState(mechanicProfile?.bio || '');
  const [experience, setExperience] = useState(String(mechanicProfile?.experience || 0));
  const [specializations, setSpecializations] = useState((mechanicProfile?.specializations || []).join(', '));
  const [vehicleTypes, setVehicleTypes] = useState((mechanicProfile?.vehicleTypes || []).join(', '));
  const [languages, setLanguages] = useState((mechanicProfile?.languages || []).join(', '));
  const [serviceArea, setServiceArea] = useState(mechanicProfile?.serviceArea || '');
  const [start, setStart] = useState(mechanicProfile?.workingHours?.start || '09:00');
  const [end, setEnd] = useState(mechanicProfile?.workingHours?.end || '18:00');
  const [services, setServices] = useState(mechanicProfile?.services || []);
  const [address, setAddress] = useState(user?.addresses?.[0]?.address || '');
  const [emergencyName, setEmergencyName] = useState(user?.emergencyContact?.name || '');
  const [emergencyPhone, setEmergencyPhone] = useState(user?.emergencyContact?.phone || '');
  const [emergencyRelationship, setEmergencyRelationship] = useState(user?.emergencyContact?.relationship || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setShopName(mechanicProfile?.shopName || '');
    setProfilePhoto(mechanicProfile?.profilePhoto || '');
    setBio(mechanicProfile?.bio || '');
    setExperience(String(mechanicProfile?.experience || 0));
    setSpecializations((mechanicProfile?.specializations || []).join(', '));
    setVehicleTypes((mechanicProfile?.vehicleTypes || []).join(', '));
    setLanguages((mechanicProfile?.languages || []).join(', '));
    setServiceArea(mechanicProfile?.serviceArea || '');
    setStart(mechanicProfile?.workingHours?.start || '09:00');
    setEnd(mechanicProfile?.workingHours?.end || '18:00');
    setServices(mechanicProfile?.services || []);
    setAddress(user?.addresses?.[0]?.address || '');
    setEmergencyName(user?.emergencyContact?.name || '');
    setEmergencyPhone(user?.emergencyContact?.phone || '');
    setEmergencyRelationship(user?.emergencyContact?.relationship || '');
  }, [user, mechanicProfile]);

  const save = async () => {
    setSaving(true);
    const data = user?.role === 'mechanic'
      ? { name, shopName, profilePhoto, bio, experience: Number(experience) || 0, specializations: specializations.split(',').map(value => value.trim()).filter(Boolean), vehicleTypes: vehicleTypes.split(',').map(value => value.trim()).filter(Boolean), languages: languages.split(',').map(value => value.trim()).filter(Boolean), serviceArea, workingHours: { start, end }, services }
      : {
          name,
          addresses: address.trim() ? [{ label: 'Home', address: address.trim(), isDefault: true }] : [],
          emergencyContact: emergencyName.trim() ? { name: emergencyName.trim(), phone: emergencyPhone.trim(), relationship: emergencyRelationship.trim() } : undefined
        };
    const result = await updateProfile(data);
    setSaving(false);
    showAlert(result.success ? 'Saved' : 'Unable to save', result.success ? 'Your profile was updated.' : result.message);
  };

  const updateService = (index, key, value) => setServices(current => current.map((service, serviceIndex) => serviceIndex === index ? { ...service, [key]: key === 'price' ? value.replace(/[^0-9]/g, '') : value } : service));

  return (
    <View style={s.container}>
      <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <Text style={{fontSize: 20, color: COLORS.text}}>←</Text>
        </TouchableOpacity>
        <Text style={s.title}>Profile</Text>
        <View style={{width:40}} />
      </View>

      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.avatarContainer}>
          <Text style={{fontSize: 50}}>{user?.role === 'mechanic' ? '🔧' : '👤'}</Text>
        </View>

        <View style={s.card}>
          <Text style={s.sectionTitle}>Account details</Text>
          <Text style={s.label}>Full Name</Text>
          <TextInput value={name} onChangeText={setName} style={s.input} placeholder="Your name" />
          <Text style={s.label}>Phone Number</Text>
          <Text style={s.value}>{user?.phone || 'N/A'}</Text>
          <Text style={s.label}>Account Type</Text>
          <Text style={s.value}>{user?.role === 'mechanic' ? 'Mechanic' : 'Customer'}</Text>

          {user?.role === 'mechanic' ? (
            <>
              <Text style={s.sectionTitle}>Workshop</Text>
              <Text style={s.label}>Profile Photo URL</Text>
              <TextInput value={profilePhoto} onChangeText={setProfilePhoto} style={s.input} placeholder="https://..." />
              <Text style={s.label}>Shop Name</Text>
              <TextInput value={shopName} onChangeText={setShopName} style={s.input} placeholder="Workshop name" />
              <Text style={s.label}>Short Bio</Text>
              <TextInput value={bio} onChangeText={setBio} style={s.input} placeholder="Tell customers about your experience" multiline />
              <Text style={s.label}>Years of Experience</Text>
              <TextInput value={experience} onChangeText={setExperience} style={s.input} keyboardType="numeric" placeholder="0" />
              <Text style={s.label}>Specializations (comma separated)</Text>
              <TextInput value={specializations} onChangeText={setSpecializations} style={s.input} placeholder="Engine repair, brakes" />
              <Text style={s.label}>Vehicle Types (comma separated)</Text>
              <TextInput value={vehicleTypes} onChangeText={setVehicleTypes} style={s.input} placeholder="bike, car" />
              <Text style={s.label}>Languages (comma separated)</Text>
              <TextInput value={languages} onChangeText={setLanguages} style={s.input} placeholder="English, Hindi" />
              <Text style={s.label}>Service Area</Text>
              <TextInput value={serviceArea} onChangeText={setServiceArea} style={s.input} placeholder="Locations you cover" />
              <Text style={s.label}>Availability</Text>
              <View style={s.row}>{['online', 'busy', 'offline'].map(status => <TouchableOpacity key={status} style={[s.statusButton, mechanicProfile?.availabilityStatus === status && s.statusSelected]} onPress={async () => { try { const response = await mechanicAPI.toggleAvailability({ availabilityStatus: status }); setMechanicProfile(response.data.mechanic); } catch (error) { showAlert('Error', error.message); } }}><Text style={s.statusText}>{status}</Text></TouchableOpacity>)}</View>
              <Text style={s.label}>Working Hours</Text>
              <View style={s.row}><TextInput value={start} onChangeText={setStart} style={[s.input, s.half]} placeholder="09:00" /><Text style={s.to}>to</Text><TextInput value={end} onChangeText={setEnd} style={[s.input, s.half]} placeholder="18:00" /></View>
              <Text style={s.sectionTitle}>Services and pricing</Text>
              {services.map((service, index) => <View style={s.serviceRow} key={`${service.name}-${index}`}><TextInput value={service.name} onChangeText={value => updateService(index, 'name', value)} style={[s.input, s.serviceName]} placeholder="Service" /><TextInput value={String(service.price)} onChangeText={value => updateService(index, 'price', value)} style={[s.input, s.price]} keyboardType="numeric" placeholder="Price" /><TouchableOpacity onPress={() => setServices(current => current.filter((_, serviceIndex) => serviceIndex !== index))}><Text style={s.remove}>Remove</Text></TouchableOpacity></View>)}
              <Button title="Add service" onPress={() => setServices(current => [...current, { name: '', price: 0 }])} variant="outline" size="small" />
            </>
          ) : (
            <>
              <Text style={s.sectionTitle}>Saved address</Text>
              <TextInput value={address} onChangeText={setAddress} style={s.input} placeholder="Home or service location" multiline />
              <Text style={s.sectionTitle}>Emergency contact</Text>
              <TextInput value={emergencyName} onChangeText={setEmergencyName} style={s.input} placeholder="Contact name" />
              <TextInput value={emergencyPhone} onChangeText={setEmergencyPhone} style={s.input} placeholder="10-digit phone number" keyboardType="phone-pad" maxLength={10} />
              <TextInput value={emergencyRelationship} onChangeText={setEmergencyRelationship} style={s.input} placeholder="Relationship" />
            </>
          )}
        </View>

        <Button title={saving ? 'Saving...' : 'Save changes'} onPress={save} disabled={saving} size="large" style={{marginTop: 20}} />

        <Button 
          title="Logout" 
          onPress={async () => {
            await logout();
            navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
          }} 
          variant="outline" 
          size="large" 
          style={{marginTop: 32, borderColor: COLORS.danger}}
          textStyle={{color: COLORS.danger}}
        />
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20 },
  backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.backgroundDark, alignItems: 'center', justifyContent: 'center' },
  title: { ...FONTS.bold, fontSize: 20, color: COLORS.text },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  avatarContainer: { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.primaryGlow, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 32, ...SHADOWS.medium },
  card: { backgroundColor: COLORS.backgroundDark, borderRadius: 16, padding: 20 },
  sectionTitle: { ...FONTS.bold, fontSize: SIZES.md, color: COLORS.text, marginTop: 4, marginBottom: 16 },
  label: { ...FONTS.medium, fontSize: SIZES.sm, color: COLORS.textSecondary },
  value: { ...FONTS.bold, fontSize: SIZES.md, color: COLORS.text, marginTop: 4 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 16 },
  input: { backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, color: COLORS.text, paddingHorizontal: 12, paddingVertical: 10, marginTop: 6, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center' },
  half: { flex: 1 },
  to: { color: COLORS.textSecondary, marginHorizontal: 8 },
  serviceRow: { flexDirection: 'row', alignItems: 'center' },
  serviceName: { flex: 1, marginRight: 6 },
  price: { width: 75, marginRight: 6 },
  remove: { color: COLORS.danger, fontSize: 12 },
  statusButton: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, alignItems: 'center', marginRight: 6 },
  statusSelected: { backgroundColor: COLORS.primaryGlow, borderColor: COLORS.primary },
  statusText: { color: COLORS.text, textTransform: 'capitalize' },
});

export default ProfileScreen;
