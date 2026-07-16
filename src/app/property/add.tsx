import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, SafeAreaView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function AddPropertyScreen() {
  const { isTamil, properties, addProperty, locationHook } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  // Extract unique streets registered in database to provide clean selection
  const defaultStreets = ['மெயின் ரோடு', 'சன்னாசி தெரு', 'நேதாஜி ரோடு', 'பஜார் வீதி'];
  const [existingStreets, setExistingStreets] = useState<string[]>(defaultStreets);

  // Form States
  const [doorNumber, setDoorNumber] = useState('');
  const [wardNumber, setWardNumber] = useState('03');
  
  // Street selection states
  const [selectedStreet, setSelectedStreet] = useState('');
  const [isCustomStreet, setIsCustomStreet] = useState(false);
  const [customStreet, setCustomStreet] = useState('');

  const [propertyType, setPropertyType] = useState<'Residential' | 'Commercial' | 'Industrial' | 'Agricultural'>('Residential');
  
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);

  // Load unique streets from properties database
  useEffect(() => {
    const streetsInDb = Array.from(new Set(properties.map(p => p.street))).filter(Boolean);
    const combined = Array.from(new Set([...defaultStreets, ...streetsInDb]));
    setExistingStreets(combined);
    
    // Default selection to first street
    if (combined.length > 0 && !selectedStreet) {
      setSelectedStreet(combined[0]);
    }
  }, [properties]);

  // Auto-fill GPS location if available on load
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
        isTamil ? 'ஜிபிஎஸ் பதிவு செய்யப்பட்டது' : 'GPS Captured',
        isTamil 
          ? `இருப்பிடக் குறியீடுகள் வெற்றிகரமாக எடுக்கப்பட்டன:\nஅட்சரேகை: ${locationHook.location.latitude.toFixed(6)}\nதீர்க்கரேகை: ${locationHook.location.longitude.toFixed(6)}`
          : `Coordinates captured successfully:\nLatitude: ${locationHook.location.latitude.toFixed(6)}\nLongitude: ${locationHook.location.longitude.toFixed(6)}`
      );
    } else {
      Alert.alert(
        isTamil ? 'ஜிபிஎஸ் பிழை' : 'GPS Error',
        isTamil 
          ? 'தற்போதைய இருப்பிடத்தைப் பெற முடியவில்லை. தயவுசெய்து ஜிபிஎஸ் சிக்னலை உறுதி செய்து மீண்டும் முயற்சிக்கவும்.'
          : 'Unable to retrieve location. Please check your GPS signal and try again.'
      );
    }
  };

  const handleSubmit = () => {
    const finalStreet = isCustomStreet ? customStreet.trim() : selectedStreet;

    if (!doorNumber || !finalStreet || !ownerName || !ownerPhone) {
      Alert.alert(
        isTamil ? 'சரிபார்ப்புப் பிழை' : 'Validation Error',
        isTamil ? 'தயவுசெய்து அனைத்து கட்டாய விபரங்களையும் நிரப்பவும்.' : 'Please fill in all mandatory fields.'
      );
      return;
    }
    if (ownerPhone.length !== 10) {
      Alert.alert(
        isTamil ? 'சரிபார்ப்புப் பிழை' : 'Validation Error',
        isTamil ? 'கைபேசி எண் 10 இலக்கங்களைக் கொண்டிருக்க வேண்டும்.' : 'Mobile number must be 10 digits.'
      );
      return;
    }

    // Default coordinates to device GPS or Peraiyur Town Panchayat center coordinates
    const finalLat = latitude || locationHook.location?.latitude || 9.735821;
    const finalLng = longitude || locationHook.location?.longitude || 77.789240;

    // Call context to add property to state/database
    addProperty({
      ownerName,
      ownerPhone,
      doorNumber,
      wardNumber,
      street: finalStreet,
      village: 'பேரையூர்',
      district: 'மதுரை',
      latitude: finalLat,
      longitude: finalLng,
      propertyType,
      imageUrl: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400',
      verificationStatus: 'Verified',
      lastVisitDate: new Date().toISOString().substring(0, 10)
    });

    Alert.alert(
      isTamil ? 'பதிவு வெற்றிகரமாக முடிந்தது' : 'House Registered Successfully',
      isTamil 
        ? 'புதிய வீடு வெற்றிகரமாக பேரூராட்சியில் பதிவு செய்யப்பட்டது.'
        : 'The new house has been registered successfully in the Town Panchayat database.',
      [
        {
          text: isTamil ? 'இன்னொரு வீடு சேர்' : 'Add Another House',
          onPress: () => {
            // Reset form fields to allow quick registration of next house
            setDoorNumber('');
            setOwnerName('');
            setOwnerPhone('');
            setCustomStreet('');
            setIsCustomStreet(false);
          }
        },
        {
          text: isTamil ? 'முகப்புக்குச் செல்' : 'Go to Dashboard',
          onPress: () => router.replace('/(tabs)/dashboard')
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="புதிய வீடு பதிவு"
        subtitle="பேரூராட்சி சொத்து கணக்கு மற்றும் வரிப்பதிவு"
        isTamil={isTamil}
        showBack
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={[styles.responsiveContainer, { padding: responsive.padding }]}>
          <View style={styles.formCard}>
            <Text style={styles.sectionHeading}>வீட்டு முகவரி விபரங்கள் (Address Details)</Text>
            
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
            <View style={styles.streetContainer}>
              {existingStreets.map(str => (
                <TouchableOpacity
                  key={str}
                  onPress={() => {
                    setSelectedStreet(str);
                    setIsCustomStreet(false);
                  }}
                  style={[
                    styles.streetChip, 
                    (!isCustomStreet && selectedStreet === str) && styles.streetChipActive
                  ]}
                >
                  <Text style={[
                    styles.streetChipText, 
                    (!isCustomStreet && selectedStreet === str) && styles.streetChipTextActive
                  ]}>
                    {str}
                  </Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                onPress={() => setIsCustomStreet(true)}
                style={[styles.streetChip, isCustomStreet && styles.streetChipActive]}
              >
                <Text style={[styles.streetChipText, isCustomStreet && styles.streetChipTextActive]}>
                  ➕ புதிய தெரு (Add New Street)
                </Text>
              </TouchableOpacity>
            </View>

            {isCustomStreet && (
              <TextInput
                style={styles.input}
                placeholder="புதிய தெரு பெயரை உள்ளிடவும் (e.g. காந்தி தெரு)"
                value={customStreet}
                onChangeText={setCustomStreet}
              />
            )}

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

            <Text style={styles.sectionHeading}>உரிமையாளர் விபரங்கள் (Owner Details)</Text>
            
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

            <Text style={styles.sectionHeading}>ஜிபிஎஸ் இருப்பிட பதிவு (GPS Location)</Text>
            <View style={styles.gpsShield}>
              <Ionicons name="location" size={32} color={latitude ? Colors.paid : Colors.primary} />
              {latitude ? (
                <View style={{ alignItems: 'center', marginTop: 10 }}>
                  <Text style={styles.gpsCoordinates}>அட்சரேகை (Lat): {latitude.toFixed(6)}</Text>
                  <Text style={styles.gpsCoordinates}>தீர்க்கரேகை (Lng): {longitude?.toFixed(6)}</Text>
                  <Text style={styles.gpsAccuracy}>துல்லியம்: ±{gpsAccuracy} மீ</Text>
                </View>
              ) : (
                <Text style={styles.gpsPrompt}>ஜிபிஎஸ் இருப்பிடம் தானாகவே கண்டறியப்படுகிறது...</Text>
              )}
            </View>

            <TouchableOpacity onPress={handleDetectGPS} style={styles.gpsTagBtn}>
              <Ionicons name="locate" size={20} color={Colors.white} style={{ marginRight: 6 }} />
              <Text style={styles.gpsTagBtnText}>தற்போதைய ஜிபிஎஸ் அளவை எடு (Refresh GPS)</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleSubmit} style={styles.submitBtn}>
              <Ionicons name="cloud-upload" size={20} color={Colors.white} style={{ marginRight: 6 }} />
              <Text style={styles.submitBtnText}>வீட்டைப் பதிவு செய்க (Register House)</Text>
            </TouchableOpacity>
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
  scrollContainer: {
    flexGrow: 1,
    paddingVertical: 16,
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
    marginHorizontal: 16,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 16,
    marginTop: 20,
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
  streetContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  streetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
    marginBottom: 8,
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
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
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
  gpsShield: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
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
    width: '100%',
    marginBottom: 20,
  },
  gpsTagBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: Colors.paid,
    flexDirection: 'row',
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginTop: 10,
  },
  submitBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
});
