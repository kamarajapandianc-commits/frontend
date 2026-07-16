import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, Alert, SafeAreaView, ActivityIndicator, Platform, ScrollView, TextInput } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader } from '../../components/AppComponents';
import { calculateDistance, Property } from '../../data/sampleData';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function CameraScreen() {
  const { isTamil, currentOfficer, properties, addSolidWasteCollection, locationHook } = useApp();
  const router = useRouter();
  const responsive = useResponsive();
  const params = useLocalSearchParams();
  const forceMatchedId = params.targetId as string | undefined;

  const [permission, requestPermission] = useCameraPermissions();
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [flash, setFlash] = useState<boolean>(false);
  const [showCamera, setShowCamera] = useState<boolean>(false);
  
  // Custom date state (Defaults to today's date)
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().substring(0, 10)
  );

  // Dynamic street list and active street selection
  const defaultStreets = ['மெயின் ரோடு', 'சன்னாசி தெரு', 'நேதாஜி ரோடு', 'பஜார் வீதி'];
  const [streetsList, setStreetsList] = useState<string[]>(defaultStreets);
  const [selectedStreet, setSelectedStreet] = useState<string>('');

  // Waste logging states
  const [matchedProperty, setMatchedProperty] = useState<Property | null>(null);
  const [wasteGiven, setWasteGiven] = useState<boolean>(true);
  const [isSegregated, setIsSegregated] = useState<boolean | null>(null);
  
  // Search & Selector states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showPropertySelector, setShowPropertySelector] = useState<boolean>(false);

  const cameraRef = useRef<any>(null);

  const lat = locationHook.location?.latitude || 9.735821;
  const lng = locationHook.location?.longitude || 77.789240;
  const acc = locationHook.location?.accuracy || 5;

  // Auto-request permissions on mount
  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);

  // Compile the list of unique street names dynamically from registered houses
  useEffect(() => {
    const dbStreets = Array.from(new Set(properties.map(p => p.street))).filter(Boolean);
    const combined = Array.from(new Set([...defaultStreets, ...dbStreets]));
    setStreetsList(combined);
    
    // Set default selected street if not set yet
    if (combined.length > 0 && !selectedStreet) {
      setSelectedStreet(combined[0]);
    }
  }, [properties]);

  // Sync / select property when forced or based on nearest location & selected street
  useEffect(() => {
    if (forceMatchedId) {
      const found = properties.find(p => p.id === forceMatchedId);
      if (found) {
        setMatchedProperty(found);
        // Force the street to match the property's street for visual alignment
        setSelectedStreet(found.street);
        return;
      }
    }

    if (!selectedStreet) return;

    // Filter properties strictly on the selected street
    const streetProps = properties.filter(p => p.street === selectedStreet);

    if (streetProps.length > 0) {
      let nearestProp: Property | null = null;
      let minDistance = 999999;
      
      streetProps.forEach(p => {
        const dist = calculateDistance(lat, lng, p.latitude, p.longitude);
        if (dist < minDistance) {
          minDistance = dist;
          nearestProp = p;
        }
      });

      // Select the nearest house on the selected street
      setMatchedProperty(nearestProp || streetProps[0]);
    } else {
      setMatchedProperty(null);
    }
  }, [forceMatchedId, properties, lat, lng, selectedStreet]);

  // Calculate distance from currently selected property
  const distance = matchedProperty
    ? calculateDistance(lat, lng, matchedProperty.latitude, matchedProperty.longitude)
    : null;

  // Filter properties by search query AND current street selection to maintain accuracy
  const propertiesOnStreet = selectedStreet
    ? properties.filter(p => p.street === selectedStreet)
    : properties;

  const filteredProperties = searchQuery.trim() === ''
    ? propertiesOnStreet
    : propertiesOnStreet.filter(p => 
        p.ownerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.doorNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.propertyNumber.toLowerCase().includes(searchQuery.toLowerCase())
      );

  const changeDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    setSelectedDate(current.toISOString().substring(0, 10));
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        setLoading(true);
        const options = { quality: 0.8, base64: false };
        const data = await cameraRef.current.takePictureAsync(options);
        setPhoto(data.uri);
        setShowCamera(false);
      } catch (error) {
        console.error('Failed to take picture:', error);
        Alert.alert(
          isTamil ? 'பிழை' : 'Error', 
          isTamil ? 'புகைப்படம் எடுக்க முடியவில்லை.' : 'Failed to take photo.'
        );
      } finally {
        setLoading(false);
      }
    } else {
      // Fallback
      setPhoto('https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400');
      setShowCamera(false);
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
    if (!matchedProperty) {
      Alert.alert(isTamil ? 'சொத்தைத் தேர்ந்தெடுக்கவும்' : 'Select Property', isTamil ? 'விவரங்களைச் சேமிக்க ஒரு சொத்தைத் தேர்ந்தெடுக்க வேண்டும்.' : 'Please select a property first.');
      return;
    }
    if (wasteGiven && isSegregated === null) {
      Alert.alert(isTamil ? 'தேர்வு செய்க' : 'Selection Required', isTamil ? 'குப்பை பிரித்து வழங்கப்பட்டதா இல்லையா என்பதைத் தேர்ந்தெடுக்கவும்.' : 'Please choose if waste was segregated.');
      return;
    }

    setLoading(true);

    const smsSent = wasteGiven && !isSegregated;
    const smsContent = smsSent 
      ? `உங்கள் குப்பை உங்கள் பொறுப்பு! ${matchedProperty.ownerName} அவர்களே, கதவு எண் ${matchedProperty.doorNumber} முகவரியில் உள்ள உங்கள் வீட்டு குப்பைகளை மக்கும் மற்றும் மக்காத குப்பைகளாக பிரித்து வழங்குமாறு கேட்டுக்கொள்கிறோம். நன்றி! - பேரூராட்சி நிர்வாகம்`
      : undefined;

    // Save collection entry
    addSolidWasteCollection({
      propertyId: matchedProperty.id,
      ownerName: matchedProperty.ownerName,
      ownerPhone: matchedProperty.ownerPhone,
      doorNumber: matchedProperty.doorNumber,
      wardNumber: matchedProperty.wardNumber,
      street: matchedProperty.street,
      photoUri: photo || '',
      wasteGiven,
      isSegregated: wasteGiven ? !!isSegregated : false,
      latitude: lat,
      longitude: lng,
      smsSent,
      smsContent,
      collectedDate: selectedDate
    });

    // Simulated short delay for UX
    setTimeout(() => {
      setLoading(false);
      
      const successMessage = wasteGiven 
        ? (isSegregated ? (isTamil ? 'குப்பைகள் மக்கும்/மக்காதவை எனப் பிரிக்கப்பட்டுச் சேகரிக்கப்பட்டது.' : 'Waste was collected in segregated state.') : (isTamil ? 'குப்பைகள் பிரிக்கப்படவில்லை. எச்சரிக்கை குறுஞ்செய்தி அனுப்பப்பட்டது.' : 'Waste was not segregated. Warning SMS sent.'))
        : (isTamil ? 'வீட்டில் குப்பை வழங்கப்படவில்லை எனப் பதிவு செய்யப்பட்டது.' : 'Logged that no waste was given.');

      Alert.alert(
        isTamil ? 'சேகரிப்பு வெற்றிகரமாகப் பதிவு செய்யப்பட்டது!' : 'Collection Logged Successfully!',
        `${successMessage}\n\nதேதி: ${selectedDate}`,
        [
          {
            text: isTamil ? 'சரி' : 'OK',
            onPress: () => {
              setPhoto(null);
              setIsSegregated(null);
              setWasteGiven(true);
              setSearchQuery('');
              router.replace('/(tabs)/dashboard');
            }
          }
        ]
      );
    }, 800);
  };

  const renderWatermark = () => (
    <View style={styles.watermarkContainer}>
      <Text style={styles.watermarkText}>📷 திடக்கழிவு கண்காணிப்புப் பிரிவு</Text>
      <Text style={styles.watermarkText}>📍 அட்சரேகை: {lat.toFixed(6)} | தீர்க்கரேகை: {lng.toFixed(6)} (±{acc}m)</Text>
      <Text style={styles.watermarkText}>📅 தேதி: {selectedDate}</Text>
    </View>
  );

  if (showCamera) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AppHeader title="கேமரா" subtitle="புகைப்படம் எடுக்கவும்" isTamil={isTamil} showBack onBack={() => setShowCamera(false)} />
        <View style={styles.cameraContainer}>
          {Platform.OS === 'web' || !permission?.granted ? (
            <View style={styles.simulatorFeed}>
              <MaterialCommunityIcons name="video-off" size={48} color={Colors.textSecondary} />
              <Text style={styles.simTitle}>கேமரா சாதனம் இல்லை (சிமுலேட்டர்)</Text>
              <TouchableOpacity onPress={() => {
                setPhoto('https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400');
                setShowCamera(false);
              }} style={styles.simImageBtn}>
                <Text style={styles.simImageBtnText}>மாதிரி புகைப்படத்தைப் பயன்படுத்து</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <CameraView style={styles.camera} facing="back" enableTorch={flash} ref={cameraRef}>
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
                <TouchableOpacity onPress={() => setShowCamera(false)} style={styles.galleryBtn}>
                  <Ionicons name="close-circle" size={28} color={Colors.white} />
                </TouchableOpacity>
              </View>
            </CameraView>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="திடக்கழிவு தினசரிப் பதிவு"
        subtitle="Daily Waste Logging"
        isTamil={isTamil}
      />

      {/* Top Date Selector Bar */}
      <View style={styles.dateSelectorBar}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.dateArrowBtn}>
          <Ionicons name="chevron-back" size={22} color={Colors.primary} />
        </TouchableOpacity>
        <View style={styles.dateDisplayContainer}>
          <Ionicons name="calendar-outline" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.dateDisplayText}>{selectedDate}</Text>
        </View>
        <TouchableOpacity onPress={() => changeDate(1)} style={styles.dateArrowBtn}>
          <Ionicons name="chevron-forward" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Top Street Selector Bar */}
      <View style={styles.streetSelectorBar}>
        <Text style={styles.streetSelectorLabel}>தெரு (Street):</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.streetScroll}>
          {streetsList.map(str => (
            <TouchableOpacity
              key={str}
              onPress={() => setSelectedStreet(str)}
              style={[styles.streetChip, selectedStreet === str && styles.streetChipActive]}
            >
              <Text style={[styles.streetChipText, selectedStreet === str && styles.streetChipTextActive]}>
                {str}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.responsiveContainer}>
          
          {/* Live Location Panel */}
          <View style={styles.locationSummaryPanel}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="navigate-circle" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.locationTitle}>அதிகாரி தற்போதைய இருப்பிடம் (Live GPS)</Text>
            </View>
            <Text style={styles.locationText}>
              Lat: {lat.toFixed(6)}, Lng: {lng.toFixed(6)} (துல்லியம்: ±{acc} மீ)
            </Text>
          </View>

          {/* Property Card details */}
          <View style={styles.propertyCard}>
            <View style={styles.propertyCardHeader}>
              <Ionicons name="location-sharp" size={20} color={Colors.primary} />
              <Text style={styles.propertyCardTitle}>தேர்ந்தெடுக்கப்பட்ட சொத்து (Selected Property)</Text>
            </View>

            {matchedProperty ? (
              <View style={styles.propertyDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>சொத்து எண்:</Text>
                  <Text style={styles.detailValue}>{matchedProperty.propertyNumber}</Text>
                </View>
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

                {/* GPS Distance / Address Verification Widget */}
                {distance !== null && (
                  <View style={[
                    styles.verificationWidget, 
                    distance <= 30 ? styles.verificationWidgetSuccess : styles.verificationWidgetWarning
                  ]}>
                    <Ionicons 
                      name={distance <= 30 ? "checkmark-circle" : "warning"} 
                      size={20} 
                      color={distance <= 30 ? Colors.paid : Colors.pending} 
                      style={{ marginRight: 8 }} 
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[
                        styles.verificationTitle, 
                        { color: distance <= 30 ? Colors.paid : Colors.pending }
                      ]}>
                        {distance <= 30 ? '✓ இருப்பிடம் சரிபார்க்கப்பட்டது (Location Verified)' : '⚠️ இருப்பிடம் பொருந்தவில்லை (Location Mismatch!)'}
                      </Text>
                      <Text style={styles.verificationDesc}>
                        வீட்டில் இருந்து தற்போதைய தூரம்: {distance.toFixed(1)} மீ {distance <= 30 ? '(அருகில் உள்ளார்)' : '(தூரப் பதிவு எச்சரிக்கை)'}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            ) : (
              <Text style={styles.noPropertyText}>இந்த தெருவில் சொத்து எதுவும் பதிவு செய்யப்படவில்லை. தயவுசெய்து முதலில் புதிய வீட்டைப் பதிவு செய்யவும்.</Text>
            )}

            {/* Switch property manually */}
            <TouchableOpacity 
              onPress={() => setShowPropertySelector(!showPropertySelector)} 
              style={styles.changePropertyBtn}
            >
              <Text style={styles.changePropertyBtnText}>
                {showPropertySelector ? 'தேடல் பட்டியலை மறை' : 'மாற்று வீட்டைத் தேர்ந்தெடு (Select House)'}
              </Text>
              <Ionicons name={showPropertySelector ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.primary} />
            </TouchableOpacity>

            {showPropertySelector && (
              <View style={styles.propertySelectorList}>
                <TextInput
                  style={styles.searchInput}
                  placeholder={`"${selectedStreet}" தெருவில் தேடவும் (உரிமையாளர் / கதவு எண்)...`}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled={true}>
                  {filteredProperties.map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => {
                        setMatchedProperty(p);
                        setShowPropertySelector(false);
                        setSearchQuery('');
                      }}
                      style={[
                        styles.selectorItem, 
                        matchedProperty?.id === p.id && styles.selectorItemActive
                      ]}
                    >
                      <Text style={[styles.selectorItemText, matchedProperty?.id === p.id && styles.selectorItemTextActive]}>
                        {p.ownerName} - கதவு எண்: {p.doorNumber} ({p.propertyNumber})
                      </Text>
                    </TouchableOpacity>
                  ))}
                  {filteredProperties.length === 0 && (
                    <Text style={styles.noResultsText}>வீடுகள் எதுவும் கண்டறியப்படவில்லை.</Text>
                  )}
                </ScrollView>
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
                    <Text style={[styles.checkboxText, isSegregated === true && styles.checkboxTextActive]}>ஆம் (Yes)</Text>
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
                    <Text style={[styles.checkboxText, isSegregated === false && styles.checkboxTextActive]}>இல்லை (No)</Text>
                    <Text style={styles.checkboxSubText}>(குப்பை பிரிக்கப்படவில்லை, எச்சரிக்கை SMS அனுப்பப்படும்)</Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Optional Photo Attachment */}
          <View style={styles.photoCard}>
            <Text style={styles.formTitle}>களப் புகைப்படம் (Optional Photo)</Text>
            {photo ? (
              <View style={styles.attachedPhotoContainer}>
                <Image source={{ uri: photo }} style={styles.attachedPhoto} />
                <TouchableOpacity onPress={() => setPhoto(null)} style={styles.removePhotoBtn}>
                  <Ionicons name="trash" size={16} color={Colors.white} />
                  <Text style={styles.removePhotoText}>நீக்கு (Remove)</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.photoButtonsRow}>
                <TouchableOpacity onPress={() => setShowCamera(true)} style={styles.photoAttachBtn}>
                  <Ionicons name="camera" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.photoAttachBtnText}>கேமரா (Camera)</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={pickImage} style={[styles.photoAttachBtn, { marginLeft: 10 }]}>
                  <Ionicons name="images" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.photoAttachBtnText}>கேலரி (Gallery)</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Log submission action */}
          <TouchableOpacity
            onPress={handleSaveCollection}
            disabled={loading || !matchedProperty}
            style={[styles.saveBtn, (!matchedProperty || loading) && { opacity: 0.6 }]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <>
                <Ionicons name="checkmark-done-circle" size={20} color={Colors.white} style={{ marginRight: 6 }} />
                <Text style={styles.saveBtnText}>திடக்கழிவுப் பதிவைச் சேமி (Log Waste Collection)</Text>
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
  dateSelectorBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dateArrowBtn: {
    padding: 6,
  },
  dateDisplayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateDisplayText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
  },
  streetSelectorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  streetSelectorLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.textSecondary,
    marginRight: 10,
  },
  streetScroll: {
    alignItems: 'center',
  },
  streetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  streetChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  streetChipText: {
    color: Colors.textSecondary,
    fontWeight: '700',
    fontSize: 11,
  },
  streetChipTextActive: {
    color: Colors.white,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  responsiveContainer: {
    maxWidth: 700,
    width: '100%',
    alignSelf: 'center',
    padding: 16,
  },
  locationSummaryPanel: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  locationTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.textSecondary,
  },
  locationText: {
    fontSize: 13,
    color: Colors.text,
    marginTop: 4,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  propertyCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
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
    color: Colors.primary,
    marginLeft: 6,
  },
  propertyDetails: {
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  detailLabel: {
    width: 140,
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  detailValue: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
    fontWeight: '700',
  },
  noPropertyText: {
    fontSize: 13,
    color: Colors.pending,
    textAlign: 'center',
    marginVertical: 14,
  },
  verificationWidget: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    marginTop: 12,
    alignItems: 'center',
  },
  verificationWidgetSuccess: {
    backgroundColor: Colors.paid + '10',
    borderColor: Colors.paid + '40',
  },
  verificationWidgetWarning: {
    backgroundColor: Colors.pending + '10',
    borderColor: Colors.pending + '40',
  },
  verificationTitle: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  verificationDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  changePropertyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
    borderRadius: 8,
    backgroundColor: Colors.primary + '05',
  },
  changePropertyBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.primary,
    marginRight: 6,
  },
  propertySelectorList: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 10,
  },
  searchInput: {
    height: 38,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    backgroundColor: '#F8FAFC',
    fontSize: 13,
    marginBottom: 8,
  },
  selectorItem: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  selectorItemActive: {
    backgroundColor: Colors.primary + '10',
  },
  selectorItemText: {
    fontSize: 12,
    color: Colors.text,
  },
  selectorItemTextActive: {
    fontWeight: 'bold',
    color: Colors.primary,
  },
  noResultsText: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginVertical: 10,
  },
  formCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 12,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  optionBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  optionBtnText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
  },
  checkboxRowActive: {
    borderColor: Colors.primary + '50',
    backgroundColor: Colors.primary + '05',
  },
  checkboxLabelContainer: {
    marginLeft: 10,
    flex: 1,
  },
  checkboxText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  checkboxTextActive: {
    color: Colors.primary,
  },
  checkboxSubText: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  photoCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  photoButtonsRow: {
    flexDirection: 'row',
  },
  photoAttachBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 38,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  photoAttachBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  attachedPhotoContainer: {
    position: 'relative',
    height: 150,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
  },
  attachedPhoto: {
    height: '100%',
    width: '100%',
    resizeMode: 'cover',
  },
  removePhotoBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  removePhotoText: {
    fontSize: 10,
    color: Colors.white,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 14,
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
  },
  watermarkText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 14,
  },
  cameraFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 10,
  },
  galleryBtn: {
    padding: 8,
  },
  captureBtn: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 4,
    borderColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureBtnInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.white,
  },
  simulatorFeed: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 20,
  },
  simTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 12,
    marginBottom: 20,
  },
  simImageBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  simImageBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 13,
  },
});
