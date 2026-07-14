import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, FlatList } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function ReportsScreen() {
  const params = useLocalSearchParams();
  const { isTamil, properties, bills, payments } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const initialTab = params.tab === 'defaulters' ? 'defaulters' : 'analytics';
  const [activeTab, setActiveTab] = useState<'analytics' | 'defaulters'>(initialTab);
  const [defaulterSort, setDefaulterSort] = useState<'highest' | 'lowest' | 'ward'>('highest');

  // 1. Calculate Analytics
  const totalCollected = useMemo(() => {
    return payments.reduce((sum, p) => sum + p.amount, 0);
  }, [payments]);

  const wardCollections = useMemo(() => {
    const data: Record<string, number> = { '03': 0, '04': 0, '05': 0 };
    payments.forEach(p => {
      // Find property ward
      const prop = properties.find(prop => prop.id === p.propertyId);
      if (prop) {
        const w = prop.wardNumber;
        if (data[w] !== undefined) {
          data[w] += p.amount;
        } else {
          data[w] = p.amount;
        }
      }
    });
    return data;
  }, [payments, properties]);

  const paymentModeCollections = useMemo(() => {
    const data = { UPI: 0, Cash: 0, 'Bank Transfer': 0 };
    payments.forEach(p => {
      if (data[p.paymentMode] !== undefined) {
        data[p.paymentMode] += p.amount;
      }
    });
    return data;
  }, [payments]);

  // 2. Compile Defaulters List (Properties with pendingAmount > 0)
  const defaultersList = useMemo(() => {
    const list = properties.map(p => {
      const propBills = bills.filter(b => b.propertyId === p.id);
      const pendingAmount = propBills.reduce((sum, b) => sum + b.pendingAmount, 0);
      return {
        ...p,
        pendingAmount
      };
    }).filter(p => p.pendingAmount > 0);

    // Apply Sorting
    if (defaulterSort === 'highest') {
      return [...list].sort((a, b) => b.pendingAmount - a.pendingAmount);
    } else if (defaulterSort === 'lowest') {
      return [...list].sort((a, b) => a.pendingAmount - b.pendingAmount);
    } else if (defaulterSort === 'ward') {
      return [...list].sort((a, b) => a.wardNumber.localeCompare(b.wardNumber));
    }
    return list;
  }, [properties, bills, defaulterSort]);

  // Max value helper for scaling bar charts
  const maxWardCollection = Math.max(...Object.values(wardCollections), 100);
  const maxModeCollection = Math.max(...Object.values(paymentModeCollections), 100);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Reports"
        subtitle={translate('Ward-wise report', isTamil)}
        isTamil={isTamil}
        showBack
        onBack={() => router.back()}
      />

      {/* Tabs */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          onPress={() => setActiveTab('analytics')}
          style={[styles.tabItem, activeTab === 'analytics' && styles.tabItemActive]}
        >
          <MaterialCommunityIcons
            name="chart-arc"
            size={18}
            color={activeTab === 'analytics' ? Colors.primary : Colors.textSecondary}
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.tabItemText, activeTab === 'analytics' && styles.tabItemTextActive]}>
            Collection Analytics
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => setActiveTab('defaulters')}
          style={[styles.tabItem, activeTab === 'defaulters' && styles.tabItemActive]}
        >
          <MaterialCommunityIcons
            name="account-alert"
            size={18}
            color={activeTab === 'defaulters' ? Colors.primary : Colors.textSecondary}
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.tabItemText, activeTab === 'defaulters' && styles.tabItemTextActive]}>
            Defaulters List ({defaultersList.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'analytics' ? (
        // Collection reports sub-view
        <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
          {/* Summary card */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Total Panchayat Tax Collection</Text>
            <Text style={styles.summaryValue}>₹{totalCollected.toLocaleString()}</Text>
            <Text style={styles.summarySub}>Real-time synchronization active</Text>
          </View>

          {/* Ward-wise Collection Chart */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Ward-Wise Revenue Distribution</Text>
            
            {Object.keys(wardCollections).map((ward) => {
              const val = wardCollections[ward];
              const pct = (val / maxWardCollection) * 100;
              return (
                <View key={ward} style={styles.barRow}>
                  <Text style={styles.barLabel}>Ward {ward}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${Math.max(4, pct)}%`, backgroundColor: Colors.primary }]} />
                  </View>
                  <Text style={styles.barValue}>₹{val}</Text>
                </View>
              );
            })}
          </View>

          {/* Payment Mode distribution Chart */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Collection Methods breakdown</Text>
            
            {Object.keys(paymentModeCollections).map((mode) => {
              const val = paymentModeCollections[mode as keyof typeof paymentModeCollections];
              const pct = (val / maxModeCollection) * 100;
              
              let barColor = Colors.paid;
              if (mode === 'UPI') barColor = Colors.blue;
              if (mode === 'Bank Transfer') barColor = Colors.partial;

              return (
                <View key={mode} style={styles.barRow}>
                  <Text style={styles.barLabel}>{mode}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${Math.max(4, pct)}%`, backgroundColor: barColor }]} />
                  </View>
                  <Text style={styles.barValue}>₹{val}</Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      ) : (
        // Defaulters Sub-view
        <View style={{ flex: 1 }}>
          {/* Sorting filters */}
          <View style={styles.sortBar}>
            <Text style={styles.sortLabel}>Sort Defaulters:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {[
                { label: 'Highest Due', key: 'highest' },
                { label: 'Lowest Due', key: 'lowest' },
                { label: 'By Ward', key: 'ward' }
              ].map(s => (
                <TouchableOpacity
                  key={s.key}
                  onPress={() => setDefaulterSort(s.key as any)}
                  style={[styles.sortChip, defaulterSort === s.key && styles.sortChipActive]}
                >
                  <Text style={[styles.sortChipText, defaulterSort === s.key && styles.sortChipTextActive]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Flatlist ledger of defaulters */}
          <FlatList
            data={defaultersList}
            keyExtractor={item => item.id}
            contentContainerStyle={[styles.listContainer, { padding: responsive.padding }]}
            renderItem={({ item }) => (
              <View style={styles.defaulterCard}>
                <View style={styles.defCardRow}>
                  <View>
                    <Text style={styles.defOwner}>{item.ownerName}</Text>
                    <Text style={styles.defSub}>{item.propertyNumber} • Door: {item.doorNumber}</Text>
                    <Text style={styles.defWard}>Ward: {item.wardNumber} • {item.street}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.defAmtLabel}>Pending Tax</Text>
                    <Text style={styles.defAmtVal}>₹{item.pendingAmount.toLocaleString()}</Text>
                    
                    <TouchableOpacity
                      onPress={() => router.push({ pathname: '/property/details', params: { id: item.id } })}
                      style={styles.defPayBtn}
                    >
                      <Text style={styles.defPayBtnText}>Collect Tax</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          />
        </View>
      )}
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
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    padding: 6,
  },
  tabItem: {
    flexDirection: 'row',
    flex: 1,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  tabItemActive: {
    backgroundColor: Colors.primaryLight,
  },
  tabItemText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tabItemTextActive: {
    color: Colors.primary,
  },
  summaryCard: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  summaryTitle: {
    fontSize: 13,
    color: Colors.primaryLight,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 26,
    fontWeight: 'bold',
    color: Colors.white,
    marginVertical: 4,
  },
  summarySub: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  chartCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 6,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  barLabel: {
    width: 65,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  barTrack: {
    flex: 1,
    height: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
  },
  barValue: {
    width: 60,
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'right',
  },
  
  // Defaulters List
  sortBar: {
    backgroundColor: Colors.white,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.text,
    marginRight: 8,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    marginRight: 6,
  },
  sortChipActive: {
    backgroundColor: Colors.primary,
  },
  sortChipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  sortChipTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },
  listContainer: {
    paddingBottom: 30,
  },
  defaulterCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  defCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  defOwner: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
  },
  defSub: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '700',
    marginTop: 2,
  },
  defWard: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  defAmtLabel: {
    fontSize: 9,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  defAmtVal: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.pending,
    marginTop: 1,
    marginBottom: 6,
  },
  defPayBtn: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  defPayBtnText: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '700',
  },
});
