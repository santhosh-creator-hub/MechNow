import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, TouchableOpacity, StatusBar, Alert,
} from 'react-native';
import { COLORS, FONTS, SIZES } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';

const RegisterScreen = ({ navigation }) => {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [shopName, setShopName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = 'Name is required';
    if (!phone.trim()) e.phone = 'Phone is required';
    else if (phone.length !== 10) e.phone = 'Enter 10 digits';
    if (!password.trim()) e.password = 'Password is required';
    else if (password.length < 6) e.password = 'Min 6 characters';
    if (role === 'mechanic' && !shopName.trim()) e.shopName = 'Shop name required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await register(name, phone, password, role, shopName);
      if (!result.success) {
        Platform.OS === 'web' ? alert(result.message) : Alert.alert('Failed', result.message);
      } else {
        const msg = 'Account created successfully! Please login.';
        Platform.OS === 'web' ? alert(msg) : Alert.alert('Success', msg);
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      }
    } catch { 
      Platform.OS === 'web' ? alert('Something went wrong.') : Alert.alert('Error', 'Something went wrong.'); 
    }
    finally { setLoading(false); }
  };

  return (
    <View style={s.container}>
      <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex:1}}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={s.back} onPress={() => navigation.goBack()}>
            <Text style={{fontSize:20,color:COLORS.text}}>←</Text>
          </TouchableOpacity>
          <Text style={s.title}>Create Account</Text>
          <Text style={s.subtitle}>Join MechNow for instant roadside help</Text>

          {/* Role */}
          <View style={s.roleRow}>
            {['customer','mechanic'].map(r => (
              <TouchableOpacity key={r} style={[s.roleCard, role===r && s.roleActive]} onPress={() => setRole(r)} activeOpacity={0.8}>
                <Text style={{fontSize:28,marginBottom:6}}>{r==='customer'?'🚗':'🔧'}</Text>
                <Text style={[s.roleText, role===r && {color:COLORS.primary}]}>{r.charAt(0).toUpperCase()+r.slice(1)}</Text>
                <Text style={s.roleDesc}>{r==='customer'?'Need help':'Offer help'}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input label="Full Name" placeholder="Your name" value={name} onChangeText={t=>{setName(t);errors.name&&setErrors({...errors,name:null})}} error={errors.name} icon={<Text style={{fontSize:18}}>👤</Text>} />
          <Input label="Phone" placeholder="10-digit number" value={phone} onChangeText={t=>{setPhone(t.replace(/[^0-9]/g,''));errors.phone&&setErrors({...errors,phone:null})}} keyboardType="phone-pad" maxLength={10} error={errors.phone} icon={<Text style={{fontSize:18}}>📱</Text>} />
          <Input label="Password" placeholder="Min 6 characters" value={password} onChangeText={t=>{setPassword(t);errors.password&&setErrors({...errors,password:null})}} secureTextEntry error={errors.password} icon={<Text style={{fontSize:18}}>🔒</Text>} />
          {role==='mechanic' && <Input label="Shop Name" placeholder="Your workshop name" value={shopName} onChangeText={t=>{setShopName(t);errors.shopName&&setErrors({...errors,shopName:null})}} error={errors.shopName} icon={<Text style={{fontSize:18}}>🏪</Text>} />}

          <Button title="Create Account" onPress={handleRegister} loading={loading} variant="primary" size="large" style={{marginTop:16}} />

          <View style={s.loginRow}>
            <Text style={s.loginText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.loginLink}>Sign In</Text></TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:COLORS.background },
  scroll: { flexGrow:1, paddingHorizontal:24, paddingTop:60, paddingBottom:40 },
  back: { width:40,height:40,borderRadius:12,backgroundColor:COLORS.backgroundDark,alignItems:'center',justifyContent:'center',marginBottom:20 },
  title: { ...FONTS.bold, fontSize:30, color:COLORS.text, marginBottom:8 },
  subtitle: { ...FONTS.regular, fontSize:SIZES.base, color:COLORS.textSecondary, marginBottom:24 },
  roleRow: { flexDirection:'row', gap:12, marginBottom:24 },
  roleCard: { flex:1, alignItems:'center', paddingVertical:20, backgroundColor:COLORS.backgroundDark, borderRadius:16, borderWidth:2, borderColor:'transparent' },
  roleActive: { borderColor:COLORS.primary, backgroundColor:COLORS.primaryGlow },
  roleText: { ...FONTS.semiBold, fontSize:SIZES.base, color:COLORS.text },
  roleDesc: { ...FONTS.regular, fontSize:SIZES.xs, color:COLORS.textLight, marginTop:2 },
  loginRow: { flexDirection:'row', justifyContent:'center', marginTop:24 },
  loginText: { ...FONTS.regular, fontSize:SIZES.md, color:COLORS.textSecondary },
  loginLink: { ...FONTS.bold, fontSize:SIZES.md, color:COLORS.primary },
});

export default RegisterScreen;
