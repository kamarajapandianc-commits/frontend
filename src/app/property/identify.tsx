import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, PropertyCard, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function IdentifyScreen() {
  const { isTamil, properties, bills } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [query, setQuery] = useState('');
  const [selectedWard, setSelectedWard] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Compute status per property
  const propertiesWithStatus = useMemo(() => {
    return properties.map(p => {
      const propBills = bills.filter(b => b.propertyId === p.id);
      const pendingAmount = propBills.reduce((sum, b) => sum + b.pendingAmount, 0);
      const totalAmount = propBills.reduce((sum, b) => sum + b.totalAmount, 0);
      const paidAmount = propBills.reduce((sum, b) => sum + b.paidAmount, 0);

      let statusText = 'Unverified';
      if (p.verificationStatus === 'Unverified') {
        statusText = 'Unverified';
      } else if (pendingAmount === 0 && totalAmount > 0) {
        statusText = 'Paid';
      } else if (paidAmount > 0 && pendingAmount > 0) {
        statusText = 'Partially Paid';
      } else if (pendingAmount > 0) {
        statusText = 'Unpaid';
      }

      return {
        ...p,
        statusText
      };
    });
  }, [properties, bills]);

  // Apply filters and text query
  const filteredProperties = useMemo(() => {
    return propertiesWithStatus.filter(p => {
      // Text match
      const txt = query.toLowerCase();
      const textMatch = 
        !query ||
        p.ownerName.toLowerCase().includes(txt) ||
        p.propertyNumber.toLowerCase().includes(txt) ||
        p.doorNumber.includes(txt) ||
        p.ownerPhone.includes(txt) ||
        p.street.toLowerCase().includes(txt);

      // Ward match
      const wardMatch = selectedWard === 'All' || p.wardNumber === selectedWard;
      
      // Property type match
      const typeMatch = selectedType === 'All' || p.propertyType === selectedType;

      // Status match
      const statusMatch = selectedStatus === 'All' || p.statusText === selectedStatus;

      return textMatch && wardMatch && typeMatch && statusMatch;
    });
  }, [propertiesWithStatus, query, selectedWard, selectedType, selectedStatus]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Search Property"
        subtitle={translate('Identify House', isTamil)}
        isTamil={isTamil}
        showBack
        onBack={() => router.back()}
      />

      {/* Search Input Bar */}
      <View style={styles.searchBarContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={Colors.textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder={translate('Search by owner, door number, street, phone...', isTamil)}
            placeholderTextColor="#94A3B8"
            value={query}
            onChangeText={setQuery}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Horizontal Panels */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {/* Ward filter */}
          <Text style={styles.filterLabel}>{translate('Ward', isTamil)}: </Text>
          {['All', '03', '04', '05'].map(w => (
            <TouchableOpacity
              key={w}
              onPress={() => setSelectedWard(w)}
              style={[styles.chip, selectedWard === w && styles.chipActive]}
            >
              <Text style={[styles.chipText, selectedWard === w && styles.chipTextActive]}>
                {w === 'All' ? 'All' : `Ward ${w}`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {/* Status filter */}
          <Text style={styles.filterLabel}>{translate('Status', isTamil)}: </Text>
          {['All', 'Paid', 'Partially Paid', 'Unpaid', 'Unverified'].map(s => (
            <TouchableOpacity
              key={s}
              onPress={() => setSelectedStatus(s)}
              style={[styles.chip, selectedStatus === s && styles.chipActive]}
            >
              <Text style={[styles.chipText, selectedStatus === s && styles.chipTextActive]}>
                {translate(s, isTamil)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Search results list */}
      <FlatList
        data={filteredProperties}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.listContainer, { padding: responsive.padding }]}
        renderItem={({ item }) => (
          <PropertyCard
            property={item}
            isTamil={isTamil}
            onPress={() => router.push({ pathname: '/property/details', params: { id: item.id } })}
          />
        )}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No matching properties</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your search filters or text query.</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  searchBarContainer: {
    backgroundColor: Colors.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    height: 44,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    color: Colors.text,
    fontSize: 14,
  },
  filterBar: {
    backgroundColor: Colors.white,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.text,
    width: 45,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    marginRight: 6,
  },
  chipActive: {
    backgroundColor: Colors.primary,
  },
  chipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },
  listContainer: {
    paddingBottom: 30,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 12,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
