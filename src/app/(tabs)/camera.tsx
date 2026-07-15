import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, Alert, SafeAreaView, ActivityIndicator, Platform, ScrollView } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader } from '../../components/AppComponents';
import { calculateDistance, Property } from '../../data/sampleData';
import Colors from '../../constants/Colors';

const MOCK_HOUSE_IMAGES = [
  { label: 'குடியிருப்பு வீடு 1', uri: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400' },
  { label: 'குடியிருப்பு வீடு 2', uri: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=400' },
  { label: 'வணிக வளாகம்', uri: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=400' }
];

export default function CameraScreen() {
  const { isTamil, currentOfficer, properties, addSolidWasteCollection, locationHook } = useApp();
  const router = useRouter();
  const params = useLocalSearchParams();
  const forceMatchedId = params.forceMatchedId as string | undefined;

  const [permission, requestPermission] = useCameraPermissions();
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [flash, setFlash] = useState<boolean>(false);
  
  // Solid waste form states
  const [matchedProperty, setMatchedProperty] = useState<Property | null>(null);
  const [wasteGiven, setWasteGiven] = useState<boolean>(true);
  const [isSegregated, setIsSegregated] = useState<boolean | null>(null);
  const [showPropertySelector, setShowPropertySelector] = useState<boolean>(false);

  const cameraRef = useRef<any>(null);

  const lat = locationHook.location?.latitude || 9.735821;
  const lng = locationHook.location?.longitude || 77.789240;
  const acc = locationHook.location?.accuracy || 5;
  const timestamp = new Date().toLocaleString('ta-IN');

  // Auto-request permissions on mount
  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);

  // When forceMatchedId changes, pre-select that property directly
  useEffect(() => {
    if (forceMatchedId) {
      const found = properties.find(p => p.id === forceMatchedId);
      if (found) {
        setMatchedProperty(found);
      }
    }
  }, [forceMatchedId, properties]);

  // When photo changes or is captured, auto-match the nearest property by GPS (if not forced from map)
  useEffect(() => {
    if (photo && !forceMatchedId) {
      let nearestProp: Property | null = null;
      let minDistance = 999999;
      
      properties.forEach(p => {
        const dist = calculateDistance(lat, lng, p.latitude, p.longitude);
        if (dist < minDistance) {
          minDistance = dist;
          nearestProp = p;
        }
      });

      // Match nearest property within 80m
      if (nearestProp && minDistance <= 80) {
        setMatchedProperty(nearestProp);
      } else {
        // Fallback to first property if nothing is close, but let user select
        setMatchedProperty(properties[0]);
      }
      setIsSegregated(null);
      setShowPropertySelector(false);
    }
  }, [photo, lat, lng, properties, forceMatchedId]);

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        setLoading(true);

        // 1. Verify GPS location services are enabled
        const isEnabled = await Location.hasServicesEnabledAsync();
        if (!isEnabled) {
          Alert.alert(
            isTamil ? 'ஜிபிஎஸ் முடக்கப்பட்டுள்ளது' : 'GPS Location Disabled',
            isTamil 
              ? 'தயவுசெய்து உங்கள் மொபைலில் ஜிபிஎஸ் இருப்பிட சேவையை ஆன் செய்யவும்.'
              : 'Please turn on GPS location services on your device to continue.'
          );
          setLoading(false);
          return;
        }

        // 2. Verify and request GPS location permissions
        let { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          const permissionReq = await Location.requestForegroundPermissionsAsync();
          status = permissionReq.status;
        }

        if (status !== 'granted') {
          Alert.alert(
            isTamil ? 'அனுமதி மறுக்கப்பட்டது' : 'Permission Denied',
            isTamil 
              ? 'ஜிபிஎஸ் இருப்பிட அனுமதி இல்லாமல் உங்களால் புகைப்படம் எடுக்க முடியாது. அமைப்புகளில் இருப்பிட அனுமதியை இயக்கவும்.'
              : 'GPS location permission is required. Please enable it in your device settings.'
          );
          setLoading(false);
          return;
        }

        // 3. Fetch latest accurate GPS location
        const currentPosition = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        // 4. Update the location hook state
        locationHook.simulateLocation(
          currentPosition.coords.latitude,
          currentPosition.coords.longitude,
          Math.round(currentPosition.coords.accuracy || 5)
        );

        const options = { quality: 0.8, base64: false };
        const data = await cameraRef.current.takePictureAsync(options);
        setPhoto(data.uri);
      } catch (error) {
        console.error('Failed to take picture:', error);
        Alert.alert(
          isTamil ? 'பிழை' : 'Error', 
          isTamil ? 'புகைப்படம் எடுக்க முடியவில்லை. மாற்று வழியைப் பயன்படுத்துகிறோம்.' : 'Failed to take photo. Using simulator fallback.'
        );
        setPhoto(MOCK_HOUSE_IMAGES[0].uri);
      } finally {
        setLoading(false);
      }
    } else {
      // Simulator fallback: select mock image
      setPhoto(MOCK_HOUSE_IMAGES[0].uri);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
    }
  };

  const handleSaveCollection = () => {
    if (!photo || !matchedProperty) return;
    if (wasteGiven && isSegregated === null) {
      Alert.alert('தேர்வு செய்க', 'குப்பை பிரித்து வழங்கப்பட்டதா இல்லையா என்பதைத் தேர்ந்தெடுக்கவும்.');
      return;
    }

    setLoading(true);

    const smsSent = wasteGiven && !isSegregated;
    const smsContent = smsSent 
      ? `உங்கள் குப்பை உங்கள் பொறுப்பு! ${matchedProperty.ownerName} அவர்களே, தயவுசெய்து உங்கள் வீட்டு குப்பைகளை மக்கும் மற்றும் மக்காத குப்பைகளாக பிரித்து வழங்குமாறு கேட்டுக்கொள்கிறோம். நன்றி! - பேரூராட்சி நிர்வாகம்`
      : undefined;

    // Simulate database write
    setTimeout(() => {
      addSolidWasteCollection({
        propertyId: matchedProperty.id,
        ownerName: matchedProperty.ownerName,
        ownerPhone: matchedProperty.ownerPhone,
        doorNumber: matchedProperty.doorNumber,
        wardNumber: matchedProperty.wardNumber,
        street: matchedProperty.street,
        photoUri: photo,
        wasteGiven,
        isSegregated: wasteGiven ? !!isSegregated : false,
        latitude: lat,
        longitude: lng,
        smsSent,
        smsContent
      });

      setLoading(false);

      if (smsSent) {
        // Warning SMS simulation alert
        Alert.alert(
          'எச்சரிக்கை குறுஞ்செய்தி அனுப்பப்பட்டது!',
          `பெறுநர்: +91 ${matchedProperty.ownerPhone}\nஉரிமையாளர்: ${matchedProperty.ownerName}\n\nஅனுப்பப்பட்ட செய்தி:\n"${smsContent}"`,
          [
            {
              text: 'சரி',
              onPress: () => {
                setPhoto(null);
                setMatchedProperty(null);
                setIsSegregated(null);
                setWasteGiven(true);
                router.replace('/(tabs)/dashboard');
              }
            }
          ]
        );
      } else {
        Alert.alert(
          'சேகரிப்பு வெற்றிகரமாகப் பதிவு செய்யப்பட்டது!',
          wasteGiven 
            ? 'குப்பைகள் மக்கும் மற்றும் மக்காதவை என பிரிக்கப்பட்டு சேகரிக்கப்பட்டது.'
            : 'வீட்டில் குப்பை வழங்கப்படவில்லை எனப் பதிவு செய்யப்பட்டது.',
          [
            {
              text: 'சரி',
              onPress: () => {
                setPhoto(null);
                setMatchedProperty(null);
                setIsSegregated(null);
                setWasteGiven(true);
                router.replace('/(tabs)/dashboard');
              }
            }
          ]
        );
      }
    }, 1000);
  };

  const renderWatermark = () => (
    <View style={styles.watermarkContainer}>
      <Text style={styles.watermarkText}>📷 திடக்கழிவு கண்காணிப்புப் பிரிவு</Text>
      <Text style={styles.watermarkText}>👷 அதிகாரி: {currentOfficer?.name || 'செல்வம்'}</Text>
      <Text style={styles.watermarkText}>📍 அட்சரேகை: {lat.toFixed(6)} | தீர்க்கரேகை: {lng.toFixed(6)} (±{acc}m)</Text>
      <Text style={styles.watermarkText}>📅 {timestamp}</Text>
    </View>
  );

  if (!permission) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  // Camera Fallback if permission is denied, or running on simulator
  const useSimulatorFeed = !permission.granted || Platform.OS === 'web';

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="கேமரா"
        subtitle="வீட்டு புகைப்படம் மற்றும் கழிவு விவரங்கள்"
        isTamil={isTamil}
      />

      <View style={styles.content}>
        {photo ? (
          // Captured Preview and Segregation Logging Layout
          <View style={styles.previewContainer}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <View style={styles.responsiveContainer}>
                <View style={styles.imageWrapper}>
                <Image source={{ uri: photo }} style={styles.previewImage} />
                {renderWatermark()}
              </View>

              {/* Matched Property Card details */}
              <View style={styles.propertyCard}>
                <View style={styles.propertyCardHeader}>
                  <Ionicons name="location-sharp" size={20} color={Colors.primary} />
                  <Text style={styles.propertyCardTitle}>அருகிலுள்ள கண்டறியப்பட்ட சொத்து</Text>
                </View>

                {matchedProperty && (
                  <View style={styles.propertyDetails}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>உரிமையாளர்:</Text>
                      <Text style={styles.detailValue}>{matchedProperty.ownerName}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>கதவு எண் & வார்டு:</Text>
                      <Text style={styles.detailValue}>{matchedProperty.doorNumber}, வார்டு {matchedProperty.wardNumber}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>தெரு:</Text>
                      <Text style={styles.detailValue}>{matchedProperty.street}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>அலைபேசி எண்:</Text>
                      <Text style={styles.detailValue}>+91 {matchedProperty.ownerPhone}</Text>
                    </View>
                  </View>
                )}

                {/* Switch property manually if GPS mismatch */}
                <TouchableOpacity 
                  onPress={() => setShowPropertySelector(!showPropertySelector)} 
                  style={styles.changePropertyBtn}
                >
                  <Text style={styles.changePropertyBtnText}>
                    {showPropertySelector ? 'விவரங்களை மறை' : 'மாற்று சொத்தைத் தேர்ந்தெடு'}
                  </Text>
                  <Ionicons name={showPropertySelector ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.primary} />
                </TouchableOpacity>

                {showPropertySelector && (
                  <View style={styles.propertySelectorList}>
                    {properties.map((p) => (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => {
                          setMatchedProperty(p);
                          setShowPropertySelector(false);
                        }}
                        style={[
                          styles.selectorItem, 
                          matchedProperty?.id === p.id && styles.selectorItemActive
                        ]}
                      >
                        <Text style={[styles.selectorItemText, matchedProperty?.id === p.id && styles.selectorItemTextActive]}>
                          {p.ownerName} ({p.doorNumber}, {p.street})
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Waste Collection Status Form */}
              <View style={styles.formCard}>
                <Text style={styles.formTitle}>குப்பை வழங்கப்பட்டதா? (Waste Collected?)</Text>
                
                <View style={styles.optionsRow}>
                  <TouchableOpacity
                    onPress={() => {
                      setWasteGiven(true);
                      setIsSegregated(null);
                    }}
                    style={[
                      styles.optionBtn, 
                      { borderColor: Colors.paid },
                      wasteGiven === true ? { backgroundColor: Colors.paid } : { backgroundColor: Colors.white }
                    ]}
                  >
                    <Ionicons name="checkmark-circle" size={18} color={wasteGiven === true ? Colors.white : Colors.paid} style={{ marginRight: 6 }} />
                    <Text style={[styles.optionBtnText, { color: wasteGiven === true ? Colors.white : Colors.paid }]}>வழங்கப்பட்டது</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      setWasteGiven(false);
                      setIsSegregated(false);
                    }}
                    style={[
                      styles.optionBtn, 
                      { borderColor: Colors.pending },
                      wasteGiven === false ? { backgroundColor: Colors.pending } : { backgroundColor: Colors.white }
                    ]}
                  >
                    <Ionicons name="close-circle" size={18} color={wasteGiven === false ? Colors.white : Colors.pending} style={{ marginRight: 6 }} />
                    <Text style={[styles.optionBtnText, { color: wasteGiven === false ? Colors.white : Colors.pending }]}>வழங்கப்படவில்லை</Text>
                  </TouchableOpacity>
                </View>

                {wasteGiven && (
                  <View style={{ marginTop: 16, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 14 }}>
                    <Text style={styles.formTitle}>குப்பையை பிரித்து வழங்கினாரா? (Is Segregated?)</Text>
                    
                    {/* YES option */}
                    <TouchableOpacity
                      onPress={() => setIsSegregated(true)}
                      style={[styles.checkboxRow, isSegregated === true && styles.checkboxRowActive]}
                    >
                      <Ionicons
                        name={isSegregated === true ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={isSegregated === true ? Colors.paid : Colors.textSecondary}
                      />
                      <View style={styles.checkboxLabelContainer}>
                        <Text style={[styles.checkboxText, isSegregated === true && styles.checkboxTextActive]}>ஆம்</Text>
                        <Text style={styles.checkboxSubText}>(மக்கும் மற்றும் மக்காத குப்பையாக பிரிக்கப்பட்டது)</Text>
                      </View>
                    </TouchableOpacity>

                    {/* NO option */}
                    <TouchableOpacity
                      onPress={() => setIsSegregated(false)}
                      style={[styles.checkboxRow, isSegregated === false && styles.checkboxRowActive]}
                    >
                      <Ionicons
                        name={isSegregated === false ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={isSegregated === false ? Colors.pending : Colors.textSecondary}
                      />
                      <View style={styles.checkboxLabelContainer}>
                        <Text style={[styles.checkboxText, isSegregated === false && styles.checkboxTextActive]}>இல்லை</Text>
                        <Text style={styles.checkboxSubText}>(குப்பை பிரிக்கப்படவில்லை, எச்சரிக்கை SMS அனுப்பப்படும்)</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Submission Action Buttons */}
              <View style={styles.previewActions}>
                <TouchableOpacity
                  onPress={() => setPhoto(null)}
                  style={[styles.actionButton, { backgroundColor: Colors.textSecondary }]}
                >
                  <Ionicons name="close-circle" size={20} color={Colors.white} />
                  <Text style={styles.actionButtonText}>மறுபடியும் எடு</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  onPress={handleSaveCollection}
                  disabled={loading}
                  style={[styles.actionButton, { backgroundColor: Colors.primary }]}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={20} color={Colors.white} />
                      <Text style={styles.actionButtonText}>பதிவு செய்க</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
            </ScrollView>
          </View>
        ) : (
          // Active Camera Feed Layout
          <View style={styles.cameraContainer}>
            {useSimulatorFeed ? (
              // Simulator Fallback layout
              <View style={styles.simulatorFeed}>
                <MaterialCommunityIcons name="video-off" size={48} color={Colors.textSecondary} />
                <Text style={styles.simTitle}>கேமரா சாதனம் இல்லை (சிமுலேட்டர்)</Text>
                <Text style={styles.simSub}>கீழே உள்ள ஏதாவது ஒரு மாற்று மாதிரி வீட்டைப் புகைப்படம் எடுக்கத் தேர்ந்தெடுக்கவும்:</Text>
                
                {MOCK_HOUSE_IMAGES.map((img, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => setPhoto(img.uri)}
                    style={styles.simImageCard}
                  >
                    <Image source={{ uri: img.uri }} style={styles.simCardThumb} />
                    <Text style={styles.simCardLabel}>{img.label}</Text>
                  </TouchableOpacity>
                ))}

                <TouchableOpacity onPress={pickImage} style={styles.galleryButton}>
                  <Ionicons name="images-outline" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.galleryButtonText}>புகைப்படக் கூடத்திலிருந்து எடு (Gallery)</Text>
                </TouchableOpacity>
              </View>
            ) : (
              // Real Camera View
              <CameraView
                style={styles.camera}
                facing="back"
                enableTorch={flash}
                ref={cameraRef}
              >
                <View style={styles.cameraHeader}>
                  <TouchableOpacity onPress={() => setFlash(!flash)} style={styles.iconButton}>
                    <Ionicons name={flash ? 'flash' : 'flash-off'} size={24} color={Colors.white} />
                  </TouchableOpacity>
                </View>
                
                {renderWatermark()}
                
                <View style={styles.cameraFooter}>
                  <TouchableOpacity onPress={pickImage} style={styles.galleryBtn}>
                    <Ionicons name="images" size={28} color={Colors.white} />
                  </TouchableOpacity>
                  
                  <TouchableOpacity onPress={takePicture} style={styles.captureBtn}>
                    <View style={styles.captureBtnInner} />
                  </TouchableOpacity>
                  
                  <View style={{ width: 44 }} /> {/* Spacer */}
                </View>
              </CameraView>
            )}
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
  responsiveContainer: {
    maxWidth: 700,
    width: '100%',
    alignSelf: 'center',
  },
  content: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  cameraHeader: {
    paddingHorizontal: 16,
    alignItems: 'flex-end',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  watermarkContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    padding: 12,
    marginHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  watermarkText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 16,
  },
  cameraFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingBottom: 20,
  },
  galleryBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  captureBtnInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.white,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  imageWrapper: {
    width: '100%',
    height: 240,
    backgroundColor: '#000',
    justifyContent: 'flex-end',
    paddingBottom: 12,
  },
  previewImage: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    resizeMode: 'cover',
  },
  propertyCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    margin: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  propertyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 8,
  },
  propertyCardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
    marginLeft: 6,
  },
  propertyDetails: {
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  detailLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: 'bold',
  },
  changePropertyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryLight,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 8,
  },
  changePropertyBtnText: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: 'bold',
    marginRight: 4,
  },
  propertySelectorList: {
    marginTop: 10,
    maxHeight: 180,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  selectorItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  selectorItemActive: {
    backgroundColor: Colors.primary + '10',
  },
  selectorItemText: {
    fontSize: 12,
    color: Colors.text,
  },
  selectorItemTextActive: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  formCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  formTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 12,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  checkboxRowActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  checkboxLabelContainer: {
    marginLeft: 10,
    flex: 1,
  },
  checkboxText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
  },
  checkboxTextActive: {
    color: Colors.primary,
  },
  checkboxSubText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  actionButton: {
    flexDirection: 'row',
    height: 48,
    width: '48%',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  },
  actionButtonText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 14,
    marginLeft: 6,
  },
  
  // Simulator Layout
  simulatorFeed: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  simTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 12,
    marginBottom: 4,
  },
  simSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 16,
  },
  simImageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 8,
    marginBottom: 12,
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  simCardThumb: {
    width: 60,
    height: 45,
    borderRadius: 6,
    marginRight: 12,
  },
  simCardLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  galleryButton: {
    flexDirection: 'row',
    height: 42,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 8,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    backgroundColor: Colors.white,
  },
  galleryButtonText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 13,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    width: '48%',
    backgroundColor: Colors.white,
  },
  optionBtnActive: {
    backgroundColor: Colors.primaryLight,
  },
  optionBtnText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  optionBtnTextActive: {
    color: Colors.white,
  },
});
