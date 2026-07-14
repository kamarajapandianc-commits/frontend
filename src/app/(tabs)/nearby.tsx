import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, ScrollView, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, GPSStatusPanel, PropertyCard, translate } from '../../components/AppComponents';
import { calculateDistance } from '../../data/sampleData';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function NearbyScreen() {
  const { isTamil, properties, locationHook } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [distanceFilter, setDistanceFilter] = useState<number>(50); // meters
  const [showSimulator, setShowSimulator] = useState<boolean>(false);

  // Retrieve coordinates
  const lat = locationHook.location?.latitude || 0;
  const lng = locationHook.location?.longitude || 0;

  // Compute nearby properties with distance calculation
  const computedProperties = useMemo(() => {
    if (!locationHook.location) return [];
    
    return properties
      .map(p => {
        const dist = calculateDistance(lat, lng, p.latitude, p.longitude);
        return { ...p, distance: dist };
      })
      .filter(p => p.distance <= distanceFilter)
      .sort((a, b) => a.distance - b.distance);
  }, [properties, locationHook.location, lat, lng, distanceFilter]);

  // Group properties by distance intervals
  const veryCloseList = computedProperties.filter(p => p.distance <= 10);
  const nearbyList = computedProperties.filter(p => p.distance > 10 && p.distance <= 25);
  const possibleList = computedProperties.filter(p => p.distance > 25 && p.distance <= 50);

  // Simulation controls helper
  const handleSimulateSelect = (prop: any, offsetType: 'exact' | 'close' | 'medium' | 'far') => {
    let offsetLat = 0;
    let offsetLng = 0;

    if (offsetType === 'exact') {
      offsetLat = 0;
      offsetLng = 0;
    } else if (offsetType === 'close') {
      // ~6 meters offset
      offsetLat = 0.00004;
      offsetLng = 0.00003;
    } else if (offsetType === 'medium') {
      // ~18 meters offset
      offsetLat = -0.00012;
      offsetLng = 0.00010;
    } else if (offsetType === 'far') {
      // ~38 meters offset
      offsetLat = 0.00025;
      offsetLng = -0.00020;
    }

    locationHook.simulateLocation(
      prop.latitude + offsetLat,
      prop.longitude + offsetLng,
      5 // 5m accuracy
    );
    setShowSimulator(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Nearby Houses"
        subtitle={translate('Identify House', isTamil)}
        isTamil={isTamil}
      />
      
      <View style={styles.subHeader}>
        {/* GPS Live indicator */}
        <GPSStatusPanel
          latitude={lat}
          longitude={lng}
          accuracy={locationHook.location?.accuracy || null}
          isSimulated={locationHook.isSimulated}
          loading={locationHook.loading}
          isTamil={isTamil}
          onRefresh={locationHook.refreshLocation}
          onOpenSim={() => setShowSimulator(true)}
        />

        {/* Filter bar */}
        <View style={styles.filterBar}>
          <Text style={styles.filterTitle}>{translate('Search Radius', isTamil)}:</Text>
          <View style={styles.filterRow}>
            {[10, 25, 50].map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => setDistanceFilter(d)}
                style={[
                  styles.filterBtn,
                  distanceFilter === d && styles.filterBtnActive
                ]}
              >
                <Text style={[styles.filterBtnText, distanceFilter === d && styles.filterBtnTextActive]}>
                  {d}m
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        {computedProperties.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="map-marker-off-outline" size={60} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>{translate('No Properties Found', isTamil)}</Text>
            <Text style={styles.emptySubtitle}>
              {translate(`No registered properties found within ${distanceFilter} meters. Try increasing the search radius, simulated tele-portation, or register a new house.`, isTamil)}
            </Text>
            <TouchableOpacity onPress={() => setShowSimulator(true)} style={styles.simButtonTriggerInline}>
              <Text style={styles.simButtonTriggerInlineText}>{translate('Open GPS Simulator Panel', isTamil)}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            {/* Section 1: Very Close */}
            {veryCloseList.length > 0 && (
              <View style={styles.section}>
                <View style={[styles.sectionHeadingLine, { borderLeftColor: Colors.paid }]}>
                  <Text style={[styles.sectionHeading, { color: Colors.paid }]}>
                    {translate('Very Close', isTamil)} (0-10m)
                  </Text>
                </View>
                {veryCloseList.map(item => (
                  <PropertyCard
                    key={item.id}
                    property={item}
                    distance={item.distance}
                    isTamil={isTamil}
                    onPress={() => router.push({ pathname: '/property/details', params: { id: item.id } })}
                  />
                ))}
              </View>
            )}

            {/* Section 2: Nearby */}
            {nearbyList.length > 0 && (
              <View style={styles.section}>
                <View style={[styles.sectionHeadingLine, { borderLeftColor: Colors.partial }]}>
                  <Text style={[styles.sectionHeading, { color: Colors.partial }]}>
                    {translate('Nearby', isTamil)} (10-25m)
                  </Text>
                </View>
                {nearbyList.map(item => (
                  <PropertyCard
                    key={item.id}
                    property={item}
                    distance={item.distance}
                    isTamil={isTamil}
                    onPress={() => router.push({ pathname: '/property/details', params: { id: item.id } })}
                  />
                ))}
              </View>
            )}

            {/* Section 3: Possible Match */}
            {possibleList.length > 0 && (
              <View style={styles.section}>
                <View style={[styles.sectionHeadingLine, { borderLeftColor: Colors.blue }]}>
                  <Text style={[styles.sectionHeading, { color: Colors.blue }]}>
                    {translate('Possible Match', isTamil)} (25-50m)
                  </Text>
                </View>
                {possibleList.map(item => (
                  <PropertyCard
                    key={item.id}
                    property={item}
                    distance={item.distance}
                    isTamil={isTamil}
                    onPress={() => router.push({ pathname: '/property/details', params: { id: item.id } })}
                  />
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* GPS Simulator Modal */}
      <Modal
        visible={showSimulator}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSimulator(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: responsive.height * 0.8 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{translate('GPS Location Simulator', isTamil)}</Text>
              <TouchableOpacity onPress={() => setShowSimulator(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView contentContainerStyle={styles.modalScroll}>
              <Text style={styles.modalSubtitle}>
                Select a property coordinate to teleport the officer's current GPS location.
              </Text>
              
              <TouchableOpacity
                onPress={() => {
                  locationHook.resetToReal();
                  setShowSimulator(false);
                }}
                style={styles.realGpsBtn}
              >
                <Ionicons name="navigate" size={18} color={Colors.white} style={{ marginRight: 6 }} />
                <Text style={styles.realGpsBtnText}>{translate('Use Real GPS / Reset Coordinates', isTamil)}</Text>
              </TouchableOpacity>
              
              <View style={styles.divider} />
              
              {properties.map((p) => (
                <View key={p.id} style={styles.simPropCard}>
                  <Text style={styles.simPropName}>{p.ownerName} ({p.propertyNumber})</Text>
                  <Text style={styles.simPropDoor}>{p.doorNumber}, {p.street}</Text>
                  <View style={styles.simButtonRow}>
                    <TouchableOpacity
                      onPress={() => handleSimulateSelect(p, 'exact')}
                      style={[styles.simTypeBtn, { backgroundColor: Colors.paid }]}
                    >
                      <Text style={styles.simTypeBtnText}>Exact (0m)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleSimulateSelect(p, 'close')}
                      style={[styles.simTypeBtn, { backgroundColor: Colors.primary }]}
                    >
                      <Text style={styles.simTypeBtnText}>Very Close (6m)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleSimulateSelect(p, 'medium')}
                      style={[styles.simTypeBtn, { backgroundColor: Colors.partial }]}
                    >
                      <Text style={styles.simTypeBtnText}>Nearby (18m)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleSimulateSelect(p, 'far')}
                      style={[styles.simTypeBtn, { backgroundColor: Colors.blue }]}
                    >
                      <Text style={styles.simTypeBtnText}>Possible (35m)</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  subHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: Colors.background,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  filterRow: {
    flexDirection: 'row',
  },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    marginLeft: 6,
  },
  filterBtnActive: {
    backgroundColor: Colors.primary,
  },
  filterBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.textSecondary,
  },
  filterBtnTextActive: {
    color: Colors.white,
  },
  container: {
    flexGrow: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    paddingHorizontal: 20,
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  simButtonTriggerInline: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  simButtonTriggerInlineText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 13,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeadingLine: {
    borderLeftWidth: 4,
    paddingLeft: 8,
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 12,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
  },
  modalScroll: {
    paddingBottom: 20,
  },
  modalSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 14,
  },
  realGpsBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  realGpsBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 13,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginBottom: 16,
  },
  simPropCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  simPropName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  simPropDoor: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  simButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  simTypeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    marginBottom: 4,
    minWidth: '22%',
    alignItems: 'center',
  },
  simTypeBtnText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
});
