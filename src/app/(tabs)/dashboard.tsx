import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, GPSStatusPanel } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function DashboardScreen() {
  const {
    isTamil,
    toggleLanguage,
    currentOfficer,
    properties,
    collections,
    locationHook
  } = useApp();
  
  const router = useRouter();
  const responsive = useResponsive();
  
  const [selectedWard, setSelectedWard] = useState<string>('All');
  const [activeTab, setActiveTab] = useState<'segregated' | 'unsegregated' | 'sms_history'>('segregated');

  // Filter properties and collections by ward
  const propertiesInWard = properties.filter(p => selectedWard === 'All' || p.wardNumber === selectedWard);
  const collectionsInWard = collections.filter(c => selectedWard === 'All' || c.wardNumber === selectedWard);

  // Stats calculation
  const totalHouses = propertiesInWard.length;
  const segregatedCount = collectionsInWard.filter(c => c.isSegregated).length;
  const unsegregatedCount = collectionsInWard.filter(c => !c.isSegregated).length;
  const pendingCount = Math.max(0, totalHouses - collectionsInWard.length);

  // Grouped lists
  const segregatedList = collectionsInWard.filter(c => c.isSegregated);
  const unsegregatedList = collectionsInWard.filter(c => !c.isSegregated);
  const smsHistoryList = collectionsInWard.filter(c => c.smsSent);

  const wardLabel = selectedWard === 'All' ? 'அனைத்து வார்டுகள்' : `வார்டு ${selectedWard}`;
  const cardWidth = responsive.isTablet ? '23.5%' : '48%';

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="உங்கள் குப்பை உங்கள் பொறுப்பு"
        subtitle={`அதிகாரி: ${currentOfficer?.name || 'செல்வம்'} (${currentOfficer?.panchayat ? 'பேரையூர் பேரூராட்சி' : 'பேரூராட்சி'})`}
        isTamil={isTamil}
        onToggleLang={toggleLanguage}
      />
      
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={[styles.responsiveContainer, { padding: responsive.padding }]}>
          {/* GPS Live Tracking Panel */}
          <GPSStatusPanel
            latitude={locationHook.location?.latitude || null}
            longitude={locationHook.location?.longitude || null}
            accuracy={locationHook.location?.accuracy || null}
            isSimulated={locationHook.isSimulated}
            loading={locationHook.loading}
            isTamil={isTamil}
            onRefresh={locationHook.refreshLocation}
          />

          {/* Ward Filter Selector */}
          <View style={styles.wardFilterContainer}>
            <Text style={styles.wardFilterTitle}>வார்டு வடிகட்டி:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wardScroll}>
              {['All', '03', '04', '05'].map(ward => (
                <TouchableOpacity
                  key={ward}
                  onPress={() => setSelectedWard(ward)}
                  style={[styles.wardChip, selectedWard === ward && styles.wardChipActive]}
                >
                  <Text style={[styles.wardChipText, selectedWard === ward && styles.wardChipTextActive]}>
                    {ward === 'All' ? 'அனைத்து வார்டுகள்' : `வார்டு ${ward}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Stats Grid Dashboard */}
          <Text style={styles.sectionTitle}>{wardLabel} - சேகரிப்பு புள்ளிவிவரங்கள்</Text>
          <View style={styles.statsGrid}>
            {/* Total Houses Card */}
            <View style={[styles.statCard, { borderLeftColor: Colors.blue, width: cardWidth }]}>
              <View style={styles.statHeader}>
                <Text style={styles.statLabel}>மொத்த வீடுகள்</Text>
                <View style={[styles.iconBg, { backgroundColor: Colors.blue + '15' }]}>
                  <MaterialCommunityIcons name="home-group" size={20} color={Colors.blue} />
                </View>
              </View>
              <Text style={styles.statVal}>{totalHouses}</Text>
            </View>

            {/* Segregated Card */}
            <View style={[styles.statCard, { borderLeftColor: Colors.paid, width: cardWidth }]}>
              <View style={styles.statHeader}>
                <Text style={styles.statLabel}>பிரித்து வழங்கியவை (ஆம்)</Text>
                <View style={[styles.iconBg, { backgroundColor: Colors.paid + '15' }]}>
                  <MaterialCommunityIcons name="check-decagram-outline" size={20} color={Colors.paid} />
                </View>
              </View>
              <Text style={[styles.statVal, { color: Colors.paid }]}>{segregatedCount}</Text>
            </View>

            {/* Unsegregated Card */}
            <View style={[styles.statCard, { borderLeftColor: Colors.pending, width: cardWidth }]}>
              <View style={styles.statHeader}>
                <Text style={styles.statLabel}>பிரிக்காதவை (இல்லை)</Text>
                <View style={[styles.iconBg, { backgroundColor: Colors.pending + '15' }]}>
                  <MaterialCommunityIcons name="alert-decagram-outline" size={20} color={Colors.pending} />
                </View>
              </View>
              <Text style={[styles.statVal, { color: Colors.pending }]}>{unsegregatedCount}</Text>
            </View>

            {/* Pending Card */}
            <View style={[styles.statCard, { borderLeftColor: Colors.partial, width: cardWidth }]}>
              <View style={styles.statHeader}>
                <Text style={styles.statLabel}>மீதமுள்ள வீடுகள்</Text>
                <View style={[styles.iconBg, { backgroundColor: Colors.partial + '15' }]}>
                  <MaterialCommunityIcons name="clock-outline" size={20} color={Colors.partial} />
                </View>
              </View>
              <Text style={[styles.statVal, { color: Colors.partial }]}>{pendingCount}</Text>
            </View>
          </View>

        {/* Tab Selection */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'segregated' && styles.tabActive, { borderBottomColor: Colors.paid }]}
            onPress={() => setActiveTab('segregated')}
          >
            <Text style={[styles.tabText, activeTab === 'segregated' && styles.tabTextActive, { color: activeTab === 'segregated' ? Colors.paid : Colors.textSecondary }]}>
              வழங்கியவர்கள் ({segregatedList.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'unsegregated' && styles.tabActive, { borderBottomColor: Colors.pending }]}
            onPress={() => setActiveTab('unsegregated')}
          >
            <Text style={[styles.tabText, activeTab === 'unsegregated' && styles.tabTextActive, { color: activeTab === 'unsegregated' ? Colors.pending : Colors.textSecondary }]}>
              வழங்காதவர்கள் ({unsegregatedList.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'sms_history' && styles.tabActive, { borderBottomColor: Colors.blue }]}
            onPress={() => setActiveTab('sms_history')}
          >
            <Text style={[styles.tabText, activeTab === 'sms_history' && styles.tabTextActive, { color: activeTab === 'sms_history' ? Colors.blue : Colors.textSecondary }]}>
              குறுஞ்செய்தி ({smsHistoryList.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* List Content */}
        <View style={styles.listContainer}>
          {activeTab === 'segregated' && (
            segregatedList.length === 0 ? (
              <View style={styles.emptyView}>
                <Ionicons name="checkmark-circle-outline" size={48} color={Colors.paid + '40'} />
                <Text style={styles.emptyText}>இன்று குப்பைகளைப் பிரித்து வழங்கிய வீடுகள் எதுவும் இன்னும் பதிவு செய்யப்படவில்லை.</Text>
              </View>
            ) : (
              segregatedList.map((item) => (
                <View key={item.id} style={styles.itemCard}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemOwnerName}>{item.ownerName}</Text>
                    <Text style={styles.itemAddress}>கதவு எண்: {item.doorNumber}, {item.street}, வார்டு {item.wardNumber}</Text>
                    <Text style={styles.itemPhone}>📞 {item.ownerPhone}</Text>
                    <Text style={styles.itemTime}>🕒 பதிவு நேரம்: {item.collectedAt.substring(11)}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: Colors.paid + '15' }]}>
                    <Text style={[styles.badgeText, { color: Colors.paid }]}>பிரித்து வழங்கப்பட்டது</Text>
                  </View>
                </View>
              ))
            )
          )}

          {activeTab === 'unsegregated' && (
            unsegregatedList.length === 0 ? (
              <View style={styles.emptyView}>
                <Ionicons name="happy-outline" size={48} color={Colors.paid + '40'} />
                <Text style={styles.emptyText}>பிரித்து வழங்காத வீடுகள் எதுவும் இல்லை! அனைத்து வீடுகளும் குப்பைகளைப் பிரித்து வழங்குகின்றனர்.</Text>
              </View>
            ) : (
              unsegregatedList.map((item) => (
                <View key={item.id} style={styles.itemCard}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemOwnerName}>{item.ownerName}</Text>
                    <Text style={styles.itemAddress}>கதவு எண்: {item.doorNumber}, {item.street}, வார்டு {item.wardNumber}</Text>
                    <Text style={styles.itemPhone}>📞 {item.ownerPhone}</Text>
                    <Text style={styles.itemTime}>🕒 பதிவு நேரம்: {item.collectedAt.substring(11)}</Text>
                  </View>
                  <View style={styles.itemRight}>
                    <View style={[styles.badge, { backgroundColor: Colors.pending + '15', marginBottom: 6 }]}>
                      <Text style={[styles.badgeText, { color: Colors.pending }]}>பிரிக்கப்படவில்லை</Text>
                    </View>
                    {item.smsSent && (
                      <View style={styles.smsSentStatus}>
                        <Ionicons name="chatbox-ellipses" size={14} color={Colors.blue} />
                        <Text style={styles.smsSentText}>SMS அனுப்பப்பட்டது</Text>
                      </View>
                    )}
                  </View>
                </View>
              ))
            )
          )}

          {activeTab === 'sms_history' && (
            smsHistoryList.length === 0 ? (
              <View style={styles.emptyView}>
                <Ionicons name="mail-open-outline" size={48} color={Colors.textSecondary + '40'} />
                <Text style={styles.emptyText}>குறுஞ்செய்தி எச்சரிக்கைகள் எதுவும் இன்னும் அனுப்பப்படவில்லை.</Text>
              </View>
            ) : (
              smsHistoryList.map((item) => (
                <View key={item.id} style={styles.smsCard}>
                  <View style={styles.smsHeader}>
                    <Text style={styles.smsOwner}>{item.ownerName} ({item.ownerPhone})</Text>
                    <Text style={styles.smsDate}>{item.collectedAt.substring(5, 16)}</Text>
                  </View>
                  <Text style={styles.smsContentText}>{item.smsContent}</Text>
                  <View style={styles.smsFooter}>
                    <Ionicons name="checkmark-circle" size={16} color={Colors.paid} />
                    <Text style={styles.smsStatusLabel}>குறுஞ்செய்தி வெற்றிகரமாக அனுப்பப்பட்டது</Text>
                  </View>
                </View>
              ))
            )
          )}
        </View>

        {/* Register New House Action */}
        <TouchableOpacity 
          onPress={() => router.push('/property/add')} 
          style={styles.addHouseQuickAction}
        >
          <MaterialCommunityIcons name="home-plus" size={22} color={Colors.white} style={{ marginRight: 8 }} />
          <Text style={styles.addHouseQuickActionText}>புதிய வீடு பதிவு செய்யவும் (Add New House)</Text>
        </TouchableOpacity>

        {/* Floating Quick Action info */}
        <View style={styles.quickActionCard}>
          <MaterialCommunityIcons name="information" size={24} color={Colors.primary} style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.quickInfoTitle}>துப்புரவுப் பணியை மேற்கொள்ள:</Text>
            <Text style={styles.quickInfoDesc}>கீழே உள்ள 'கேமரா' பொத்தானை அழுத்தி, வீட்டைப் படம் பிடித்து, கழிவு பிரிப்பு நிலையைப் பதிவு செய்யவும்.</Text>
          </View>
        </View>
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
  scrollContainer: {
    flexGrow: 1,
  },
  responsiveContainer: {
    maxWidth: 1000,
    width: '100%',
    alignSelf: 'center',
  },
  container: {
    flexGrow: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 8,
    marginBottom: 12,
  },
  wardFilterContainer: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  wardFilterTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  wardScroll: {
    flexDirection: 'row',
  },
  wardChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
  },
  wardChipActive: {
    backgroundColor: Colors.primary,
  },
  wardChipText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  wardChipTextActive: {
    color: Colors.white,
    fontWeight: 'bold',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    backgroundColor: Colors.card,
    width: '48%',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
    flex: 1,
    paddingRight: 4,
  },
  iconBg: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statVal: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    // Styling set per-button
  },
  tabText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  tabTextActive: {
    // Styling set per-button
  },
  listContainer: {
    minHeight: 200,
  },
  emptyView: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 18,
  },
  itemCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  itemInfo: {
    flex: 1,
    paddingRight: 8,
  },
  itemOwnerName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 3,
  },
  itemAddress: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  itemPhone: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  itemTime: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  smsSentStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.blue + '10',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  smsSentText: {
    fontSize: 9,
    color: Colors.blue,
    fontWeight: '700',
    marginLeft: 3,
  },
  smsCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    borderLeftColor: Colors.blue,
  },
  smsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  smsOwner: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  smsDate: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  smsContentText: {
    fontSize: 12,
    color: Colors.text,
    backgroundColor: '#F8FAFC',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    lineHeight: 16,
    marginBottom: 8,
  },
  smsFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  smsStatusLabel: {
    fontSize: 10,
    color: Colors.paid,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  quickActionCard: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary + '20',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  quickInfoTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 2,
  },
  quickInfoDesc: {
    fontSize: 11,
    color: Colors.primary,
    lineHeight: 15,
  },
  addHouseQuickAction: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  addHouseQuickActionText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
});
