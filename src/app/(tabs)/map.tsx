import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader } from '../../components/AppComponents';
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
  const { isTamil, properties, collections, locationHook } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [selectedWard, setSelectedWard] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');

  React.useEffect(() => {
    if (Platform.OS === 'web') {
      const handleMapMessage = (event: MessageEvent) => {
        if (event.data && event.data.type === 'select_house') {
          const houseId = event.data.id;
          router.push({
            pathname: '/(tabs)/camera',
            params: { forceMatchedId: houseId }
          });
        }
      };
      window.addEventListener('message', handleMapMessage);
      return () => window.removeEventListener('message', handleMapMessage);
    }
  }, [router]);

  // Center of Peraiyur
  const initialRegion = {
    latitude: 9.735821,
    longitude: 77.789240,
    latitudeDelta: 0.015,
    longitudeDelta: 0.015,
  };

  // Compile properties with their solid waste collection status
  const propertiesWithWasteStatus = useMemo(() => {
    return properties.map(p => {
      const colToday = collections.find(c => c.propertyId === p.id);
      
      let statusColor = Colors.unverified; // Grey
      let statusText = 'இன்னும் சேகரிக்கப்படவில்லை';
      let statusCode = 'Pending';

      if (colToday) {
        if (colToday.isSegregated) {
          statusColor = Colors.paid; // Green
          statusText = 'குப்பை பிரித்து வழங்கப்பட்டது';
          statusCode = 'Segregated';
        } else {
          statusColor = Colors.pending; // Red
          statusText = 'குப்பை பிரிக்கப்படவில்லை';
          statusCode = 'Unsegregated';
        }
      }

      return {
        ...p,
        statusColor,
        statusText,
        statusCode,
        colToday
      };
    });
  }, [properties, collections]);

  // Apply filters
  const filteredProperties = useMemo(() => {
    return propertiesWithWasteStatus.filter(p => {
      const wardMatch = selectedWard === 'All' || p.wardNumber === selectedWard;
      const statusMatch = selectedStatus === 'All' || p.statusCode === selectedStatus;
      return wardMatch && statusMatch;
    });
  }, [propertiesWithWasteStatus, selectedWard, selectedStatus]);

  // 1. Render Legend Header
  const renderLegend = () => (
    <View style={styles.legendContainer}>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.paid }]} />
          <Text style={styles.legendLabel}>பிரித்து வழங்கியது (ஆம்)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.pending }]} />
          <Text style={styles.legendLabel}>பிரிக்காதவை (இல்லை)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.unverified }]} />
          <Text style={styles.legendLabel}>இன்னும் சேகரிக்கப்படாதவை</Text>
        </View>
      </View>
    </View>
  );

  // 2. Render Filters Scroll
  const renderFilters = () => (
    <View style={styles.filterSection}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
        <Text style={styles.filterLabel}>வார்டு:</Text>
        {['All', '03', '04', '05'].map(w => (
          <TouchableOpacity
            key={w}
            onPress={() => setSelectedWard(w)}
            style={[styles.filterChip, selectedWard === w && styles.filterChipActive]}
          >
            <Text style={[styles.filterChipText, selectedWard === w && styles.filterChipTextActive]}>
              {w === 'All' ? 'அனைத்து வார்டுகள்' : `வார்டு ${w}`}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
        <Text style={styles.filterLabel}>நிலை:</Text>
        {[
          { code: 'All', name: 'அனைத்தும்' },
          { code: 'Segregated', name: 'பிரித்து வழங்கியது' },
          { code: 'Unsegregated', name: 'பிரிக்காதவை' },
          { code: 'Pending', name: 'சேகரிக்கப்படாதவை' }
        ].map(s => (
          <TouchableOpacity
            key={s.code}
            onPress={() => setSelectedStatus(s.code)}
            style={[styles.filterChip, selectedStatus === s.code && styles.filterChipActive]}
          >
            <Text style={[styles.filterChipText, selectedStatus === s.code && styles.filterChipTextActive]}>
              {s.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const handleMarkerCalloutPress = (p: any) => {
    // Navigate directly to Camera screen to collect waste from this house
    router.push({
      pathname: '/(tabs)/camera',
      params: { forceMatchedId: p.id }
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="வரைபடம்"
        subtitle="திடக்கழிவு சேகரிப்பு கள வரைபடம்"
        isTamil={isTamil}
      />

      {renderLegend()}
      {renderFilters()}

      <View style={styles.mapContainer}>
        {Platform.OS === 'web' ? (
          <iframe
            srcDoc={`
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
                <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
                <style>
                  html, body, #map { height: 100%; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
                  .leaflet-popup-content-wrapper { border-radius: 12px; padding: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
                  .leaflet-popup-content { font-size: 13px; color: #1e293b; line-height: 1.5; }
                  .custom-icon { display: flex; justify-content: center; align-items: center; }
                </style>
              </head>
              <body>
                <div id="map"></div>
                <script>
                  var map = L.map('map').setView([${initialRegion.latitude}, ${initialRegion.longitude}], 14);
                  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; OpenStreetMap contributors'
                  }).addTo(map);

                  // User location marker
                  var userLat = ${locationHook.location?.latitude || initialRegion.latitude};
                  var userLng = ${locationHook.location?.longitude || initialRegion.longitude};
                  L.circle([userLat, userLng], {
                    color: '#2563EB',
                    fillColor: '#3B82F6',
                    fillOpacity: 0.5,
                    radius: 150
                  }).addTo(map).bindPopup("<b>உங்கள் தற்போதைய இருப்பிடம் (அதிகாரி)</b>");

                  // Plot properties
                  var props = ${JSON.stringify(filteredProperties)};
                  props.forEach(function(p) {
                    var iconColor = p.statusColor;
                    var customIcon = L.divIcon({
                      className: 'custom-icon',
                      html: '<div style="background-color:' + iconColor + '; width: 18px; height: 18px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.35);"></div>',
                      iconSize: [18, 18],
                      iconAnchor: [9, 9]
                    });

                    var m = L.marker([p.latitude, p.longitude], { icon: customIcon }).addTo(map);
                    var html = '<div>' +
                      '<h4 style="margin:0 0 4px 0; color:#0f172a; font-size:13px; font-weight:bold;">' + p.ownerName + '</h4>' +
                      '<p style="margin:0 0 6px 0; color:#475569; font-size:11px;">கதவு எண்: ' + p.doorNumber + ' தெரு: ' + p.street + '</p>' +
                      '<p style="margin:0 0 8px 0; color:' + p.statusColor + '; font-weight:bold; font-size:11px;">' + p.statusText + '</p>' +
                      '<button onclick="window.parent.postMessage({type:\\'select_house\\', id:\\'' + p.id + '\\'}, \\'*\\')" style="background-color:#166534; color:white; border:none; padding:6px 12px; border-radius:6px; font-weight:bold; cursor:pointer; width:100%; font-size:11px;">கழிவு விவரம் சேகரி</button>' +
                      '</div>';
                    m.bindPopup(html);
                  });
                </script>
              </body>
              </html>
            `}
            style={{ width: '100%', height: '100%', border: 0 }}
            title="Leaflet Map"
          />
        ) : MapView && Marker ? (
          // Real Native Maps showing houses and collection status
          <MapView 
            style={styles.map} 
            initialRegion={initialRegion}
            showsUserLocation={true}
            followsUserLocation={true}
          >
            {filteredProperties.map((p) => (
              <Marker
                key={p.id}
                coordinate={{ latitude: p.latitude, longitude: p.longitude }}
                pinColor={p.statusColor}
              >
                <Callout onPress={() => handleMarkerCalloutPress(p)}>
                  <View style={styles.calloutCard}>
                    <Text style={styles.calloutTitle}>{p.ownerName}</Text>
                    <Text style={styles.calloutSub}>கதவு எண்: {p.doorNumber} • வார்டு {p.wardNumber}</Text>
                    <Text style={[styles.calloutPending, { color: p.statusColor }]}>
                      {p.statusText}
                    </Text>
                    <Text style={styles.calloutTap}>பதிவு செய்ய அழுத்தவும்</Text>
                  </View>
                </Callout>
              </Marker>
            ))}
          </MapView>
        ) : (
          // Fallback Visual Grid Map (Simulators & Web)
          <View style={styles.fallbackContainer}>
            <View style={styles.fallbackGrid}>
              <Text style={styles.fallbackGridTitle}>🛰️ பேரையூர் பேரூராட்சி திடக்கழிவு சேகரிப்பு வரைபடக் கட்டம்</Text>
              
              <ScrollView contentContainerStyle={styles.canvasScroll}>
                <View style={styles.canvas}>
                  {/* Center Dot - Panchayat Office */}
                  <View style={[styles.centerPoint, { top: '50%', left: '50%' }]}>
                    <Text style={styles.centerPointText}>பேரூராட்சி அலுவலகம்</Text>
                  </View>

                  {/* Draw mock properties as pins inside visual coordinate space */}
                  {filteredProperties.map((p) => {
                    const topPercent = 50 + (initialRegion.latitude - p.latitude) * 5000;
                    const leftPercent = 50 + (p.longitude - initialRegion.longitude) * 5000;

                    return (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => handleMarkerCalloutPress(p)}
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
                          <Text style={[styles.pinPopupText, { color: Colors.white, fontSize: 6 }]}>
                            {p.doorNumber}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
              
              <Text style={styles.fallbackInstruction}>
                வரைபடச் சிமுலேட்டர் இயங்குகிறது. ஏதேனும் ஒரு வீட்டின் குறியீட்டை அழுத்தி சேகரிப்பைப் பதிவு செய்யலாம்.
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Floating Action Button for Adding Houses */}
      <TouchableOpacity 
        style={styles.floatingAddButton}
        onPress={() => router.push('/property/add')}
      >
        <Ionicons name="add" size={20} color={Colors.white} />
        <Text style={styles.floatingAddButtonText}>புதிய வீடு</Text>
      </TouchableOpacity>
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
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendLabel: {
    fontSize: 9,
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
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.text,
    marginRight: 8,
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
    width: 160,
    padding: 6,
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
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  calloutTap: {
    fontSize: 9,
    color: Colors.blue,
    fontWeight: 'bold',
    marginTop: 2,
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
    fontSize: 11,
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
    width: 100,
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
    textAlign: 'center',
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
    lineHeight: 15,
  },
  floatingAddButton: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  floatingAddButtonText: {
    color: Colors.white,
    fontWeight: 'bold',
    marginLeft: 4,
    fontSize: 13,
  },
});


