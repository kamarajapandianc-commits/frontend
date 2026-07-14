import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Alert, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function ReceiptScreen() {
  const { paymentId, billId } = useLocalSearchParams();
  const { isTamil, payments, properties } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  // Find payment record
  // If paymentId is provided, find that exact payment.
  // Otherwise, find the newest payment in the database associated with billId.
  const payment = React.useMemo(() => {
    if (paymentId) {
      return payments.find(p => p.id === paymentId);
    }
    if (billId) {
      return payments.filter(p => p.billId === billId)[0]; // Context puts newest on top
    }
    return payments[0]; // Fallback to newest payment
  }, [paymentId, billId, payments]);

  const property = payment ? properties.find(p => p.id === payment.propertyId) : null;

  if (!payment || !property) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AppHeader title="Tax Receipt" isTamil={isTamil} showBack onBack={() => router.replace('/(tabs)/dashboard')} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Receipt details not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Generate HTML template for PDF receipt printing
  const htmlTemplate = `
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
        <style>
          body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 25px; color: #1e293b; background-color: #ffffff; }
          .receipt-box { border: 2px solid #166534; padding: 25px; border-radius: 12px; max-width: 500px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 2px dashed #e2e8f0; padding-bottom: 15px; margin-bottom: 20px; }
          .gov-title { font-size: 16px; font-weight: bold; color: #166534; margin: 0; }
          .panchayat-title { font-size: 14px; color: #334155; margin: 4px 0 0 0; }
          .receipt-title { font-size: 13px; font-weight: bold; background: #eaf5ec; color: #166534; display: inline-block; padding: 5px 12px; border-radius: 20px; margin-top: 10px; }
          .row { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 13px; }
          .label { color: #64748b; font-weight: 500; }
          .val { font-weight: bold; color: #0f172a; }
          .total-row { display: flex; justify-content: space-between; border-top: 2px dashed #e2e8f0; border-bottom: 2px dashed #e2e8f0; padding: 12px 0; margin: 15px 0; }
          .total-label { font-size: 15px; font-weight: bold; color: #166534; }
          .total-val { font-size: 18px; font-weight: bold; color: #166534; }
          .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 25px; border-top: 1px solid #f1f5f9; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="receipt-box">
          <div class="header">
            <h3 class="gov-title">DIRECTORATE OF TOWN PANCHAYATS</h3>
            <h4 class="panchayat-title">Peraiyur Town Panchayat, Madurai</h4>
            <div class="receipt-title">TAX COLLECTION RECEIPT</div>
          </div>
          
          <div class="row">
            <span class="label">Receipt Number</span>
            <span class="val">${payment.receiptNumber}</span>
          </div>
          <div class="row">
            <span class="label">Date & Time</span>
            <span class="val">${payment.paymentDate}</span>
          </div>
          <div class="row">
            <span class="label">Property ID</span>
            <span class="val">${property.propertyNumber}</span>
          </div>
          <div class="row">
            <span class="label">Door Number</span>
            <span class="val">${property.doorNumber}</span>
          </div>
          <div class="row">
            <span class="label">Owner Name</span>
            <span class="val">${property.ownerName}</span>
          </div>
          <div class="row">
            <span class="label">Tax Type</span>
            <span class="val">${payment.billType}</span>
          </div>
          <div class="row">
            <span class="label">Payment Mode</span>
            <span class="val">${payment.paymentMode}</span>
          </div>
          
          <div class="total-row">
            <span class="total-label">Amount Collected</span>
            <span class="total-val">₹${payment.amount.toLocaleString()}</span>
          </div>
          
          <div class="row">
            <span class="label">Collected By</span>
            <span class="val">Officer ID: ${payment.collectedBy}</span>
          </div>

          <div class="footer">
            This is a computer-generated tax receipt verified by Geo-GPS mapping.
          </div>
        </div>
      </body>
    </html>
  `;

  const handlePrintPDF = async () => {
    try {
      if (Platform.OS === 'web') {
        Alert.alert('Web Mode', 'PDF Printing simulation active. In build version, this downloads the PDF.');
        return;
      }
      
      const { uri } = await Print.printToFileAsync({ html: htmlTemplate });
      Alert.alert('PDF Created', 'Receipt saved locally. Opening print panel...');
      await Print.printAsync({ printerUrl: '', uri });
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to print receipt.');
    }
  };

  const handleShareReceipt = async () => {
    try {
      if (Platform.OS === 'web') {
        Alert.alert('Sharing', 'Receipt sharing sheets are fully supported on Android and iOS devices.');
        return;
      }

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Sharing Error', 'Sharing is not available on this device');
        return;
      }

      const { uri } = await Print.printToFileAsync({ html: htmlTemplate });
      await Sharing.shareAsync(uri);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to share receipt.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Tax Receipt"
        subtitle={payment.receiptNumber}
        isTamil={isTamil}
        showBack
        onBack={() => router.replace('/(tabs)/dashboard')}
      />

      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        {/* Receipt Visual Sheet */}
        <View style={styles.receiptContainer}>
          <View style={styles.receiptHeader}>
            <View style={styles.logoCircle}>
              <MaterialCommunityIcons name="seal" size={28} color={Colors.primary} />
            </View>
            <Text style={styles.govTitle}>TAMIL NADU TOWN PANCHAYAT</Text>
            <Text style={styles.pancTitle}>Peraiyur Panchayat Office, Madurai</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>OFFICIAL RECEIPTS</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Details list */}
          <View style={styles.fieldGrid}>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>{translate('Receipt Number', isTamil)}</Text>
              <Text style={styles.fieldVal}>{payment.receiptNumber}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Date & Time</Text>
              <Text style={styles.fieldVal}>{payment.paymentDate}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Property ID</Text>
              <Text style={styles.fieldVal}>{property.propertyNumber}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>{translate('Owner Name', isTamil)}</Text>
              <Text style={styles.fieldVal}>{property.ownerName}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>{translate('Door Number', isTamil)}</Text>
              <Text style={styles.fieldVal}>{property.doorNumber}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Tax Type</Text>
              <Text style={styles.fieldVal}>{translate(payment.billType, isTamil)}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Payment Mode</Text>
              <Text style={styles.fieldVal}>{payment.paymentMode}</Text>
            </View>
          </View>

          <View style={styles.dividerDashed} />

          {/* Amount Box */}
          <View style={styles.totalBlock}>
            <Text style={styles.totalLabel}>{translate('Paid Amount', isTamil)}</Text>
            <Text style={styles.totalVal}>₹{payment.amount.toLocaleString()}</Text>
          </View>

          <View style={styles.footerNote}>
            <Ionicons name="shield-checkmark" size={16} color={Colors.paid} style={{ marginRight: 4 }} />
            <Text style={styles.footerNoteText}>Verified via Geo-tagged coordinates.</Text>
          </View>
        </View>

        {/* Action Panel buttons */}
        <View style={styles.actionsPanel}>
          <TouchableOpacity onPress={handlePrintPDF} style={[styles.actionBtn, { backgroundColor: Colors.primary }]}>
            <Ionicons name="print-outline" size={20} color={Colors.white} style={{ marginRight: 6 }} />
            <Text style={styles.actionBtnText}>Print PDF</Text>
          </TouchableOpacity>
          
          <TouchableOpacity onPress={handleShareReceipt} style={[styles.actionBtn, { backgroundColor: Colors.blue }]}>
            <Ionicons name="share-social-outline" size={20} color={Colors.white} style={{ marginRight: 6 }} />
            <Text style={styles.actionBtnText}>Share Receipt</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => router.replace('/(tabs)/dashboard')} style={styles.homeBtn}>
          <Text style={styles.homeBtnText}>Return to Dashboard</Text>
        </TouchableOpacity>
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
  receiptContainer: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
  },
  receiptHeader: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  logoCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  govTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.primary,
    textAlign: 'center',
  },
  pancTitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  badge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 8,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#475569',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 14,
  },
  dividerDashed: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    borderRadius: 1,
    marginVertical: 14,
  },
  fieldGrid: {},
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  fieldLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  fieldVal: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: '700',
  },
  totalBlock: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  totalVal: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  footerNoteText: {
    fontSize: 11,
    color: Colors.paid,
    fontWeight: '700',
  },
  actionsPanel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 12,
  },
  actionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  actionBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 13,
  },
  homeBtn: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  homeBtnText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 13,
  },
});
