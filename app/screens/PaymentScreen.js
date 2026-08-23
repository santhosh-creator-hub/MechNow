import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Linking } from 'react-native';
import { COLORS, FONTS, SIZES } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import socketService from '../services/socket';
import { requestAPI } from '../services/api';
import Button from '../components/Button';
import { showAlert } from '../utils/alert';
import CONFIG from '../utils/config';

const PaymentScreen = ({ navigation, route }) => {
  const { requestId } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!requestId) {
      showAlert('Error', 'Missing request ID');
      navigation.replace('CustomerHome');
      return;
    }

    loadRequest();

    const handlePaymentSuccess = (data) => {
      if (data.requestId === requestId) {
        setMessage('Payment successful. Redirecting...');
        setTimeout(() => navigation.replace('CustomerHome'), 1200);
      }
    };

    socketService.on('payment-success', handlePaymentSuccess);

    return () => {
      socketService.off('payment-success', handlePaymentSuccess);
    };
  }, [requestId]);

  const loadRequest = async () => {
    setLoading(true);
    try {
      const res = await requestAPI.getById(requestId);
      if (res.success && res.data && res.data.request) {
        setRequest(res.data.request);
      } else {
        showAlert('Error', 'Failed to load request');
      }
    } catch (error) {
      showAlert('Error', error.message || 'Failed to load request');
    } finally {
      setLoading(false);
    }
  };

  const openHostedPayment = async () => {
    if (!request) return;
    // Prevent duplicate payment if already paid
    if (request.payment && request.payment.status === 'paid') {
      setMessage('Payment already completed.');
      return;
    }

    const url = `${CONFIG.API_BASE_URL}/payment.html?requestId=${requestId}`;
    try {
      setProcessing(true);
      await Linking.openURL(url);
      // After user completes or closes the hosted page, we rely on socket event to notify success.
      // Also poll once to refresh state after returning focus.
      setTimeout(() => loadRequest(), 1500);
    } catch (err) {
      showAlert('Error', 'Unable to open payment window.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return (
    <View style={s.container}><ActivityIndicator size="large" color={COLORS.primary} /></View>
  );

  if (!request) return (
    <View style={s.container}><Text style={s.text}>Request not found.</Text></View>
  );

  const paid = request.status === 'paid' || request.payment?.status === 'paid';
  const amountPaise = request.payment?.amount || (request.amount ? Math.round(request.amount * 100) : 0);
  const amountRupees = (amountPaise / 100).toFixed(2);
  const priceBreakdown = request?.priceBreakdown;

  return (
    <View style={s.container}>
      <View style={s.card}>
        <Text style={s.title}>Payment</Text>
        <Text style={s.subtitle}>Request: {request._id}</Text>
        <View style={{height:16}} />
        <Text style={s.amount}>₹ {amountRupees}</Text>
        <Text style={s.note}>{paid ? 'Payment already completed.' : 'Complete payment to finish this service.'}</Text>

        {priceBreakdown ? (
          <View style={s.breakdownCard}>
            <Text style={s.breakdownTitle}>Locked price breakdown</Text>
            <View style={s.breakdownRow}><Text style={s.breakdownLabel}>Service</Text><Text style={s.breakdownValue}>₹{priceBreakdown.basePrice}</Text></View>
            <View style={s.breakdownRow}><Text style={s.breakdownLabel}>Travel</Text><Text style={s.breakdownValue}>₹{priceBreakdown.travelCharge}</Text></View>
            <View style={s.breakdownRow}><Text style={s.breakdownLabel}>Parts</Text><Text style={s.breakdownValue}>₹{priceBreakdown.partsCost}</Text></View>
            <View style={s.breakdownRow}><Text style={s.breakdownLabel}>Emergency</Text><Text style={s.breakdownValue}>₹{priceBreakdown.emergencyCharge}</Text></View>
            <View style={s.divider} />
            <View style={s.breakdownRow}><Text style={s.breakdownTotal}>Total</Text><Text style={s.breakdownTotal}>₹{priceBreakdown.totalPrice}</Text></View>
          </View>
        ) : null}

        {message ? <Text style={s.message}>{message}</Text> : null}

        {!paid ? (
          <Button title={processing ? 'Opening...' : 'Pay Now'} onPress={openHostedPayment} size="large" variant="primary" style={{marginTop:20}} />
        ) : (
          <Button title="Back to Home" onPress={() => navigation.replace('CustomerHome')} size="large" variant="primary" style={{marginTop:20}} />
        )}

        {!paid && (
          <Button title="Refresh" onPress={loadRequest} size="large" variant="outline" style={{marginTop:12}} />
        )}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:COLORS.background, alignItems:'center', justifyContent:'center', padding:20 },
  card: { width:'100%', maxWidth:520, backgroundColor:COLORS.backgroundDark, padding:20, borderRadius:12, alignItems:'center' },
  title: { ...FONTS.bold, fontSize:24, color:COLORS.text },
  subtitle: { ...FONTS.regular, fontSize:12, color:COLORS.textSecondary, marginTop:6 },
  amount: { ...FONTS.semiBold, fontSize:40, color:COLORS.primary, marginTop:12 },
  note: { ...FONTS.regular, fontSize:14, color:COLORS.textSecondary, marginTop:8 },
  text: { ...FONTS.regular, fontSize:16, color:COLORS.text },
  message: { marginTop:12, color:COLORS.success },
  breakdownCard: { width:'100%', backgroundColor:COLORS.background, borderRadius:12, padding:12, marginTop:16 },
  breakdownTitle: { ...FONTS.semiBold, fontSize:SIZES.sm, color:COLORS.text, marginBottom:8 },
  breakdownRow: { flexDirection:'row', justifyContent:'space-between', paddingVertical:4 },
  breakdownLabel: { ...FONTS.regular, fontSize:SIZES.sm, color:COLORS.textSecondary },
  breakdownValue: { ...FONTS.medium, fontSize:SIZES.sm, color:COLORS.text },
  breakdownTotal: { ...FONTS.semiBold, fontSize:SIZES.sm, color:COLORS.primary },
  divider: { height:1, backgroundColor:COLORS.border, marginVertical:6 },
});

export default PaymentScreen;
