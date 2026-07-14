import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, SafeAreaView, Alert, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function AddPropertyScreen() {
  const { isTamil, addProperty, locationHook } = useApp();
  const router = useRouter();
  const responsive = useResponsive();
  const params = useLocalSearchParams();

  // Retrieve photo if returned from camera
  const capturedPhoto = params.capturedPhoto as string | undefined;

  const [step, setStep] = useState<number>(1);

  // Form States
  const [doorNumber, setDoorNumber] = useState('');
  const [wardNumber, setWardNumber] = useState('03');
  const [street, setStreet] = useState('');
  const [propertyType, setPropertyType] = useState<'Residential' | 'Commercial' | 'Industrial' | 'Agricultural'>('Residential');
  
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  // Sync photoUri if passed back from camera screen
  useEffect(() => {
    if (capturedPhoto) {
      setPhotoUri(capturedPhoto);
      // Automatically advance to Step 4 since photo is captured
      setStep(4);
    }
  }, [capturedPhoto]);

  // Auto-fill GPS location if available on load to make tagging easy
  useEffect(() => {
    if (locationHook.location && latitude === null) {
      setLatitude(locationHook.location.latitude);
      setLongitude(locationHook.location.longitude);
      setGpsAccuracy(locationHook.location.accuracy);
    }
  }, [locationHook.location]);

  const handleDetectGPS = () => {
    if (locationHook.location) {
      setLatitude(locationHook.location.latitude);
      setLongitude(locationHook.location.longitude);
      setGpsAccuracy(locationHook.location.accuracy);
      Alert.alert(
        'ஜிபிஎஸ் பதிவு செய்யப்பட்டது',
        `இருப்பிடக் குறியீடுகள் வெற்றிகரமாக எடுக்கப்பட்டன:\nஅட்சரேகை: ${locationHook.location.latitude.toFixed(6)}\nதீர்க்கரேகை: ${locationHook.location.longitude.toFixed(6)}`
      );
    } else {
      Alert.alert('ஜிபிஎஸ் பிழை', 'தற்போதைய இருப்பிடத்தைப் பெற முடியவில்லை. தயவுசெய்து ஜிபிஎஸ் சிக்னலை உறுதி செய்து மீண்டும் முயற்சிக்கவும்.');
    }
  };

  const handleLaunchCamera = () => {
    router.push({
      pathname: '/(tabs)/camera',
      params: { action: 'register' }
    });
  };

  const handleSubmit = () => {
    if (!doorNumber || !street || !ownerName || !ownerPhone) {
      Alert.alert('சரிபார்ப்புப் பிழை', 'தயவுசெய்து அனைத்து கட்டாய விபரங்களையும் நிரப்பவும்.');
      return;
    }
    if (ownerPhone.length !== 10) {
      Alert.alert('சரிபார்ப்புப் பிழை', 'கைபேசி எண் 10 இலக்கங்களைக் கொண்டிருக்க வேண்டும்.');
      return;
    }
    if (latitude === null || longitude === null) {
      Alert.alert('சரிபார்ப்புப் பிழை', 'தயவுசெய்து படி 3-ல் ஜிபிஎஸ் இருப்பிடத்தை பதிவு செய்யவும்.');
      return;
    }

    // Call context to add property to state and AsyncStorage
    addProperty({
      ownerName,
      ownerPhone,
      doorNumber,
      wardNumber,
      street,
      village: 'பேரையூர்',
      district: 'மதுரை',
      latitude,
      longitude,
      propertyType,
      imageUrl: photoUri || 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400',
      verificationStatus: 'Verified',
      lastVisitDate: new Date().toISOString().substring(0, 10)
    });

    Alert.alert(
      'பதிவு வெற்றிகரமாக முடிந்தது',
      'புதிய வீடு வெற்றிகரமாக பேரூராட்சியில் பதிவு செய்யப்பட்டது.',
      [
        {
          text: 'சரி',
          onPress: () => router.replace('/(tabs)/dashboard')
        }
      ]
    );
  };

  const handleQuickSubmit = () => {
    if (!doorNumber || !street || !ownerName || !ownerPhone) {
      Alert.alert('சரிபார்ப்புப் பிழை', 'தயவுசெய்து அனைத்து கட்டாய விபரங்களையும் நிரப்பவும்.');
      return;
    }
    if (ownerPhone.length !== 10) {
      Alert.alert('சரிபார்ப்புப் பிழை', 'கைபேசி எண் 10 இலக்கங்களைக் கொண்டிருக்க வேண்டும்.');
      return;
    }

    // Default coordinates to device GPS or Peraiyur Town Panchayat center coordinates
    const defaultLat = locationHook.location?.latitude || 9.735821;
    const defaultLng = locationHook.location?.longitude || 77.789240;

    addProperty({
      ownerName,
      ownerPhone,
      doorNumber,
      wardNumber,
      street,
      village: 'பேரையூர்',
      district: 'மதுரை',
      latitude: defaultLat,
      longitude: defaultLng,
      propertyType,
      imageUrl: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400',
      verificationStatus: 'Verified',
      lastVisitDate: new Date().toISOString().substring(0, 10)
    });

    Alert.alert(
      'பதிவு வெற்றிகரமாக முடிந்தது',
      'புதிய வீடு (இருப்பிடம் மற்றும் புகைப்படமின்றி) வெற்றிகரமாகப் பதிவு செய்யப்பட்டது.',
      [
        {
          text: 'சரி',
          onPress: () => router.replace('/(tabs)/dashboard')
        }
      ]
    );
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicatorRow}>
      {[1, 2, 3, 4].map(s => (
        <View key={s} style={styles.stepWrapper}>
          <View style={[
            styles.stepDot,
            step === s && styles.stepDotActive,
            step > s && styles.stepDotCompleted
          ]}>
            {step > s ? (
              <Ionicons name="checkmark" size={14} color={Colors.white} />
            ) : (
              <Text style={[styles.stepDotText, step === s && styles.stepDotTextActive]}>{s}</Text>
            )}
          </View>
          <Text style={[styles.stepLabel, step === s && styles.stepLabelActive]}>
            {s === 1 ? 'வீடு' : s === 2 ? 'உரிமையாளர்' : s === 3 ? 'இருப்பிடம்' : 'புகைப்படம்'}
          </Text>
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="புதிய வீடு பதிவு"
        subtitle="பேரூராட்சி சொத்து கணக்கு மற்றும் வரிப்பதிவு"
        isTamil={isTamil}
        showBack
        onBack={() => {
          if (step > 1) setStep(step - 1);
          else router.back();
        }}
      />

      {renderStepIndicator()}

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={[styles.responsiveContainer, { padding: responsive.padding }]}>
          <View style={styles.formCard}>
            {step === 1 && (
              <View>
                <Text style={styles.sectionHeading}>படி 1: வீட்டு முகவரி விபரங்கள்</Text>
                
                <Text style={styles.label}>கதவு எண் (Door Number) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="எ.கா. 12/45"
                  value={doorNumber}
                  onChangeText={setDoorNumber}
                />

                <Text style={styles.label}>வார்டு எண் (Ward Number) *</Text>
                <View style={styles.wardRow}>
                  {['03', '04', '05'].map(w => (
                    <TouchableOpacity
                      key={w}
                      onPress={() => setWardNumber(w)}
                      style={[styles.wardChip, wardNumber === w && styles.wardChipActive]}
                    >
                      <Text style={[styles.wardChipText, wardNumber === w && styles.wardChipTextActive]}>
                        வார்டு {w}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.label}>தெரு பெயர் (Street Name) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="எ.கா. மெயின் ரோடு"
                  value={street}
                  onChangeText={setStreet}
                />

                <Text style={styles.label}>கட்டிட வகை (Property Type) *</Text>
                <View style={styles.typeRow}>
                  {[
                    { code: 'Residential', name: 'குடியிருப்பு' },
                    { code: 'Commercial', name: 'வணிக வளாகம்' },
                    { code: 'Industrial', name: 'தொழிற்சாலை' },
                    { code: 'Agricultural', name: 'விவசாயம்' }
                  ].map(t => (
                    <TouchableOpacity
                      key={t.code}
                      onPress={() => setPropertyType(t.code as any)}
                      style={[styles.typeChip, propertyType === t.code && styles.typeChipActive]}
                    >
                      <Text style={[styles.typeChipText, propertyType === t.code && styles.typeChipTextActive]}>
                        {t.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity onPress={() => setStep(2)} style={styles.nextBtn}>
                  <Text style={styles.nextBtnText}>அடுத்து (உரிமையாளர் விபரங்கள்)</Text>
                  <Ionicons name="arrow-forward" size={18} color={Colors.white} />
                </TouchableOpacity>
              </View>
            )}

            {step === 2 && (
              <View>
                <Text style={styles.sectionHeading}>படி 2: உரிமையாளர் விபரங்கள்</Text>
                
                <Text style={styles.label}>உரிமையாளர் பெயர் (Owner Name) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="எ.கா. காமராஜ் பாண்டியன்"
                  value={ownerName}
                  onChangeText={setOwnerName}
                />

                <Text style={styles.label}>கைபேசி எண் (Mobile Number) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="எ.கா. 9876543210"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={ownerPhone}
                  onChangeText={setOwnerPhone}
                />

                <View style={styles.btnRow}>
                  <TouchableOpacity onPress={() => setStep(1)} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>பின்னால்</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setStep(3)} style={[styles.nextBtn, { flex: 1, marginLeft: 12 }]}>
                    <Text style={styles.nextBtnText}>அடுத்து (இருப்பிடம்)</Text>
                    <Ionicons name="arrow-forward" size={18} color={Colors.white} />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity 
                  onPress={handleQuickSubmit} 
                  style={styles.quickSubmitBtn}
                >
                  <Ionicons name="save-outline" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.quickSubmitBtnText}>இருப்பிடம் மற்றும் புகைப்படம் இன்றிப் பதிவு செய்க</Text>
                </TouchableOpacity>
              </View>
            )}

            {step === 3 && (
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.sectionHeading}>படி 3: ஜிபிஎஸ் இருப்பிட பதிவு (GPS Geo-Tagging)</Text>
                
                <View style={styles.gpsShield}>
                  <Ionicons name="location" size={48} color={latitude ? Colors.paid : Colors.primary} />
                  {latitude ? (
                    <View style={{ alignItems: 'center', marginTop: 10 }}>
                      <Text style={styles.gpsCoordinates}>அட்சரேகை: {latitude.toFixed(6)}</Text>
                      <Text style={styles.gpsCoordinates}>தீர்க்கரேகை: {longitude?.toFixed(6)}</Text>
                      <Text style={styles.gpsAccuracy}>துல்லியம்: ±{gpsAccuracy} மீ</Text>
                    </View>
                  ) : (
                    <Text style={styles.gpsPrompt}>ஜிபிஎஸ் இருப்பிடம் இன்னும் பதிவு செய்யப்படவில்லை.</Text>
                  )}
                </View>

                <TouchableOpacity onPress={handleDetectGPS} style={styles.gpsTagBtn}>
                  <Ionicons name="locate" size={20} color={Colors.white} style={{ marginRight: 6 }} />
                  <Text style={styles.gpsTagBtnText}>தற்போதைய ஜிபிஎஸ் அளவை எடு</Text>
                </TouchableOpacity>

                <View style={[styles.btnRow, { width: '100%', marginTop: 20 }]}>
                  <TouchableOpacity onPress={() => setStep(2)} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>பின்னால்</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      if (latitude === null) {
                        Alert.alert('இருப்பிடம் தேவை', 'தயவுசெய்து படி 3-ல் ஜிபிஎஸ் இருப்பிட அளவை எடுத்த பின் தொடரவும்.');
                        return;
                      }
                      setStep(4);
                    }}
                    style={[styles.nextBtn, { flex: 1, marginLeft: 12 }]}
                  >
                    <Text style={styles.nextBtnText}>அடுத்து (புகைப்படம்)</Text>
                    <Ionicons name="arrow-forward" size={18} color={Colors.white} />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {step === 4 && (
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.sectionHeading}>படி 4: வீட்டுச் சரிபார்ப்பு புகைப்படம்</Text>

                {photoUri ? (
                  <View style={styles.capturedPhotoContainer}>
                    <Image source={{ uri: photoUri }} style={styles.capturedPhoto} />
                    <TouchableOpacity onPress={handleLaunchCamera} style={styles.retakePhotoBtn}>
                      <Ionicons name="camera" size={16} color={Colors.white} />
                      <Text style={styles.retakePhotoBtnText}>மறுபடி புகைப்படம் எடு</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity onPress={handleLaunchCamera} style={styles.launchCameraCard}>
                    <Ionicons name="camera-outline" size={48} color={Colors.textSecondary} />
                    <Text style={styles.launchCameraLabel}>கேமராவை இயக்கவும்</Text>
                    <Text style={styles.launchCameraSub}>புகைப்படத்தில் ஜிபிஎஸ் இருப்பிடம் தானாகவே பதிக்கப்படும்</Text>
                  </TouchableOpacity>
                )}

                <View style={[styles.btnRow, { width: '100%', marginTop: 20 }]}>
                  <TouchableOpacity onPress={() => setStep(3)} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>பின்னால்</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleSubmit} style={[styles.submitBtn, { flex: 1, marginLeft: 12 }]}>
                    <Ionicons name="cloud-upload" size={20} color={Colors.white} style={{ marginRight: 6 }} />
                    <Text style={styles.submitBtnText}>வீட்டைப் பதிவு செய்க</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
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
  stepIndicatorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  stepWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  stepDotActive: {
    backgroundColor: Colors.primary,
  },
  stepDotCompleted: {
    backgroundColor: Colors.paid,
  },
  stepDotText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.textSecondary,
  },
  stepDotTextActive: {
    color: Colors.white,
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  stepLabelActive: {
    color: Colors.primary,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  responsiveContainer: {
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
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
    shadowRadius: 3,
    elevation: 2,
  },
  sectionHeading: {
    fontSize: 15,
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
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    color: Colors.text,
    fontSize: 14,
    marginBottom: 10,
  },
  wardRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  wardChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    marginRight: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  wardChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  wardChipText: {
    color: Colors.textSecondary,
    fontWeight: '700',
    fontSize: 12,
  },
  wardChipTextActive: {
    color: Colors.white,
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  typeChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  typeChipText: {
    color: Colors.textSecondary,
    fontWeight: '700',
    fontSize: 11,
  },
  typeChipTextActive: {
    color: Colors.white,
  },
  nextBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  nextBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 14,
    marginRight: 6,
  },
  btnRow: {
    flexDirection: 'row',
    marginTop: 10,
  },
  backBtn: {
    width: 90,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  backBtnText: {
    color: Colors.textSecondary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  gpsShield: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  gpsCoordinates: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
    lineHeight: 20,
  },
  gpsAccuracy: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  gpsPrompt: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 10,
    textAlign: 'center',
  },
  gpsTagBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    width: '100%',
  },
  gpsTagBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  launchCameraCard: {
    width: '100%',
    height: 180,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  launchCameraLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 10,
  },
  launchCameraSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  capturedPhotoContainer: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  capturedPhoto: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  retakePhotoBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retakePhotoBtnText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 4,
  },
  submitBtn: {
    backgroundColor: Colors.paid,
    flexDirection: 'row',
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  quickSubmitBtn: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 10,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 16,
    backgroundColor: Colors.white,
  },
  quickSubmitBtnText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 13,
  },
});
