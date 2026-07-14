import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, SafeAreaView, Alert, FlatList } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function VisitsScreen() {
  const { propertyId } = useLocalSearchParams();
  const { isTamil, properties, visits, addVisit, locationHook } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [status, setStatus] = useState<'Available' | 'Locked' | 'Refused' | 'Notice Delivered' | 'Promise to Pay'>('Available');
  const [remarks, setRemarks] = useState('');
  const [showPropertySelect, setShowPropertySelect] = useState(false);

  // Sync if navigating from a specific property detail
  useEffect(() => {
    if (propertyId) {
      setSelectedPropertyId(propertyId as string);
    } else if (properties.length > 0) {
      setSelectedPropertyId(properties[0].id);
    }
  }, [propertyId, properties]);

  const selectedProperty = properties.find(p => p.id === selectedPropertyId);

  const handleRecordVisit = () => {
    if (!selectedPropertyId) {
      Alert.alert('Validation Error', 'Please select a property.');
      return;
    }
    if (!remarks) {
      Alert.alert('Validation Error', 'Please enter remarks regarding the visit.');
      return;
    }

    // Call state mod
    addVisit({
      propertyId: selectedPropertyId,
      latitude: locationHook.location?.latitude || 0,
      longitude: locationHook.location?.longitude || 0,
      status,
      remarks,
    });

    Alert.alert(
      translate('Visit Logged', isTamil),
      translate('House visit logged successfully.', isTamil),
      [
        {
          text: 'OK',
          onPress: () => {
            // Reset state
            setRemarks('');
            router.back();
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Visits"
        subtitle={translate('Record Visit', isTamil)}
        isTamil={isTamil}
        showBack
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        {/* Record New Visit Form */}
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>{translate('Log House Visit', isTamil)}</Text>

          {/* Property Selector */}
          <Text style={styles.label}>{translate('Select House / Owner', isTamil)} *</Text>
          {propertyId ? (
            // Disabled selector if passed from property details
            <View style={styles.disabledInput}>
              <Text style={styles.disabledInputText}>
                {selectedProperty?.ownerName} ({selectedProperty?.propertyNumber})
              </Text>
            </View>
          ) : (
            // Custom Dropdown
            <View>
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
                  {properties.map(p => (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => {
                        setSelectedPropertyId(p.id);
                        setShowPropertySelect(false);
                      }}
                      style={styles.dropdownItem}
                    >
                      <Text style={styles.dropdownItemText}>{p.ownerName} ({p.propertyNumber})</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* Status selector */}
          <Text style={styles.label}>{translate('Visit Status', isTamil)} *</Text>
          <View style={styles.statusGrid}>
            {(['Available', 'Locked', 'Refused', 'Notice Delivered', 'Promise to Pay'] as const).map(s => (
              <TouchableOpacity
                key={s}
                onPress={() => setStatus(s)}
                style={[styles.statusChip, status === s && styles.statusChipActive]}
              >
                <Text style={[styles.statusChipText, status === s && styles.statusChipTextActive]}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Remarks text input */}
          <Text style={styles.label}>{translate('Remarks / Collection Details', isTamil)} *</Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={4}
            placeholder="e.g. Owner paid Water Tax. Property tax will be cleared next week..."
            value={remarks}
            onChangeText={setRemarks}
          />

          <TouchableOpacity onPress={handleRecordVisit} style={styles.submitBtn}>
            <Ionicons name="save" size={20} color={Colors.white} style={{ marginRight: 6 }} />
            <Text style={styles.submitBtnText}>{translate('Save Visit Record', isTamil)}</Text>
          </TouchableOpacity>
        </View>

        {/* List of past visits */}
        <Text style={styles.sectionHeadingOutside}>{translate('Visits History', isTamil)}</Text>
        {visits.slice(0, 10).map((v) => {
          const prop = properties.find(p => p.id === v.propertyId);
          return (
            <View key={v.id} style={styles.historyCard}>
              <View style={styles.historyHeader}>
                <Text style={styles.historyOwner}>{prop?.ownerName || 'Unknown Owner'}</Text>
                <Text style={styles.historyDate}>{v.visitedAt.substring(0, 16)}</Text>
              </View>
              <Text style={styles.historyNum}>{prop?.propertyNumber} • Door: {prop?.doorNumber}</Text>
              <Text style={[styles.historyStatus, { color: v.status === 'Available' ? Colors.paid : Colors.partial }]}>
                Status: {v.status}
              </Text>
              <Text style={styles.historyRemarks}>"{v.remarks}"</Text>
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
  disabledInput: {
    height: 44,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  disabledInputText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: 'bold',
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
    marginTop: 4,
    maxHeight: 180,
    overflow: 'scroll',
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dropdownItemText: {
    fontSize: 14,
    color: Colors.text,
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
    marginBottom: 8,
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
  textArea: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    backgroundColor: '#F8FAFC',
    color: Colors.text,
    fontSize: 14,
    height: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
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
  },
  historyOwner: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  historyDate: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  historyNum: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  historyStatus: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 2,
  },
  historyRemarks: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
});
