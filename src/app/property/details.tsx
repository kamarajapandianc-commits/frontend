import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Alert, Image, Linking, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, StatusBadge, translate } from '../../components/AppComponents';
import { calculateDistance } from '../../data/sampleData';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function PropertyDetailsScreen() {
  const { id } = useLocalSearchParams();
  const {
    isTamil,
    properties,
    bills,
    visits,
    payments,
    locationHook,
    addVisit
  } = useApp();
  
  const router = useRouter();
  const responsive = useResponsive();

  const [activeTab, setActiveTab] = useState<'bills' | 'visits' | 'payments'>('bills');

  // Find target property
  const property = properties.find(p => p.id === id);
  
  if (!property) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AppHeader title="Property Details" isTamil={isTamil} showBack onBack={() => router.back()} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Property not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Calculate real-time distance
  const currentLat = locationHook.location?.latitude || 0;
  const currentLng = locationHook.location?.longitude || 0;
  const distance = locationHook.location
    ? calculateDistance(currentLat, currentLng, property.latitude, property.longitude)
    : null;

  // Filter corresponding items
  const propertyBills = bills.filter(b => b.propertyId === property.id);
  const propertyVisits = visits.filter(v => v.propertyId === property.id);
  const propertyPayments = payments.filter(p => p.propertyId === property.id);
  const totalPendingAmount = propertyBills.reduce((sum, b) => sum + b.pendingAmount, 0);

  const handleCallOwner = () => {
    const url = `tel:${property.ownerPhone}`;
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          Linking.openURL(url);
        } else {
          Alert.alert('Calling Not Supported', `Owner's mobile number: ${property.ownerPhone}`);
        }
      })
      .catch((err) => console.error(err));
  };

  const handleUpdateGPS = () => {
    if (!locationHook.location) {
      Alert.alert('GPS Error', 'Unable to retrieve your current location.');
      return;
    }
    
    Alert.alert(
      translate('Update GPS Coordinate', isTamil),
      `${translate('Are you sure you want to update this property registered coordinates to your current GPS coordinates?', isTamil)}\n\nNew Lat: ${currentLat.toFixed(6)}\nNew Lng: ${currentLng.toFixed(6)}`,
      [
        {
          text: 'Update',
          onPress: () => {
            // Modify coordinates directly in the property object
            property.latitude = currentLat;
            property.longitude = currentLng;
            Alert.alert(
              translate('GPS Updated', isTamil),
              translate('Property registered coordinate has been updated successfully.', isTamil)
            );
          }
        },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Property Details"
        subtitle={property.propertyNumber}
        isTamil={isTamil}
        showBack
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        {/* Top Info Header */}
        <View style={styles.infoCard}>
          <View style={styles.infoHead}>
            <View>
              <Text style={styles.ownerLabel}>{translate('Owner', isTamil)}</Text>
              <Text style={styles.ownerName}>{property.ownerName}</Text>
              <Text style={styles.doorNumber}>{translate('Door No', isTamil)}: {property.doorNumber}</Text>
            </View>
            <StatusBadge status={property.verificationStatus} isTamil={isTamil} />
          </View>

          <View style={styles.divider} />

          {/* Address and details */}
          <Text style={styles.address}>
            {property.street}, {property.village}, {property.district} District
          </Text>

          <View style={styles.detailRowGrid}>
            <View style={styles.detailBox}>
              <Text style={styles.detailLabel}>{translate('Ward Number', isTamil)}</Text>
              <Text style={styles.detailValue}>{property.wardNumber}</Text>
            </View>
            <View style={styles.detailBox}>
              <Text style={styles.detailLabel}>{translate('Property Type', isTamil)}</Text>
              <Text style={styles.detailValue}>{translate(property.propertyType, isTamil)}</Text>
            </View>
            <View style={styles.detailBox}>
              <Text style={styles.detailLabel}>{translate('Total Due', isTamil)}</Text>
              <Text style={[styles.detailValue, { color: totalPendingAmount > 0 ? Colors.pending : Colors.paid }]}>
                ₹{totalPendingAmount.toLocaleString()}
              </Text>
            </View>
          </View>

          {/* Distance Indicator */}
          {distance !== null && (
            <View style={[styles.distancePanel, { borderColor: distance <= 10 ? Colors.paid : Colors.partial }]}>
              <Ionicons
                name={distance <= 10 ? 'checkmark-circle' : 'warning-outline'}
                size={20}
                color={distance <= 10 ? Colors.paid : Colors.partial}
              />
              <Text style={styles.distanceText}>
                {translate('Current Distance from House', isTamil)}: <Text style={{ fontWeight: 'bold' }}>{distance} meters</Text> 
                {distance <= 10 ? ` (${translate('Very Close', isTamil)})` : ` (${translate('Verify GPS', isTamil)})`}
              </Text>
            </View>
          )}
        </View>

        {/* Action Panel */}
        <View style={styles.quickActionRow}>
          <TouchableOpacity onPress={handleCallOwner} style={styles.actionBtn}>
            <Ionicons name="call" size={20} color={Colors.primary} />
            <Text style={styles.actionBtnText}>{translate('Call', isTamil)}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity onPress={handleUpdateGPS} style={styles.actionBtn}>
            <Ionicons name="location" size={20} color={Colors.primary} />
            <Text style={styles.actionBtnText}>Update GPS</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={() => router.push({ pathname: '/visits', params: { propertyId: property.id } })}
            style={styles.actionBtn}
          >
            <Ionicons name="create" size={20} color={Colors.primary} />
            <Text style={styles.actionBtnText}>Visit Note</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={() => router.push({ pathname: '/(tabs)/camera', params: { action: 'visit', targetId: property.id } })}
            style={styles.actionBtn}
          >
            <Ionicons name="camera" size={20} color={Colors.primary} />
            <Text style={styles.actionBtnText}>Photo</Text>
          </TouchableOpacity>
        </View>

        {/* Tab Selection */}
        <View style={styles.tabsRow}>
          {(['bills', 'visits', 'payments'] as const).map(tab => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tabItem, activeTab === tab && styles.tabItemActive]}
            >
              <Text style={[styles.tabItemText, activeTab === tab && styles.tabItemTextActive]}>
                {translate(tab.charAt(0).toUpperCase() + tab.slice(1), isTamil)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        <View style={styles.tabContent}>
          {activeTab === 'bills' && (
            <View>
              {propertyBills.length === 0 ? (
                <Text style={styles.emptyTabText}>No taxes assessed for this property.</Text>
              ) : (
                propertyBills.map(bill => (
                  <View key={bill.id} style={styles.billCard}>
                    <View style={styles.billHeader}>
                      <Text style={styles.billTitle}>{translate(bill.billType, isTamil)}</Text>
                      <StatusBadge status={bill.status} isTamil={isTamil} />
                    </View>
                    
                    <View style={styles.billGrid}>
                      <View style={styles.billCol}>
                        <Text style={styles.billLabel}>Total Bill</Text>
                        <Text style={styles.billVal}>₹{bill.totalAmount}</Text>
                      </View>
                      <View style={styles.billCol}>
                        <Text style={styles.billLabel}>Paid</Text>
                        <Text style={[styles.billVal, { color: Colors.paid }]}>₹{bill.paidAmount}</Text>
                      </View>
                      <View style={styles.billCol}>
                        <Text style={styles.billLabel}>Pending</Text>
                        <Text style={[styles.billVal, { color: Colors.pending, fontWeight: 'bold' }]}>
                          ₹{bill.pendingAmount}
                        </Text>
                      </View>
                    </View>
                    
                    <Text style={styles.billDue}>
                      {translate('Due Date', isTamil)}: {bill.dueDate}
                    </Text>

                    {bill.pendingAmount > 0 && (
                      <TouchableOpacity
                        onPress={() => router.push({ pathname: '/bills/payment', params: { billId: bill.id } })}
                        style={styles.payBtn}
                      >
                        <Text style={styles.payBtnText}>{translate('Collect Payment', isTamil)}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === 'visits' && (
            <View>
              {propertyVisits.length === 0 ? (
                <Text style={styles.emptyTabText}>No visit history logs recorded.</Text>
              ) : (
                propertyVisits.map(visit => (
                  <View key={visit.id} style={styles.visitCard}>
                    <View style={styles.visitHeader}>
                      <Text style={styles.visitOfficer}>By: {visit.officerName}</Text>
                      <Text style={styles.visitDate}>{visit.visitedAt.substring(0, 16)}</Text>
                    </View>
                    <View style={styles.visitBody}>
                      <Text style={[styles.visitStatus, { color: visit.status === 'Available' ? Colors.paid : Colors.partial }]}>
                        Status: {visit.status}
                      </Text>
                      <Text style={styles.visitRemarks}>"{visit.remarks}"</Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === 'payments' && (
            <View>
              {propertyPayments.length === 0 ? (
                <Text style={styles.emptyTabText}>No payment history records found.</Text>
              ) : (
                propertyPayments.map(payment => (
                  <View key={payment.id} style={styles.paymentCard}>
                    <View style={styles.paymentRow}>
                      <View>
                        <Text style={styles.paymentType}>{translate(payment.billType, isTamil)}</Text>
                        <Text style={styles.paymentReceipt}>{payment.receiptNumber}</Text>
                        <Text style={styles.paymentDate}>{payment.paymentDate}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.paymentAmt}>₹{payment.amount}</Text>
                        <Text style={styles.paymentMode}>{payment.paymentMode}</Text>
                        <TouchableOpacity
                          onPress={() => router.push({ pathname: '/bills/receipt', params: { paymentId: payment.id } })}
                          style={styles.viewReceiptLink}
                        >
                          <Text style={styles.viewReceiptLinkText}>Receipt</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: Colors.pending,
  },
  container: {
    flexGrow: 1,
  },
  infoCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  ownerLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  ownerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 2,
    marginBottom: 4,
  },
  doorNumber: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  address: {
    fontSize: 13,
    color: Colors.text,
    marginBottom: 12,
  },
  detailRowGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  detailBox: {
    flex: 1,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 9,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  distancePanel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginTop: 4,
  },
  distanceText: {
    fontSize: 12,
    color: Colors.text,
    marginLeft: 6,
    flex: 1,
  },
  quickActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  actionBtn: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    width: '23.5%',
    alignItems: 'center',
    paddingVertical: 10,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 1,
    elevation: 1,
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 6,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 10,
    padding: 3,
    marginBottom: 14,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabItemActive: {
    backgroundColor: Colors.white,
  },
  tabItemText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tabItemTextActive: {
    color: Colors.primary,
  },
  tabContent: {
    minHeight: 150,
  },
  emptyTabText: {
    textAlign: 'center',
    fontSize: 13,
    color: Colors.textSecondary,
    paddingVertical: 40,
  },
  billCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  billTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
  },
  billGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  billCol: {
    alignItems: 'center',
    flex: 1,
  },
  billLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  billVal: {
    fontSize: 13,
    color: Colors.text,
  },
  billDue: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  payBtn: {
    height: 36,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  payBtnText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: 'bold',
  },
  visitCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  visitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  visitOfficer: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.text,
  },
  visitDate: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  visitBody: {},
  visitStatus: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  visitRemarks: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  paymentCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentType: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  paymentReceipt: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '700',
    marginTop: 2,
  },
  paymentDate: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  paymentAmt: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.paid,
  },
  paymentMode: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  viewReceiptLink: {
    marginTop: 6,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  viewReceiptLinkText: {
    fontSize: 10,
    color: Colors.primary,
    fontWeight: '700',
  },
});
