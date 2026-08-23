import React, { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';
import { mechanicAPI } from '../services/api';
import socketService from '../services/socket';
import MechanicBottomNav from '../components/MechanicBottomNav';
import Button from '../components/Button';

const FILTERS = ['all', 'active', 'completed', 'cancelled'];
const activeStatuses = ['accepted', 'arriving', 'in-progress', 'payment_pending', 'paid'];
const statusLabel = status => status.replace('_', ' ').replace('-', ' ');
const dateLabel = value => value ? new Date(value).toLocaleString() : 'Date unavailable';

const MechanicJobsScreen = ({ navigation }) => {
  const [filter, setFilter] = useState('all');
  const [jobs, setJobs] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, completed: 0, cancelled: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadJobs = async (selectedFilter = filter) => {
    try {
      setError('');
      const response = await mechanicAPI.getJobs(selectedFilter);
      setJobs(response.data.jobs || []);
      setSummary(response.data.summary || summary);
    } catch (loadError) {
      setError(loadError.message || 'Unable to load jobs.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadJobs();
    const refresh = data => {
      if (data.requestId) loadJobs();
    };
    socketService.on('request-status-update', refresh);
    socketService.on('payment-success', refresh);
    return () => {
      socketService.off('request-status-update', refresh);
      socketService.off('payment-success', refresh);
    };
  }, [filter]);

  const selectFilter = value => { setFilter(value); setLoading(true); };
  const navigate = section => {
    if (section === 'home') navigation.navigate('MechanicDashboard');
    if (section === 'earnings') navigation.navigate('MechanicEarnings');
    if (section === 'profile') navigation.navigate('Profile');
  };

  return <View style={s.container}>
    <View style={s.header}><TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.back}>←</Text></TouchableOpacity><View><Text style={s.title}>My Jobs</Text><Text style={s.subtitle}>Your service history</Text></View><View style={{ width: 28 }} /></View>
    <ScrollView contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadJobs(); }} tintColor={COLORS.primary} />}>
      <View style={s.summary}>{[['Total Jobs', summary.total], ['Active', summary.active], ['Completed', summary.completed], ['Cancelled', summary.cancelled]].map(([label, value]) => <View style={s.stat} key={label}><Text style={s.statValue}>{value}</Text><Text style={s.statLabel}>{label}</Text></View>)}</View>
      <View style={s.earningsBanner}><Text style={s.earningsLabel}>Confirmed earnings from finished work</Text><Text style={s.earningsValue}>₹{Number(summary.earnings || 0).toLocaleString('en-IN')}</Text></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{FILTERS.map(value => <TouchableOpacity key={value} style={[s.filter, filter === value && s.filterActive]} onPress={() => selectFilter(value)}><Text style={[s.filterText, filter === value && s.filterTextActive]}>{value[0].toUpperCase() + value.slice(1)}</Text></TouchableOpacity>)}</ScrollView>
      {loading ? <View style={s.state}><ActivityIndicator color={COLORS.primary} /><Text style={s.muted}>Loading jobs...</Text></View> : error ? <View style={s.state}><Text style={s.error}>{error}</Text><Button title="Retry" onPress={() => { setLoading(true); loadJobs(); }} variant="outline" size="small" /></View> : jobs.length === 0 ? <View style={s.state}><Text style={s.emptyTitle}>No jobs found</Text><Text style={s.muted}>Jobs matching this filter will appear here.</Text></View> : jobs.map(job => <JobCard job={job} key={job._id} />)}
    </ScrollView>
    <MechanicBottomNav active="jobs" onSelect={navigate} />
  </View>;
};

const JobCard = ({ job }) => {
  const paid = job.payment?.status === 'paid';
  const active = activeStatuses.includes(job.status);
  return <View style={s.card}><View style={s.cardHeader}><Text style={s.service}>{job.serviceName || job.issueType || 'Service request'}</Text><View style={[s.badge, { backgroundColor: active ? COLORS.warningLight : job.status === 'completed' ? COLORS.successLight : COLORS.dangerLight }]}><Text style={[s.badgeText, { color: active ? COLORS.warning : job.status === 'completed' ? COLORS.success : COLORS.danger }]}>{statusLabel(job.status)}</Text></View></View><Text style={s.customer}>{job.customerId?.name || 'Customer unavailable'}</Text><Text style={s.detail}>Vehicle: {job.vehicleType || 'Not provided'} · Requested {dateLabel(job.createdAt)}</Text>{job.completedAt && <Text style={s.detail}>Finished: {dateLabel(job.completedAt)}</Text>}<Text style={s.detail}>Location: {job.customerLocation?.address || `${job.customerLocation?.lat || 'Unknown'}, ${job.customerLocation?.lng || 'unknown'}`}</Text><Text style={s.jobId}>Job ID: {job._id}</Text><View style={s.paymentRow}><Text style={s.detail}>Payment: {paid ? 'Paid' : 'Pending'}{job.payment?.method ? ` · ${job.payment.method}` : ''}</Text><Text style={s.amount}>{paid ? `₹${job.amount || 0}` : 'Not earned'}</Text></View></View>;
};

const s = StyleSheet.create({ container: { flex: 1, backgroundColor: COLORS.background }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: COLORS.border }, back: { fontSize: 26, color: COLORS.text }, title: { ...FONTS.bold, fontSize: SIZES.xl, color: COLORS.text, textAlign: 'center' }, subtitle: { color: COLORS.textSecondary, fontSize: SIZES.sm, marginTop: 3, textAlign: 'center' }, content: { padding: 16, paddingBottom: 90 }, summary: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.backgroundDark, borderRadius: 14, paddingVertical: 16, marginBottom: 12, ...SHADOWS.small }, stat: { flex: 1, alignItems: 'center', borderRightWidth: 1, borderRightColor: COLORS.border }, statValue: { ...FONTS.bold, color: COLORS.text, fontSize: 18 }, statLabel: { color: COLORS.textSecondary, fontSize: 10, marginTop: 4 }, earningsBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.successLight, borderRadius: 12, padding: 14, marginBottom: 16 }, earningsLabel: { flex: 1, color: COLORS.success, ...FONTS.medium, fontSize: SIZES.sm }, earningsValue: { color: COLORS.success, ...FONTS.bold, fontSize: SIZES.lg }, filters: { gap: 8, paddingBottom: 16 }, filter: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 9 }, filterActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary }, filterText: { color: COLORS.textSecondary, ...FONTS.medium }, filterTextActive: { color: COLORS.textWhite }, card: { backgroundColor: COLORS.backgroundDark, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border }, cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }, service: { ...FONTS.bold, color: COLORS.text, fontSize: SIZES.base, flex: 1 }, badge: { borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 }, badgeText: { ...FONTS.semiBold, fontSize: 10, textTransform: 'capitalize' }, customer: { ...FONTS.semiBold, color: COLORS.text, marginTop: 10 }, detail: { color: COLORS.textSecondary, fontSize: SIZES.sm, marginTop: 7 }, jobId: { color: COLORS.textLight, fontSize: 10, marginTop: 10 }, paymentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border }, amount: { ...FONTS.bold, color: COLORS.primary, fontSize: SIZES.base }, state: { alignItems: 'center', paddingVertical: 50 }, muted: { color: COLORS.textSecondary, marginTop: 8, textAlign: 'center' }, error: { color: COLORS.danger, textAlign: 'center', marginBottom: 12 }, emptyTitle: { ...FONTS.bold, color: COLORS.text, fontSize: SIZES.lg },
});

export default MechanicJobsScreen;
