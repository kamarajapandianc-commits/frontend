import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, DashboardCard, GPSStatusPanel, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function DashboardScreen() {
  const {
    isTamil,
    toggleLanguage,
    currentOfficer,
    properties,
    bills,
    payments,
    visits,
    locationHook
  } = useApp();
  
  const router = useRouter();
  const responsive = useResponsive();

  // 1. Calculate stats dynamically
  const totalHouses = properties.length;
  
  // Calculate fully paid properties
  const fullyPaidCount = properties.filter(prop => {
    const propBills = bills.filter(b => b.propertyId === prop.id);
    if (propBills.length === 0) return true;
    return propBills.every(b => b.pendingAmount === 0);
  }).length;
  
  const pendingCount = totalHouses - fullyPaidCount;

  // Total pending tax amount
  const totalPendingAmount = bills.reduce((acc, b) => acc + b.pendingAmount, 0);

  // Today's payments collection sum
  const todayStr = new Date().toISOString().substring(0, 10);
  const todayCollection = payments
    .filter(p => p.paymentDate.startsWith(todayStr))
    .reduce((acc, p) => acc + p.amount, 0);

  // Monthly collection sum
  const monthStr = new Date().toISOString().substring(0, 7); // YYYY-MM
  const monthlyCollection = payments
    .filter(p => p.paymentDate.startsWith(monthStr))
    .reduce((acc, p) => acc + p.amount, 0);

  // Today's visits sum
  const todayVisits = visits.filter(v => v.visitedAt.startsWith(todayStr)).length;

  const quickActions = [
    { name: 'Identify House', icon: 'camera-scan', route: '/property/identify', color: Colors.primary },
    { name: 'Add New House', icon: 'home-plus', route: '/property/add', color: Colors.secondary },
    { name: 'Nearby Houses', icon: 'map-marker-distance', route: '/(tabs)/nearby', color: Colors.blue },
    { name: 'Property Map', icon: 'map-legend', route: '/(tabs)/map', color: Colors.accent },
    { name: 'Pending Bills', icon: 'file-document-multiple-outline', route: '/reports/defaulters', color: Colors.pending },
    { name: 'Visits', icon: 'calendar-check', route: '/visits', color: Colors.primary },
    { name: 'Complaints', icon: 'alert-circle-outline', route: '/complaints', color: Colors.partial },
    { name: 'Notices', icon: 'email-alert-outline', route: '/notices', color: Colors.pending },
    { name: 'Reports', icon: 'chart-bar', route: '/reports', color: Colors.blue },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title={currentOfficer?.panchayat || 'Town Panchayat'}
        subtitle={`${translate('Active Officer', isTamil)}: ${currentOfficer?.name || 'Officer'}`}
        isTamil={isTamil}
        onToggleLang={toggleLanguage}
      />
      
      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        {/* GPS Live Tracking Header */}
        <GPSStatusPanel
          latitude={locationHook.location?.latitude || null}
          longitude={locationHook.location?.longitude || null}
          accuracy={locationHook.location?.accuracy || null}
          isSimulated={locationHook.isSimulated}
          loading={locationHook.loading}
          isTamil={isTamil}
          onRefresh={locationHook.refreshLocation}
        />

        {/* Dashboard Grid */}
        <Text style={styles.sectionTitle}>{translate('Statistics Overview', isTamil)}</Text>
        <View style={styles.statsGrid}>
          <DashboardCard
            title="Total Houses"
            value={totalHouses}
            icon="home-group"
            color={Colors.primary}
            isTamil={isTamil}
          />
          <DashboardCard
            title="Fully Paid"
            value={fullyPaidCount}
            icon="checkbox-marked-circle-outline"
            color={Colors.paid}
            isTamil={isTamil}
          />
          <DashboardCard
            title="Pending Payments"
            value={`₹${totalPendingAmount.toLocaleString()}`}
            icon="alert-circle-outline"
            color={Colors.pending}
            isTamil={isTamil}
          />
          <DashboardCard
            title="Today Collection"
            value={`₹${todayCollection.toLocaleString()}`}
            icon="cash-multiple"
            color={Colors.paid}
            isTamil={isTamil}
          />
          <DashboardCard
            title="Monthly Collection"
            value={`₹${monthlyCollection.toLocaleString()}`}
            icon="currency-inr"
            color={Colors.blue}
            isTamil={isTamil}
          />
          <DashboardCard
            title="Visits Today"
            value={todayVisits}
            icon="account-clock"
            color={Colors.partial}
            isTamil={isTamil}
          />
        </View>

        {/* Quick Actions Panel */}
        <Text style={styles.sectionTitle}>{translate('Quick Actions', isTamil)}</Text>
        <View style={styles.actionsGrid}>
          {quickActions.map((action, idx) => (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.7}
              onPress={() => {
                // Support routing correctly
                if (action.route.startsWith('/(tabs)')) {
                  router.push(action.route as any);
                } else if (action.route === '/reports') {
                  // Direct to reports
                  router.push('/reports' as any);
                } else if (action.route === '/reports/defaulters') {
                  router.push('/reports?tab=defaulters' as any);
                } else if (action.route === '/visits') {
                  router.push('/visits' as any);
                } else if (action.route === '/complaints') {
                  router.push('/complaints' as any);
                } else if (action.route === '/notices') {
                  router.push('/notices' as any);
                } else {
                  router.push(action.route as any);
                }
              }}
              style={[
                styles.actionItem,
                {
                  width: responsive.isTablet ? '23.5%' : responsive.isPhone && responsive.width > 500 ? '31.5%' : '48%',
                  borderBottomColor: action.color,
                  borderBottomWidth: 3,
                }
              ]}
            >
              <View style={[styles.actionIconBg, { backgroundColor: action.color + '10' }]}>
                <MaterialCommunityIcons name={action.icon as any} size={28} color={action.color} />
              </View>
              <Text style={styles.actionLabel}>{translate(action.name, isTamil)}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 8,
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  actionItem: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  actionIconBg: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
  },
});
