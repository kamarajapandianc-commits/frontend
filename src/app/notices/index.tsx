import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, SafeAreaView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

const NOTICE_TYPES = [
  'First Reminder',
  'Final Notice',
  'Water Disconnection Warning',
  'Tax Assessment Notice'
];

export default function NoticesScreen() {
  const { isTamil, notices, addNotice, properties, bills } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [propertyId, setPropertyId] = useState('');
  const [noticeType, setNoticeType] = useState('First Reminder');
  const [deliveryStatus, setDeliveryStatus] = useState<'Delivered' | 'Locked - Not Delivered' | 'Refused by Owner'>('Delivered');
  
  const [showPropertySelect, setShowPropertySelect] = useState(false);
  const [showNoticeSelect, setShowNoticeSelect] = useState(false);

  const selectedProperty = properties.find(p => p.id === propertyId);

  // Auto-calculate pending bills for amount due when property is selected
  const pendingAmount = React.useMemo(() => {
    if (!propertyId) return 0;
    const propBills = bills.filter(b => b.propertyId === propertyId);
    return propBills.reduce((sum, b) => sum + b.pendingAmount, 0);
  }, [propertyId, bills]);

  const handleIssueNotice = () => {
    if (!propertyId) {
      Alert.alert('Validation Error', 'Please select a reference property.');
      return;
    }
    if (pendingAmount <= 0) {
      Alert.alert('Validation Error', 'This property has no pending taxes. You cannot issue a payment reminder notice.');
      return;
    }

    addNotice({
      propertyId,
      ownerName: selectedProperty?.ownerName || 'Owner',
      noticeType: noticeType as any,
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10), // +15 days
      amountDue: pendingAmount,
      deliveredStatus: deliveryStatus,
    });

    Alert.alert(
      translate('Notice Issued', isTamil),
      translate('Official notice dispatch recorded successfully.', isTamil),
      [
        {
          text: 'OK',
          onPress: () => {
            setPropertyId('');
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Notices"
        subtitle={translate('Deliver Notice', isTamil)}
        isTamil={isTamil}
        showBack
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        {/* Notice Dispatch Form */}
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>{translate('Issue Official Notice', isTamil)}</Text>

          {/* Property selector */}
          <Text style={styles.label}>{translate('Select House / Owner', isTamil)} *</Text>
          <TouchableOpacity
            onPress={() => setShowPropertySelect(!showPropertySelect)}
            style={styles.dropdownBtn}
          >
            <Text style={styles.dropdownBtnText}>
              {selectedProperty ? `${selectedProperty.ownerName} (${selectedProperty.propertyNumber})` : 'Select House'}
            </Text>
            <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
          {showPropertySelect && (
            <View style={styles.dropdownList}>
              {properties.map(p => {
                const propBills = bills.filter(b => b.propertyId === p.id);
                const hasPending = propBills.reduce((sum, b) => sum + b.pendingAmount, 0) > 0;
                
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => {
                      setPropertyId(p.id);
                      setShowPropertySelect(false);
                    }}
                    style={[styles.dropdownItem, !hasPending && { opacity: 0.5 }]}
                  >
                    <Text style={styles.dropdownItemText}>
                      {p.ownerName} ({p.propertyNumber}) {hasPending ? '⚠️ Pending' : '✅ Paid'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Display automatically calculated notice amount */}
          {propertyId !== '' && (
            <View style={styles.duePreview}>
              <Text style={styles.duePreviewLabel}>Pending Assessment Amount</Text>
              <Text style={styles.duePreviewVal}>₹{pendingAmount.toLocaleString()}</Text>
            </View>
          )}

          {/* Notice Type Dropdown */}
          <Text style={styles.label}>{translate('Notice Type', isTamil)} *</Text>
          <TouchableOpacity
            onPress={() => setShowNoticeSelect(!showNoticeSelect)}
            style={styles.dropdownBtn}
          >
            <Text style={styles.dropdownBtnText}>{noticeType}</Text>
            <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
          {showNoticeSelect && (
            <View style={styles.dropdownList}>
              {NOTICE_TYPES.map(n => (
                <TouchableOpacity
                  key={n}
                  onPress={() => {
                    setNoticeType(n);
                    setShowNoticeSelect(false);
                  }}
                  style={styles.dropdownItem}
                >
                  <Text style={styles.dropdownItemText}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Delivery status */}
          <Text style={styles.label}>{translate('Delivery Outcome', isTamil)} *</Text>
          <View style={styles.deliveryStatusRow}>
            {(['Delivered', 'Locked - Not Delivered', 'Refused by Owner'] as const).map(d => (
              <TouchableOpacity
                key={d}
                onPress={() => setDeliveryStatus(d)}
                style={[
                  styles.statusChip,
                  deliveryStatus === d && styles.statusChipActive,
                  d === 'Refused by Owner' && deliveryStatus === d && { backgroundColor: Colors.pending, borderColor: Colors.pending }
                ]}
              >
                <Text style={[styles.statusChipText, deliveryStatus === d && styles.statusChipTextActive]}>
                  {d === 'Locked - Not Delivered' ? 'Locked' : d === 'Refused by Owner' ? 'Refused' : 'Delivered'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity onPress={handleIssueNotice} style={styles.submitBtn}>
            <Ionicons name="mail" size={20} color={Colors.white} style={{ marginRight: 6 }} />
            <Text style={styles.submitBtnText}>{translate('Dispatch Notice', isTamil)}</Text>
          </TouchableOpacity>
        </View>

        {/* Notices history list */}
        <Text style={styles.sectionHeadingOutside}>{translate('Dispatched Notice Log', isTamil)}</Text>
        {notices.map((n) => {
          const prop = properties.find(p => p.id === n.propertyId);
          
          let color = Colors.paid;
          if (n.deliveredStatus === 'Locked - Not Delivered') color = Colors.partial;
          if (n.deliveredStatus === 'Refused by Owner') color = Colors.pending;

          return (
            <View key={n.id} style={styles.historyCard}>
              <View style={styles.historyHeader}>
                <Text style={styles.historyOwner}>{n.ownerName}</Text>
                <Text style={[styles.historyBadge, { color, backgroundColor: color + '15' }]}>
                  {n.deliveredStatus}
                </Text>
              </View>
              <Text style={styles.historyNum}>{prop?.propertyNumber} • Door: {prop?.doorNumber}</Text>
              <Text style={styles.noticeType}>{n.noticeType}</Text>
              <View style={styles.historyFooter}>
                <Text style={styles.noticeDue}>Due Limit: {n.dueDate}</Text>
                <Text style={styles.noticeAmt}>Amount: ₹{n.amountDue}</Text>
              </View>
            </View>
          );
        })}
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
  card: {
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
    marginBottom: 20,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 8,
  },
  sectionHeadingOutside: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
    marginTop: 10,
  },
  dropdownBtn: {
    flexDirection: 'row',
    height: 44,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    marginBottom: 10,
  },
  dropdownBtnText: {
    fontSize: 14,
    color: Colors.text,
  },
  dropdownList: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    marginTop: -6,
    marginBottom: 10,
    maxHeight: 180,
    overflow: 'scroll',
    zIndex: 20,
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dropdownItemText: {
    fontSize: 13,
    color: Colors.text,
  },
  duePreview: {
    backgroundColor: Colors.pending + '08',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.pending + '20',
    padding: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  duePreviewLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  duePreviewVal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.pending,
  },
  deliveryStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statusChip: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  statusChipText: {
    color: Colors.textSecondary,
    fontWeight: '700',
    fontSize: 11,
  },
  statusChipTextActive: {
    color: Colors.white,
  },
  submitBtn: {
    height: 44,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  historyCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyOwner: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  historyBadge: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  historyNum: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  noticeType: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 6,
  },
  historyFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
    marginTop: 8,
  },
  noticeDue: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  noticeAmt: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.pending,
  },
});
