import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, SafeAreaView, Alert, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function PaymentScreen() {
  const { billId } = useLocalSearchParams();
  const { isTamil, bills, properties, payBill, payments } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('Cash');
  const [loading, setLoading] = useState(false);

  // Find target bill & property
  const bill = bills.find(b => b.id === billId);
  const property = bill ? properties.find(p => p.id === bill.propertyId) : null;

  // Initialize payment amount input to current pending amount once bill is loaded
  React.useEffect(() => {
    if (bill) {
      setPaymentAmount(String(bill.pendingAmount));
    }
  }, [bill]);

  if (!bill || !property) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AppHeader title="Tax Payment" isTamil={isTamil} showBack onBack={() => router.back()} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Bill details not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleProcessPayment = () => {
    const amt = parseFloat(paymentAmount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid payment amount.');
      return;
    }
    if (amt > bill.pendingAmount) {
      Alert.alert('Validation Error', `Amount cannot exceed the pending bill of ₹${bill.pendingAmount}.`);
      return;
    }

    setLoading(true);

    setTimeout(() => {
      // Execute payment in context
      payBill(bill.id, amt, paymentMode);
      setLoading(false);

      // Fetch the latest payment record created to show in receipt
      // Since it was just added in state, it will be the first item (due to Date.now sorting)
      // We will look up the payments array for this billId
      const paymentsForBill = payments.filter(p => p.billId === bill.id);
      
      Alert.alert(
        translate('Payment Success', isTamil),
        translate('Tax payment collected and receipt generated.', isTamil),
        [
          {
            text: 'View Receipt',
            onPress: () => {
              // Direct to receipt screen
              router.replace({
                pathname: '/bills/receipt',
                // Pass the newest payment ID (since we add it to the top in context, it will be the first item, or we can look it up)
                params: { billId: bill.id }
              });
            }
          }
        ]
      );
    }, 1500);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Tax Payment"
        subtitle={property.propertyNumber}
        isTamil={isTamil}
        showBack
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        {/* Bill summary header */}
        <View style={styles.billSummaryCard}>
          <Text style={styles.ownerName}>{property.ownerName}</Text>
          <Text style={styles.doorNumber}>{property.doorNumber}, {property.street}, Peraiyur</Text>
          
          <View style={styles.taxBadgeRow}>
            <Text style={styles.taxLabel}>{translate(bill.billType, isTamil)}</Text>
            <Text style={styles.taxYear}>{bill.financialYear}</Text>
          </View>
          
          <View style={styles.amountBox}>
            <Text style={styles.amountBoxLabel}>Remaining Pending Balance</Text>
            <Text style={styles.amountBoxValue}>₹{bill.pendingAmount}</Text>
          </View>
        </View>

        {/* Input form */}
        <View style={styles.formCard}>
          <Text style={styles.label}>{translate('Collection Amount (₹)', isTamil)} *</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={paymentAmount}
            onChangeText={setPaymentAmount}
          />

          <Text style={styles.label}>{translate('Payment Mode', isTamil)} *</Text>
          <View style={styles.modeRow}>
            {(['Cash', 'UPI', 'Bank Transfer'] as const).map(mode => (
              <TouchableOpacity
                key={mode}
                onPress={() => setPaymentMode(mode)}
                style={[styles.modeChip, paymentMode === mode && styles.modeChipActive]}
              >
                <MaterialCommunityIcons
                  name={mode === 'Cash' ? 'cash' : mode === 'UPI' ? 'qrcode-scan' : 'bank'}
                  size={16}
                  color={paymentMode === mode ? Colors.white : Colors.textSecondary}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.modeChipText, paymentMode === mode && styles.modeChipTextActive]}>
                  {translate(mode, isTamil)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* UPI Scan simulation */}
          {paymentMode === 'UPI' && (
            <View style={styles.qrContainer}>
              <Text style={styles.qrTitle}>PANCHAYAT COLLECTOR QR</Text>
              <Image
                source={{ uri: 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=upi://pay?pa=peraiyurtp@sbi&pn=PeraiyurPanchayat&am=' + paymentAmount }}
                style={styles.qrImage}
              />
              <Text style={styles.qrInstruction}>Show this QR code to the owner to scan & pay.</Text>
            </View>
          )}

          {/* Pay Action button */}
          <TouchableOpacity
            onPress={handleProcessPayment}
            disabled={loading}
            style={styles.paySubmitBtn}
          >
            {loading ? (
              <Text style={styles.paySubmitBtnText}>{translate('Processing...', isTamil)}</Text>
            ) : (
              <>
                <Ionicons name="card" size={20} color={Colors.white} style={{ marginRight: 8 }} />
                <Text style={styles.paySubmitBtnText}>
                  {translate('Confirm Collection', isTamil)} (₹{paymentAmount || '0'})
                </Text>
              </>
            )}
          </TouchableOpacity>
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
  billSummaryCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 2,
  },
  ownerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
  },
  doorNumber: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  taxBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  taxLabel: {
    backgroundColor: Colors.primaryLight,
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 8,
  },
  taxYear: {
    backgroundColor: '#F1F5F9',
    color: '#475569',
    fontWeight: '700',
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  amountBox: {
    backgroundColor: Colors.pending + '08',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.pending + '20',
    padding: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  amountBoxLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
  },
  amountBoxValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.pending,
  },
  formCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    color: Colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 14,
  },
  modeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modeChip: {
    flexDirection: 'row',
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    marginHorizontal: 3,
  },
  modeChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modeChipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  modeChipTextActive: {
    color: Colors.white,
  },
  qrContainer: {
    alignItems: 'center',
    marginVertical: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  qrTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  qrImage: {
    width: 140,
    height: 140,
    backgroundColor: '#fff',
  },
  qrInstruction: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 10,
    textAlign: 'center',
  },
  paySubmitBtn: {
    height: 48,
    backgroundColor: Colors.paid,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    marginTop: 10,
  },
  paySubmitBtnText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: 'bold',
  },
});
