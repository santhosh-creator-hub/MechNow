import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';

const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!phone.trim()) newErrors.phone = 'Phone number is required';
    else if (phone.length !== 10) newErrors.phone = 'Enter a valid 10-digit number';
    if (!password.trim()) newErrors.password = 'Password is required';
    else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const result = await login(phone, password);
      if (!result.success) {
        Platform.OS === 'web' ? alert(result.message) : Alert.alert('Login Failed', result.message);
      } else {
        navigation.replace(result.role === 'mechanic' ? 'MechanicDashboard' : 'CustomerHome');
      }
    } catch (error) {
      Platform.OS === 'web' ? alert('Something went wrong. Please try again.') : Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoRow}>
              <View style={styles.logoIcon}>
                <Text style={styles.logoEmoji}>🔧</Text>
              </View>
              <Text style={styles.logoText}>MechNow</Text>
            </View>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>
              Sign in to request instant roadside help
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Input
              label="Phone Number"
              placeholder="Enter your 10-digit number"
              value={phone}
              onChangeText={(text) => {
                setPhone(text.replace(/[^0-9]/g, ''));
                if (errors.phone) setErrors({ ...errors, phone: null });
              }}
              keyboardType="phone-pad"
              maxLength={10}
              error={errors.phone}
              icon={<Text style={styles.inputIcon}>📱</Text>}
            />

            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: null });
              }}
              secureTextEntry
              error={errors.password}
              icon={<Text style={styles.inputIcon}>🔒</Text>}
            />

            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
              variant="primary"
              size="large"
              style={styles.loginButton}
            />
          </View>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Register link */}
          <View style={styles.registerRow}>
            <Text style={styles.registerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.registerLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SIZES.spacing_xl,
    paddingTop: 80,
    paddingBottom: 40,
  },
  header: {
    marginBottom: SIZES.spacing_xxl,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.spacing_xl,
  },
  logoIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGlow,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SIZES.spacing_sm,
  },
  logoEmoji: {
    fontSize: 22,
  },
  logoText: {
    ...FONTS.bold,
    fontSize: SIZES.xl,
    color: COLORS.primary,
    letterSpacing: 1,
  },
  title: {
    ...FONTS.bold,
    fontSize: 30,
    color: COLORS.text,
    marginBottom: SIZES.spacing_sm,
  },
  subtitle: {
    ...FONTS.regular,
    fontSize: SIZES.base,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  form: {
    marginBottom: SIZES.spacing_xl,
  },
  inputIcon: {
    fontSize: 18,
  },
  loginButton: {
    marginTop: SIZES.spacing_md,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.spacing_xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    ...FONTS.medium,
    fontSize: SIZES.sm,
    color: COLORS.textLight,
    marginHorizontal: SIZES.spacing_base,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerText: {
    ...FONTS.regular,
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
  registerLink: {
    ...FONTS.bold,
    fontSize: SIZES.md,
    color: COLORS.primary,
  },
});

export default LoginScreen;
