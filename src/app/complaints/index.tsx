import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, SafeAreaView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

const CATEGORIES = [
  'Water Supply',
  'Drainage Block',
  'Streetlight Failure',
  'Garbage Collection',
  'Road Damage',
  'Others'
];

export default function ComplaintsScreen() {
  const { isTamil, complaints, addComplaint, properties, locationHook } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [category, setCategory] = useState('Water Supply');
  const [description, setDescription] = useState('');
  const [propertyId, setPropertyId] = useState('');
  
  const [showCategorySelect, setShowCategorySelect] = useState(false);
  const [showPropertySelect, setShowPropertySelect] = useState(false);
  const [activeTab, setActiveTab] = useState<'Pending' | 'Resolved'>('Pending');

  const selectedProperty = properties.find(p => p.id === propertyId);

  const handleRegisterComplaint = () => {
    if (!description) {
      Alert.alert('Validation Error', 'Please enter a description for the complaint.');
      return;
    }

    addComplaint({
      propertyId: propertyId || undefined,
      ownerName: selectedProperty?.ownerName || 'Public Citizen',
      category: category as any,
      description,
      latitude: locationHook.location?.latitude || undefined,
      longitude: locationHook.location?.longitude || undefined,
      assignedOfficer: 'Officer Swamy'
    });

    Alert.alert(
      translate('Complaint Logged', isTamil),
      translate('Municipal complaint has been recorded successfully.', isTamil),
      [
        {
          text: 'OK',
          onPress: () => {
            setDescription('');
            setPropertyId('');
          }
        }
      ]
    );
  };

  const filteredComplaints = complaints.filter(c => {
    if (activeTab === 'Pending') {
      return c.status === 'Pending' || c.status === 'In Progress';
    } else {
      return c.status === 'Resolved';
    }
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Complaints"
        subtitle={translate('File Complaint', isTamil)}
        isTamil={isTamil}
        showBack
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        {/* Record New Complaint Form */}
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>{translate('File New Municipal Issue', isTamil)}</Text>

          {/* Category Dropdown */}
          <Text style={styles.label}>{translate('Category', isTamil)} *</Text>
          <TouchableOpacity
            onPress={() => setShowCategorySelect(!showCategorySelect)}
            style={styles.dropdownBtn}
          >
            <Text style={styles.dropdownBtnText}>{category}</Text>
            <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
          {showCategorySelect && (
            <View style={styles.dropdownList}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => {
                    setCategory(cat);
                    setShowCategorySelect(false);
                  }}
                  style={styles.dropdownItem}
                >
                  <Text style={styles.dropdownItemText}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Property Reference Selector (Optional) */}
          <Text style={styles.label}>{translate('Reference House (Optional)', isTamil)}</Text>
          <TouchableOpacity
            onPress={() => setShowPropertySelect(!showPropertySelect)}
            style={styles.dropdownBtn}
          >
            <Text style={styles.dropdownBtnText}>
              {selectedProperty ? `${selectedProperty.ownerName} (${selectedProperty.propertyNumber})` : 'None - Public Issue'}
            </Text>
            <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
          {showPropertySelect && (
            <View style={styles.dropdownList}>
              <TouchableOpacity
                onPress={() => {
                  setPropertyId('');
                  setShowPropertySelect(false);
                }}
                style={styles.dropdownItem}
              >
                <Text style={styles.dropdownItemText}>None - Public Issue</Text>
              </TouchableOpacity>
              {properties.map(p => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => {
                    setPropertyId(p.id);
                    setShowPropertySelect(false);
                  }}
                  style={styles.dropdownItem}
                >
                  <Text style={styles.dropdownItemText}>{p.ownerName} ({p.propertyNumber})</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Description input */}
          <Text style={styles.label}>{translate('Issue Description', isTamil)} *</Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={4}
            placeholder="Describe the problem (e.g. Drainage overflow near main pole 3rd lane)..."
            value={description}
            onChangeText={setDescription}
          />

          {/* Geo Tag Notice */}
          <View style={styles.geoNote}>
            <Ionicons name="location-outline" size={16} color={Colors.primary} />
            <Text style={styles.geoNoteText}>Automatically geo-tagged to your current location.</Text>
          </View>

          <TouchableOpacity onPress={handleRegisterComplaint} style={styles.submitBtn}>
            <Ionicons name="alert-circle" size={20} color={Colors.white} style={{ marginRight: 6 }} />
            <Text style={styles.submitBtnText}>{translate('Submit Complaint', isTamil)}</Text>
          </TouchableOpacity>
        </View>

        {/* Filters Tabs for list */}
        <View style={styles.tabsRow}>
          <TouchableOpacity
            onPress={() => setActiveTab('Pending')}
            style={[styles.tabItem, activeTab === 'Pending' && styles.tabItemActive]}
          >
            <Text style={[styles.tabItemText, activeTab === 'Pending' && styles.tabItemTextActive]}>Active Issues</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('Resolved')}
            style={[styles.tabItem, activeTab === 'Resolved' && styles.tabItemActive]}
          >
            <Text style={[styles.tabItemText, activeTab === 'Resolved' && styles.tabItemTextActive]}>Resolved</Text>
          </TouchableOpacity>
        </View>

        {/* Complaints list */}
        {filteredComplaints.map(comp => (
          <View key={comp.id} style={styles.compCard}>
            <View style={styles.compHeader}>
              <Text style={styles.compCat}>{comp.category}</Text>
              <View style={[
                styles.statusBadge,
                { backgroundColor: comp.status === 'Resolved' ? Colors.paid + '15' : Colors.partial + '15' }
              ]}>
                <Text style={[
                  styles.statusBadgeText,
                  { color: comp.status === 'Resolved' ? Colors.paid : Colors.partial }
                ]}>
                  {comp.status}
                </Text>
              </View>
            </View>
            <Text style={styles.compOwner}>Reference: {comp.ownerName}</Text>
            <Text style={styles.compDesc}>"{comp.description}"</Text>
            
            <View style={styles.compFooter}>
              <Text style={styles.compDate}>{comp.createdAt.substring(0, 16)}</Text>
              {comp.latitude && (
                <Text style={styles.compGps}>📍 {comp.latitude.toFixed(4)}, {comp.longitude?.toFixed(4)}</Text>
              )}
            </View>
          </View>
        ))}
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
    fontSize: 14,
    color: Colors.text,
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
    marginBottom: 10,
  },
  geoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  geoNoteText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginLeft: 4,
    fontWeight: '600',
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
  compCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  compHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  compCat: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  compOwner: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: 4,
  },
  compDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  compFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
    marginTop: 10,
  },
  compGps: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  compDate: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
});
