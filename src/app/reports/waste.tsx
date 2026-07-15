import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useApp } from '../../context/AppContext';
import { AppHeader } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';
import { SolidWasteCollection } from '../../data/sampleData';

export default function WasteReportsScreen() {
  const { isTamil, properties, fetchCollectionsByDate } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().substring(0, 10)
  );
  const [collections, setCollections] = useState<SolidWasteCollection[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'gave' | 'not_gave'>('gave');

  // Load collections for the selected date
  const loadCollections = async (dateStr: string) => {
    setLoading(true);
    try {
      const data = await fetchCollectionsByDate(dateStr);
      setCollections(data);
    } catch (e) {
      console.error('Failed to load collections by date:', e);
      Alert.alert('பிழை', 'தரவுகளைப் பெற முடியவில்லை.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCollections(selectedDate);
  }, [selectedDate]);

  // Date Navigation Helpers
  const changeDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    setSelectedDate(current.toISOString().substring(0, 10));
  };

  // Stats Calculations
  const totalHouses = properties.length;
  const visitedHouses = collections.length;
  const gaveWasteList = collections.filter(c => c.wasteGiven);
  const didNotGiveList = collections.filter(c => !c.wasteGiven);
  const segregatedCount = gaveWasteList.filter(c => c.isSegregated).length;
  const unsegregatedCount = gaveWasteList.filter(c => !c.isSegregated).length;

  // Print Report PDF Generation
  const handlePrintReport = async () => {
    if (collections.length === 0) {
      Alert.alert(
        isTamil ? 'பதிவுகள் இல்லை' : 'No Records',
        isTamil 
          ? 'இந்த தேதியில் அச்சிடுவதற்கான பதிவுகள் எதுவும் இல்லை.'
          : 'There are no waste collection logs to print for this date.'
      );
      return;
    }

    try {
      // Build HTML Template
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Solid Waste Collection Daily Report</title>
          <style>
            body {
              font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
              color: #1e293b;
              margin: 30px;
              line-height: 1.5;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              border-bottom: 3px double #0284c7;
              padding-bottom: 15px;
            }
            .header h1 {
              font-size: 24px;
              margin: 0 0 5px 0;
              color: #0284c7;
            }
            .header h2 {
              font-size: 16px;
              margin: 0;
              color: #64748b;
              font-weight: 500;
            }
            .meta-section {
              display: flex;
              justify-content: space-between;
              margin-bottom: 25px;
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 15px;
            }
            .meta-item {
              font-size: 14px;
            }
            .meta-item strong {
              color: #0f172a;
            }
            .stats-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 30px;
            }
            .stats-table th, .stats-table td {
              border: 1px solid #cbd5e1;
              padding: 10px;
              text-align: center;
              font-size: 14px;
            }
            .stats-table th {
              background-color: #f1f5f9;
              font-weight: bold;
            }
            .section-title {
              font-size: 18px;
              font-weight: bold;
              margin-top: 25px;
              margin-bottom: 10px;
              color: #0f172a;
              border-left: 4px solid #0284c7;
              padding-left: 10px;
            }
            .data-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 25px;
            }
            .data-table th, .data-table td {
              border: 1px solid #cbd5e1;
              padding: 10px;
              text-align: left;
              font-size: 12px;
            }
            .data-table th {
              background-color: #f1f5f9;
              font-weight: bold;
            }
            .data-table tr:nth-child(even) {
              background-color: #f8fafc;
            }
            .badge {
              display: inline-block;
              padding: 3px 8px;
              border-radius: 4px;
              font-size: 11px;
              font-weight: bold;
            }
            .badge-success {
              background-color: #dcfce7;
              color: #15803d;
            }
            .badge-danger {
              background-color: #fee2e2;
              color: #b91c1c;
            }
            .footer {
              margin-top: 50px;
              text-align: right;
              font-size: 13px;
              color: #64748b;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>பேரையூர் பேரூராட்சி (Peraiyur Town Panchayat)</h1>
            <h2>திடக்கழிவு மேலாண்மை தினசரி அறிக்கை (Daily Solid Waste Collection Report)</h2>
          </div>

          <div class="meta-section">
            <div class="meta-item"><strong>அறிக்கை தேதி (Report Date):</strong> ${selectedDate}</div>
            <div class="meta-item"><strong>மொத்த வார்டுகள் (Wards):</strong> 03, 04, 05</div>
          </div>

          <table class="stats-table">
            <thead>
              <tr>
                <th>மொத்த வீடுகள்<br>(Total Houses)</th>
                <th>கள ஆய்வு செய்தவை<br>(Visited Houses)</th>
                <th>குப்பை வழங்கியவை<br>(Gave Waste)</th>
                <th>வழங்காத வீடுகள்<br>(Did Not Give)</th>
                <th>பிரித்து வழங்கியவை<br>(Segregated)</th>
                <th>பிரிக்காதவை<br>(Unsegregated)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>${totalHouses}</strong></td>
                <td>${visitedHouses}</td>
                <td style="color: #15803d; font-weight: bold;">${gaveWasteList.length}</td>
                <td style="color: #b91c1c; font-weight: bold;">${didNotGiveList.length}</td>
                <td>${segregatedCount}</td>
                <td>${unsegregatedCount}</td>
              </tr>
            </tbody>
          </table>

          <div class="section-title">1. குப்பை வழங்கிய வீடுகள் (Gave Waste Households List)</div>
          ${gaveWasteList.length === 0 
            ? '<p style="font-size: 13px; font-style: italic; color: #64748b;">இன்று குப்பை வழங்கிய வீடுகள் எதுவும் பதிவு செய்யப்படவில்லை.</p>'
            : `
            <table class="data-table">
              <thead>
                <tr>
                  <th>வ.எண் (S.No)</th>
                  <th>சொத்து எண் (Property No)</th>
                  <th>கதவு எண் (Door No)</th>
                  <th>உரிமையாளர் பெயர் (Owner Name)</th>
                  <th>தெரு (Street)</th>
                  <th>வார்டு (Ward)</th>
                  <th>பதிவு நேரம் (Time)</th>
                  <th>கழிவு பிரிப்பு நிலை (Status)</th>
                </tr>
              </thead>
              <tbody>
                ${gaveWasteList.map((item, index) => `
                  <tr>
                    <td>${index + 1}</td>
                    <td>${item.propertyId}</td>
                    <td>${item.doorNumber}</td>
                    <td><strong>${item.ownerName}</strong></td>
                    <td>${item.street}</td>
                    <td>${item.wardNumber}</td>
                    <td>${item.collectedAt.substring(11, 19) || item.collectedAt}</td>
                    <td>
                      <span class="badge ${item.isSegregated ? 'badge-success' : 'badge-danger'}">
                        ${item.isSegregated ? 'பிரித்து வழங்கப்பட்டது' : 'பிரிக்கப்படவில்லை'}
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            `
          }

          <div class="section-title" style="page-break-before: always;">2. குப்பை வழங்காத வீடுகள் (Did Not Give Waste Households List)</div>
          ${didNotGiveList.length === 0 
            ? '<p style="font-size: 13px; font-style: italic; color: #64748b;">இன்று குப்பை வழங்காத வீடுகள் எதுவும் இல்லை.</p>'
            : `
            <table class="data-table">
              <thead>
                <tr>
                  <th>வ.எண் (S.No)</th>
                  <th>சொத்து எண் (Property No)</th>
                  <th>கதவு எண் (Door No)</th>
                  <th>உரிமையாளர் பெயர் (Owner Name)</th>
                  <th>தெரு (Street)</th>
                  <th>வார்டு (Ward)</th>
                  <th>பதிவு நேரம் (Time)</th>
                  <th>உரிமையாளர் அலைபேசி (Phone)</th>
                </tr>
              </thead>
              <tbody>
                ${didNotGiveList.map((item, index) => `
                  <tr>
                    <td>${index + 1}</td>
                    <td>${item.propertyId}</td>
                    <td>${item.doorNumber}</td>
                    <td><strong>${item.ownerName}</strong></td>
                    <td>${item.street}</td>
                    <td>${item.wardNumber}</td>
                    <td>${item.collectedAt.substring(11, 19) || item.collectedAt}</td>
                    <td>+91 ${item.ownerPhone}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            `
          }

          <div class="footer">
            <p>துப்புரவு களப் பணி கண்காணிப்பாளர் கையொப்பம்</p>
            <p style="font-size: 11px; margin-top: 30px;">உруவாக்கப்பட்ட நேரம் (Generated on): ${new Date().toLocaleString('ta-IN')}</p>
          </div>
        </body>
        </html>
      `;

      if (Platform.OS === 'web') {
        const { uri } = await Print.printToFileAsync({ html: htmlContent });
        window.open(uri, '_blank');
      } else {
        await Print.printAsync({ html: htmlContent });
      }
    } catch (error) {
      console.error('Failed to print PDF:', error);
      Alert.alert('பிழை', 'அறிக்கையை பி.டி.எப் (PDF) ஆக மாற்ற முடியவில்லை.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="திடக்கழிவு தினசரி அறிக்கை"
        subtitle="சேகரிப்பு விவரங்கள் மற்றும் அச்சு கோப்பு"
        isTamil={isTamil}
        showBack
        onBack={() => router.back()}
      />

      {/* Date Switcher Panel */}
      <View style={styles.dateSelector}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        
        <View style={styles.dateDisplay}>
          <MaterialCommunityIcons name="calendar-month" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.dateText}>{selectedDate}</Text>
        </View>

        <TouchableOpacity onPress={() => changeDate(1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-forward" size={24} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Stats Summary Table */}
      <View style={styles.statsCard}>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statBoxTitle}>மொத்த வீடுகள்</Text>
            <Text style={[styles.statBoxValue, { color: Colors.text }]}>{totalHouses}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statBoxTitle}>ஆய்வு செய்தவை</Text>
            <Text style={[styles.statBoxValue, { color: Colors.blue }]}>{visitedHouses}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statBoxTitle}>வழங்கியவை</Text>
            <Text style={[styles.statBoxValue, { color: Colors.paid }]}>{gaveWasteList.length}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statBoxTitle}>வழங்காதவை</Text>
            <Text style={[styles.statBoxValue, { color: Colors.pending }]}>{didNotGiveList.length}</Text>
          </View>
        </View>

        <TouchableOpacity onPress={handlePrintReport} style={styles.printButton}>
          <MaterialCommunityIcons name="file-pdf-box" size={22} color={Colors.white} style={{ marginRight: 6 }} />
          <Text style={styles.printButtonText}>அறிக்கையை PDF அச்சிடுக (Print PDF)</Text>
        </TouchableOpacity>
      </View>

      {/* List Tabs Selection */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'gave' && styles.tabActive, { borderBottomColor: Colors.paid }]}
          onPress={() => setActiveTab('gave')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'gave' ? Colors.paid : Colors.textSecondary }]}>
            வழங்கியவர்கள் ({gaveWasteList.length})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'not_gave' && styles.tabActive, { borderBottomColor: Colors.pending }]}
          onPress={() => setActiveTab('not_gave')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'not_gave' ? Colors.pending : Colors.textSecondary }]}>
            வழங்காதவர்கள் ({didNotGiveList.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main List Scroller */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>பதிவுகள் ஏற்றப்படுகின்றன...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.responsiveContainer}>
            {activeTab === 'gave' ? (
              gaveWasteList.length === 0 ? (
                <View style={styles.emptyView}>
                  <Ionicons name="checkmark-circle-outline" size={48} color={Colors.paid + '40'} />
                  <Text style={styles.emptyText}>தேர்ந்தெடுக்கப்பட்ட தேதியில் குப்பைகளை வழங்கிய வீடுகள் எதுவும் பதிவு செய்யப்படவில்லை.</Text>
                </View>
              ) : (
                gaveWasteList.map((item) => (
                  <View key={item.id} style={styles.itemCard}>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemOwnerName}>{item.ownerName}</Text>
                      <Text style={styles.itemAddress}>கதவு எண்: {item.doorNumber}, {item.street}, வார்டு {item.wardNumber}</Text>
                      <Text style={styles.itemPhone}>📞 {item.ownerPhone}</Text>
                      <Text style={styles.itemTime}>🕒 பதிவு நேரம்: {item.collectedAt.substring(11, 16)}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: item.isSegregated ? Colors.paid + '15' : Colors.pending + '15' }]}>
                      <Text style={[styles.badgeText, { color: item.isSegregated ? Colors.paid : Colors.pending }]}>
                        {item.isSegregated ? 'பிரித்தது' : 'பிரிக்காதது'}
                      </Text>
                    </View>
                  </View>
                ))
              )
            ) : (
              didNotGiveList.length === 0 ? (
                <View style={styles.emptyView}>
                  <Ionicons name="happy-outline" size={48} color={Colors.paid + '40'} />
                  <Text style={styles.emptyText}>தேர்ந்தெடுக்கப்பட்ட தேதியில் குப்பை வழங்காத வீடுகள் எதுவும் இல்லை.</Text>
                </View>
              ) : (
                didNotGiveList.map((item) => (
                  <View key={item.id} style={styles.itemCard}>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemOwnerName}>{item.ownerName}</Text>
                      <Text style={styles.itemAddress}>கதவு எண்: {item.doorNumber}, {item.street}, வார்டு {item.wardNumber}</Text>
                      <Text style={styles.itemPhone}>📞 {item.ownerPhone}</Text>
                      <Text style={styles.itemTime}>🕒 பதிவு நேரம்: {item.collectedAt.substring(11, 16)}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: Colors.pending + '15' }]}>
                      <Text style={[styles.badgeText, { color: Colors.pending }]}>வழங்கவில்லை</Text>
                    </View>
                  </View>
                ))
              )
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  dateSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  arrowBtn: {
    padding: 6,
  },
  dateDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
  },
  statsCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    margin: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  statBox: {
    alignItems: 'center',
    width: '24%',
  },
  statBoxTitle: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  statBoxValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  printButton: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    height: 42,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  printButtonText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 13,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    // borderBottomColor set dynamically
  },
  tabText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 10,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  responsiveContainer: {
    maxWidth: 700,
    width: '100%',
    alignSelf: 'center',
    padding: 16,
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
    alignItems: 'center',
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
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
});
