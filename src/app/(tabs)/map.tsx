import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

// Conditional import for maps to avoid crash on web
let MapView: any = null;
let Marker: any = null;
let Callout: any = null;

if (Platform.OS !== 'web') {
  try {
    const MapsPackage = require('react-native-maps');
    MapView = MapsPackage.default;
    Marker = MapsPackage.Marker;
    Callout = MapsPackage.Callout;
  } catch (e) {
    console.warn('react-native-maps could not be loaded, using mock fallback map');
  }
}

export default function MapScreen() {
  const { isTamil, properties, bills } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [selectedWard, setSelectedWard] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');

  // Center of Peraiyur
  const initialRegion = {
    latitude: 9.735821,
    longitude: 77.789240,
    latitudeDelta: 0.015,
    longitudeDelta: 0.015,
  };

  // Compile properties with their calculated tax status and pending amount
  const propertiesWithTax = useMemo(() => {
    return properties.map(p => {
      const propBills = bills.filter(b => b.propertyId === p.id);
      const pendingAmount = propBills.reduce((sum, b) => sum + b.pendingAmount, 0);
      const totalAmount = propBills.reduce((sum, b) => sum + b.totalAmount, 0);
      const paidAmount = propBills.reduce((sum, b) => sum + b.paidAmount, 0);
      
      let statusColor = Colors.unverified;
      let statusText = 'Unverified';

      if (p.verificationStatus === 'Unverified') {
        statusColor = Colors.unverified;
        statusText = 'Unverified';
      } else if (pendingAmount === 0 && totalAmount > 0) {
        statusColor = Colors.paid;
        statusText = 'Paid';
      } else if (paidAmount > 0 && pendingAmount > 0) {
        statusColor = Colors.partial;
        statusText = 'Partially Paid';
      } else if (pendingAmount > 0) {
        statusColor = Colors.pending;
        statusText = 'Unpaid';
      }

      return {
        ...p,
        pendingAmount,
        statusColor,
        statusText
      };
    });
  }, [properties, bills]);

  // Apply filters
  const filteredProperties = useMemo(() => {
    return propertiesWithTax.filter(p => {
      const wardMatch = selectedWard === 'All' || p.wardNumber === selectedWard;
      const statusMatch = selectedStatus === 'All' || p.statusText === selectedStatus;
      return wardMatch && statusMatch;
    });
  }, [propertiesWithTax, selectedWard, selectedStatus]);

  // 1. Render Legend Header
  const renderLegend = () => (
    <View style={styles.legendContainer}>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.paid }]} />
          <Text style={styles.legendLabel}>{translate('Paid', isTamil)}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.partial }]} />
          <Text style={styles.legendLabel}>{translate('Partially Paid', isTamil)}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.pending }]} />
          <Text style={styles.legendLabel}>{translate('Unpaid', isTamil)}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.unverified }]} />
          <Text style={styles.legendLabel}>{translate('Unverified', isTamil)}</Text>
        </View>
      </View>
    </View>
  );

  // 2. Render Filters Scroll
  const renderFilters = () => (
    <View style={styles.filterSection}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
        {/* Ward select */}
        <Text style={styles.filterLabel}>{translate('Ward', isTamil)}:</Text>
        {['All', '03', '04', '05'].map(w => (
          <TouchableOpacity
            key={w}
            onPress={() => setSelectedWard(w)}
            style={[styles.filterChip, selectedWard === w && styles.filterChipActive]}
          >
            <Text style={[styles.filterChipText, selectedWard === w && styles.filterChipTextActive]}>
              {w === 'All' ? translate('All Wards', isTamil) : `Ward ${w}`}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
        {/* Status select */}
        <Text style={styles.filterLabel}>{translate('Status', isTamil)}:</Text>
        {['All', 'Paid', 'Partially Paid', 'Unpaid', 'Unverified'].map(s => (
          <TouchableOpacity
            key={s}
            onPress={() => setSelectedStatus(s)}
            style={[styles.filterChip, selectedStatus === s && styles.filterChipActive]}
          >
            <Text style={[styles.filterChipText, selectedStatus === s && styles.filterChipTextActive]}>
              {translate(s, isTamil)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const handleMarkerCalloutPress = (id: string) => {
    router.push({
      pathname: '/property/details',
      params: { id }
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Map"
        subtitle={translate('Google Map view', isTamil)}
        isTamil={isTamil}
      />

      {renderLegend()}
      {renderFilters()}

      <View style={styles.mapContainer}>
        {MapView && Marker ? (
          // Real Native Maps
          <MapView style={styles.map} initialRegion={initialRegion}>
            {filteredProperties.map((p) => (
              <Marker
                key={p.id}
                coordinate={{ latitude: p.latitude, longitude: p.longitude }}
                pinColor={p.statusColor}
              >
                <Callout onPress={() => handleMarkerCalloutPress(p.id)}>
                  <View style={styles.calloutCard}>
                    <Text style={styles.calloutTitle}>{p.ownerName}</Text>
                    <Text style={styles.calloutSub}>{p.propertyNumber} • {p.doorNumber}</Text>
                    <Text style={[styles.calloutPending, { color: p.statusColor }]}>
                      {p.pendingAmount > 0 ? `Pending: ₹${p.pendingAmount.toLocaleString()}` : 'Fully Paid'}
                    </Text>
                    <Text style={styles.calloutTap}>Tap to view details</Text>
                  </View>
                </Callout>
              </Marker>
            ))}
          </MapView>
        ) : (
          // Fallback Visual Grid Map (Simulators & Web)
          <View style={styles.fallbackContainer}>
            <View style={styles.fallbackGrid}>
              <Text style={styles.fallbackGridTitle}>🛰️ PERAIYUR PANCHAYAT COORDINATE CANVAS (MOCK MAP)</Text>
              
              <ScrollView contentContainerStyle={styles.canvasScroll}>
                <View style={styles.canvas}>
                  {/* Center Dot */}
                  <View style={[styles.centerPoint, { top: '50%', left: '50%' }]}>
                    <Text style={styles.centerPointText}>Panchayat Office</Text>
                  </View>

                  {/* Draw mock properties as pins inside visual coordinate space */}
                  {filteredProperties.map((p, idx) => {
                    // Compute coordinate offsets to display on canvas relative to center
                    const topPercent = 50 + (initialRegion.latitude - p.latitude) * 5000;
                    const leftPercent = 50 + (p.longitude - initialRegion.longitude) * 5000;

                    return (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => handleMarkerCalloutPress(p.id)}
                        style={[
                          styles.fallbackPin,
                          {
                            top: `${Math.min(90, Math.max(10, topPercent))}%`,
                            left: `${Math.min(90, Math.max(10, leftPercent))}%`,
                            backgroundColor: p.statusColor
                          }
                        ]}
                      >
                        <MaterialCommunityIcons name="home" size={14} color={Colors.white} />
                        <View style={styles.pinPopup}>
                          <Text style={styles.pinPopupName}>{p.ownerName}</Text>
                          <Text style={styles.pinPopupText}>₹{p.pendingAmount}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
              
              <Text style={styles.fallbackInstruction}>
                Map simulation grid running. Click on any house marker to inspect the bills.
              </Text>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  legendContainer: {
    backgroundColor: Colors.white,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 5,
  },
  legendLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Colors.textSecondary,
  },
  filterSection: {
    backgroundColor: Colors.white,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.text,
    marginRight: 6,
    width: 45,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },
  mapContainer: {
    flex: 1,
    backgroundColor: '#E2E8F0',
  },
  map: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  calloutCard: {
    width: 150,
    padding: 4,
  },
  calloutTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  calloutSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  calloutPending: {
    fontSize: 12,
    fontWeight: '700',
  },
  calloutTap: {
    fontSize: 9,
    color: Colors.blue,
    marginTop: 4,
    textDecorationLine: 'underline',
  },
  
  // Fallback map simulation
  fallbackContainer: {
    flex: 1,
    padding: 16,
    backgroundColor: Colors.background,
  },
  fallbackGrid: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  fallbackGridTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  canvasScroll: {
    flexGrow: 1,
  },
  canvas: {
    height: 350,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    position: 'relative',
    overflow: 'hidden',
  },
  centerPoint: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.pending,
    marginTop: -6,
    marginLeft: -6,
    alignItems: 'center',
  },
  centerPointText: {
    fontSize: 8,
    color: Colors.pending,
    fontWeight: '800',
    position: 'absolute',
    top: 14,
    width: 80,
    textAlign: 'center',
  },
  fallbackPin: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    marginTop: -12,
    marginLeft: -12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
    elevation: 3,
  },
  pinPopup: {
    position: 'absolute',
    top: -28,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    width: 70,
    alignItems: 'center',
  },
  pinPopupName: {
    color: Colors.white,
    fontSize: 7,
    fontWeight: '700',
  },
  pinPopupText: {
    color: '#38BDF8',
    fontSize: 7,
    fontWeight: 'bold',
  },
  fallbackInstruction: {
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 10,
  },
});
