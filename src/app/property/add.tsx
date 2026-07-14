import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, SafeAreaView, Alert, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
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

  // Form State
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

  const handleDetectGPS = () => {
    if (locationHook.location) {
      setLatitude(locationHook.location.latitude);
      setLongitude(locationHook.location.longitude);
      setGpsAccuracy(locationHook.location.accuracy);
      Alert.alert(
        translate('GPS Tagged', isTamil),
        `Coordinates captured successfully:\nLat: ${locationHook.location.latitude.toFixed(6)}\nLng: ${locationHook.location.longitude.toFixed(6)}`
      );
    } else {
      Alert.alert('GPS Error', 'Waiting for location signal. Please tap refresh GPS and try again.');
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
      Alert.alert('Validation Error', 'Please fill in all mandatory fields.');
      return;
    }
    if (latitude === null || longitude === null) {
      Alert.alert('Validation Error', 'Please tag the GPS coordinates in Step 3.');
      return;
    }

    // Call state mod
    addProperty({
      ownerName,
      ownerPhone,
      doorNumber,
      wardNumber,
      street,
      village: 'Peraiyur',
      district: 'Madurai',
      latitude,
      longitude,
      propertyType,
      imageUrl: photoUri || 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400',
      verificationStatus: 'Verified',
      lastVisitDate: new Date().toISOString().substring(0, 10)
    });

    Alert.alert(
      translate('Registration Success', isTamil),
      translate('Property has been registered successfully. Water Tax and Property Tax accounts created.', isTamil),
      [
        {
          text: 'OK',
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
            {s === 1 ? 'House' : s === 2 ? 'Owner' : s === 3 ? 'GPS' : 'Photo'}
          </Text>
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Add New House"
        subtitle={translate('Register Property', isTamil)}
        isTamil={isTamil}
        showBack
        onBack={() => {
          if (step > 1) setStep(step - 1);
          else router.back();
        }}
      />

      {renderStepIndicator()}

      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        <View style={styles.formCard}>
          {step === 1 && (
            <View>
              <Text style={styles.sectionHeading}>{translate('House Information', isTamil)}</Text>
              
              <Text style={styles.label}>{translate('Door Number', isTamil)} *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 12/45"
                value={doorNumber}
                onChangeText={setDoorNumber}
              />

              <Text style={styles.label}>{translate('Ward Number', isTamil)} *</Text>
              <View style={styles.wardRow}>
                {['03', '04', '05'].map(w => (
                  <TouchableOpacity
                    key={w}
                    onPress={() => setWardNumber(w)}
                    style={[styles.wardChip, wardNumber === w && styles.wardChipActive]}
                  >
                    <Text style={[styles.wardChipText, wardNumber === w && styles.wardChipTextActive]}>
                      Ward {w}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>{translate('Street', isTamil)} *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Main Road"
                value={street}
                onChangeText={setStreet}
              />

              <Text style={styles.label}>{translate('Property Type', isTamil)} *</Text>
              <View style={styles.typeRow}>
                {(['Residential', 'Commercial', 'Industrial', 'Agricultural'] as const).map(t => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setPropertyType(t)}
                    style={[styles.typeChip, propertyType === t && styles.typeChipActive]}
                  >
                    <Text style={[styles.typeChipText, propertyType === t && styles.typeChipTextActive]}>
                      {translate(t, isTamil)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity onPress={() => setStep(2)} style={styles.nextBtn}>
                <Text style={styles.nextBtnText}>Continue to Owner Info</Text>
                <Ionicons name="arrow-forward" size={18} color={Colors.white} />
              </TouchableOpacity>
            </View>
          )}

          {step === 2 && (
            <View>
              <Text style={styles.sectionHeading}>{translate('Owner Information', isTamil)}</Text>
              
              <Text style={styles.label}>{translate('Owner Name', isTamil)} *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Kamaraj"
                value={ownerName}
                onChangeText={setOwnerName}
              />

              <Text style={styles.label}>{translate('Phone', isTamil)} *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 9845621470"
                keyboardType="phone-pad"
                maxLength={10}
                value={ownerPhone}
                onChangeText={setOwnerPhone}
              />

              <View style={styles.btnRow}>
                <TouchableOpacity onPress={() => setStep(1)} style={styles.backBtn}>
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setStep(3)} style={[styles.nextBtn, { flex: 1, marginLeft: 12 }]}>
                  <Text style={styles.nextBtnText}>Continue to GPS</Text>
                  <Ionicons name="arrow-forward" size={18} color={Colors.white} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.sectionHeading}>{translate('GPS Geo-Tagging', isTamil)}</Text>
              
              <View style={styles.gpsShield}>
                <Ionicons name="location" size={48} color={latitude ? Colors.paid : Colors.primary} />
                {latitude ? (
                  <View style={{ alignItems: 'center', marginTop: 10 }}>
                    <Text style={styles.gpsCoordinates}>LAT: {latitude.toFixed(6)}</Text>
                    <Text style={styles.gpsCoordinates}>LNG: {longitude?.toFixed(6)}</Text>
                    <Text style={styles.gpsAccuracy}>Accuracy: ±{gpsAccuracy}m</Text>
                  </View>
                ) : (
                  <Text style={styles.gpsPrompt}>GPS coordinates not tagged yet.</Text>
                )}
              </View>

              <TouchableOpacity onPress={handleDetectGPS} style={styles.gpsTagBtn}>
                <Ionicons name="locate" size={20} color={Colors.white} style={{ marginRight: 6 }} />
                <Text style={styles.gpsTagBtnText}>Tag Current GPS Location</Text>
              </TouchableOpacity>

              <View style={[styles.btnRow, { width: '100%', marginTop: 20 }]}>
                <TouchableOpacity onPress={() => setStep(2)} style={styles.backBtn}>
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    if (latitude === null) {
                      Alert.alert('GPS Tag Required', 'Please tag the GPS coordinates before proceeding.');
                      return;
                    }
                    setStep(4);
                  }}
                  style={[styles.nextBtn, { flex: 1, marginLeft: 12 }]}
                >
                  <Text style={styles.nextBtnText}>Continue to Photo</Text>
                  <Ionicons name="arrow-forward" size={18} color={Colors.white} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {step === 4 && (
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.sectionHeading}>{translate('Property Verification Photo', isTamil)}</Text>

              {photoUri ? (
                <View style={styles.capturedPhotoContainer}>
                  <Image source={{ uri: photoUri }} style={styles.capturedPhoto} />
                  <TouchableOpacity onPress={handleLaunchCamera} style={styles.retakePhotoBtn}>
                    <Ionicons name="camera" size={16} color={Colors.white} />
                    <Text style={styles.retakePhotoBtnText}>Retake Photo</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity onPress={handleLaunchCamera} style={styles.launchCameraCard}>
                  <Ionicons name="camera-outline" size={48} color={Colors.textSecondary} />
                  <Text style={styles.launchCameraLabel}>Launch Capture Camera</Text>
                  <Text style={styles.launchCameraSub}>Stamps GPS & timestamp on captured photo</Text>
                </TouchableOpacity>
              )}

              <View style={[styles.btnRow, { width: '100%', marginTop: 20 }]}>
                <TouchableOpacity onPress={() => setStep(3)} style={styles.backBtn}>
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleSubmit} style={[styles.submitBtn, { flex: 1, marginLeft: 12 }]}>
                  <Ionicons name="cloud-upload" size={20} color={Colors.white} style={{ marginRight: 6 }} />
                  <Text style={styles.submitBtnText}>{translate('Register House', isTamil)}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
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
  container: {
    flexGrow: 1,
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
    fontSize: 15,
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
    fontSize: 15,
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
    fontSize: 14,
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
    fontSize: 15,
  },
});
