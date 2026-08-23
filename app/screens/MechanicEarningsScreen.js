import React, { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';
import { mechanicAPI } from '../services/api';
import socketService from '../services/socket';
import MechanicBottomNav from '../components/MechanicBottomNav';
import Button from '../components/Button';

const formatDate = value => value ? new Date(value).toLocaleDateString() : 'Date unavailable';
const formatAmount = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const MechanicEarningsScreen = ({ navigation }) => {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState('week');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setError('');
      const response = await mechanicAPI.getEarnings();
      setData(response.data);
    } catch (loadError) {
      setError(loadError.message || 'Unable to load earnings.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    const refresh = event => { if (event.requestId) load(); };
    socketService.on('payment-success', refresh);
    socketService.on('request-status-update', refresh);
    return () => {
      socketService.off('payment-success', refresh);
      socketService.off('request-status-update', refresh);
    };
  }, []);

  const navigate = section => {
    if (section === 'home') navigation.navigate('MechanicDashboard');
    if (section === 'jobs') navigation.navigate('MechanicJobs');
    if (section === 'profile') navigation.navigate('Profile');
  };

  if (loading) return <View style={s.state}><ActivityIndicator color={COLORS.primary} /><Text style={s.muted}>Loading earnings...</Text></View>;
  if (error) return <View style={s.state}><Text style={s.error}>{error}</Text><Button title="Retry" onPress={() => { setLoading(true); load(); }} variant="outline" size="small" /></View>;

  const overview = data?.overview || {};
  const chartValues = Object.entries(data?.chart?.[period] || {});
  const maxValue = Math.max(...chartValues.map(([, value]) => value), 1);

  return <View style={s.container}>
    <View style={s.header}><TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.back}>←</Text></TouchableOpacity><View><Text style={s.title}>Earnings</Text><Text style={s.subtitle}>Confirmed payments only</Text></View><View style={{ width: 28 }} /></View>
    <ScrollView contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}>
      <View style={s.overview}>{[['Total', overview.total], ['Today', overview.today], ['This week', overview.week], ['This month', overview.month]].map(([label, value]) => <View style={s.overviewItem} key={label}><Text style={s.overviewValue}>{formatAmount(value)}</Text><Text style={s.muted}>{label}</Text></View>)}</View>
      <View style={s.card}><Text style={s.cardTitle}>Earnings trend</Text><View style={s.periods}>{['week', 'month', 'year'].map(value => <TouchableOpacity key={value} style={[s.period, period === value && s.periodActive]} onPress={() => setPeriod(value)}><Text style={[s.periodText, period === value && s.periodTextActive]}>{value[0].toUpperCase() + value.slice(1)}</Text></TouchableOpacity>)}</View><View style={s.chart}>{chartValues.length ? chartValues.map(([label, value]) => <View style={s.chartItem} key={label}><View style={[s.bar, { height: Math.max(4, (value / maxValue) * 110) }]} /><Text style={s.chartLabel}>{period === 'week' ? label.slice(5) : label}</Text></View>) : <Text style={s.muted}>No confirmed earnings for this period.</Text>}</View></View>
      <View style={s.breakdown}><View style={s.card}><Text style={s.cardTitle}>Online payments</Text><Text style={s.breakdownValue}>{formatAmount(data?.breakdown?.online)}</Text></View><View style={s.card}><Text style={s.cardTitle}>Cash payments</Text><Text style={s.breakdownValue}>{formatAmount(data?.breakdown?.cash)}</Text></View></View>
      <View style={s.card}><Text style={s.cardTitle}>Recent transactions</Text>{data?.transactions?.length ? data.transactions.map(transaction => <View style={s.transaction} key={transaction._id}><View style={{ flex: 1 }}><Text style={s.transactionTitle}>{transaction.serviceName || transaction.issueType || 'Service'}</Text><Text style={s.muted}>{transaction.customerId?.name || 'Customer'} · {formatDate(transaction.payment?.paidAt)}</Text></View><View><Text style={s.transactionAmount}>{formatAmount(transaction.amount)}</Text><Text style={s.paid}>{transaction.payment?.method || 'Paid'}</Text></View></View>) : <Text style={s.muted}>No confirmed transactions yet.</Text>}</View>
    </ScrollView>
    <MechanicBottomNav active="earnings" onSelect={navigate} />
  </View>;
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  back: { fontSize: 26, color: COLORS.text }, title: { ...FONTS.bold, fontSize: SIZES.xl, color: COLORS.text, textAlign: 'center' }, subtitle: { color: COLORS.textSecondary, fontSize: SIZES.sm, marginTop: 3, textAlign: 'center' },
  content: { padding: 16, paddingBottom: 90 }, overview: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: COLORS.backgroundDark, borderRadius: 14, paddingVertical: 8, marginBottom: 16, ...SHADOWS.small }, overviewItem: { width: '50%', padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border }, overviewValue: { ...FONTS.bold, color: COLORS.text, fontSize: 18 }, muted: { color: COLORS.textSecondary, fontSize: SIZES.sm, marginTop: 4 }, card: { backgroundColor: COLORS.backgroundDark, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border }, cardTitle: { ...FONTS.bold, color: COLORS.text, fontSize: SIZES.base, marginBottom: 12 }, periods: { flexDirection: 'row', gap: 8, marginBottom: 16 }, period: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 18, paddingVertical: 8, alignItems: 'center' }, periodActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary }, periodText: { color: COLORS.textSecondary, fontSize: SIZES.sm }, periodTextActive: { color: COLORS.textWhite }, chart: { minHeight: 140, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8 }, chartItem: { alignItems: 'center', justifyContent: 'flex-end', flex: 1, maxWidth: 42 }, bar: { width: 22, borderRadius: 5, backgroundColor: COLORS.primary }, chartLabel: { color: COLORS.textSecondary, fontSize: 9, marginTop: 6 }, breakdown: { flexDirection: 'row', gap: 10 }, breakdownValue: { ...FONTS.bold, color: COLORS.primary, fontSize: 20 }, transaction: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: COLORS.border }, transactionTitle: { ...FONTS.semiBold, color: COLORS.text }, transactionAmount: { ...FONTS.bold, color: COLORS.text, textAlign: 'right' }, paid: { color: COLORS.success, fontSize: 10, textAlign: 'right', marginTop: 3 }, error: { color: COLORS.danger, marginBottom: 12, textAlign: 'center' }, state: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }
});

export default MechanicEarningsScreen;
