import React from 'react';
import { View, Text, StyleSheet, StatusBar, Linking } from 'react-native';
import CONFIG from '../utils/config';
import { COLORS, FONTS, SIZES } from '../utils/theme';
import Button from '../components/Button';

const ServiceCompletedScreen = ({ navigation, route }) => {
  const { request } = route.params || {};

  return (
    <View style={s.container}>
      <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
      <View style={s.content}>
        <View style={s.checkCircle}>
          <Text style={{fontSize:56}}>🎉</Text>
        </View>
        <Text style={s.title}>Payment Pending</Text>
        <Text style={s.subtitle}>Your vehicle has been fixed. Complete payment to close the service.</Text>

        <View style={s.summaryCard}>
          <Text style={s.summaryTitle}>Service Summary</Text>
          <View style={s.row}><Text style={s.label}>Vehicle</Text><Text style={s.value}>{request?.vehicleType || 'N/A'}</Text></View>
          <View style={s.divider} />
          <View style={s.row}><Text style={s.label}>Issue</Text><Text style={[s.value,{color:COLORS.primary}]}>{request?.issueType || 'N/A'}</Text></View>
          <View style={s.divider} />
          <View style={s.row}><Text style={s.label}>Status</Text><Text style={[s.value,{color:COLORS.warning}]}>Payment Pending</Text></View>
        </View>

        {request?.payment?.orderId ? (
          <Button
            title="Pay Now"
            onPress={() => {
              const url = `${CONFIG.API_BASE_URL}/payment.html?requestId=${request._id}`;
              Linking.openURL(url).catch(err => console.error('Open payment URL error', err));
            }}
            variant="secondary"
            size="large"
            style={{width:'100%',marginTop:24}}
          />
        ) : <Text style={s.subtitle}>Payment order is being prepared. Please refresh shortly.</Text>}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:COLORS.background },
  content: { flex:1, alignItems:'center', justifyContent:'center', paddingHorizontal:32 },
  checkCircle: { width:120,height:120,borderRadius:60,backgroundColor:COLORS.successLight,alignItems:'center',justifyContent:'center',marginBottom:24 },
  title: { ...FONTS.bold, fontSize:28, color:COLORS.text, textAlign:'center' },
  subtitle: { ...FONTS.regular, fontSize:SIZES.base, color:COLORS.textSecondary, textAlign:'center', marginTop:8 },
  summaryCard: { backgroundColor:COLORS.backgroundDark, borderRadius:16, padding:20, marginTop:32, width:'100%' },
  summaryTitle: { ...FONTS.semiBold, fontSize:SIZES.lg, color:COLORS.text, marginBottom:12 },
  row: { flexDirection:'row', justifyContent:'space-between', paddingVertical:10 },
  label: { ...FONTS.medium, fontSize:SIZES.md, color:COLORS.textSecondary },
  value: { ...FONTS.semiBold, fontSize:SIZES.md, color:COLORS.text },
  divider: { height:1, backgroundColor:COLORS.border },
});

export default ServiceCompletedScreen;
