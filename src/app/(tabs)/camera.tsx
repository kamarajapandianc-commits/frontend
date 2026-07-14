import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, Alert, SafeAreaView, ActivityIndicator, Platform } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
import { calculateDistance } from '../../data/sampleData';
import Colors from '../../constants/Colors';

const MOCK_HOUSE_IMAGES = [
  { label: 'Residential Front', uri: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400' },
  { label: 'Commercial Building', uri: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=400' },
  { label: 'Residential Cottage', uri: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=400' }
];

export default function CameraScreen() {
  const { isTamil, currentOfficer, properties, locationHook } = useApp();
  const router = useRouter();
  const params = useLocalSearchParams();

  // Route context: was the camera opened to attach a photo to an Action (like Registering or Visiting)?
  const actionType = params.action as 'register' | 'visit' | undefined;
  const targetId = params.targetId as string | undefined;

  const [permission, requestPermission] = useCameraPermissions();
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [flash, setFlash] = useState<boolean>(false);
  
  const cameraRef = useRef<any>(null);

  const lat = locationHook.location?.latitude || 9.735821;
  const lng = locationHook.location?.longitude || 77.789240;
  const acc = locationHook.location?.accuracy || 5;
  const timestamp = new Date().toLocaleString();

  // Auto-request permissions on mount
  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        setLoading(true);
        const options = { quality: 0.8, base64: false };
        const data = await cameraRef.current.takePictureAsync(options);
        setPhoto(data.uri);
      } catch (error) {
        console.error('Failed to take picture:', error);
        Alert.alert('Error', 'Failed to take photo. Simulating fallback...');
        // Mock a picture capture on simulator failure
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

  const handleConfirmPhoto = () => {
    if (!photo) return;

    if (actionType === 'register') {
      // Navigate back to Add Property with photo URI
      router.replace({
        pathname: '/property/add',
        params: { capturedPhoto: photo }
      });
    } else if (actionType === 'visit' && targetId) {
      // Navigate back to Visit entry with photo URI
      router.replace({
        pathname: '/visits',
        params: { capturedPhoto: photo, propertyId: targetId }
      });
    } else {
      // General capture matching logic: Find the nearest house in the database based on GPS
      setLoading(true);
      
      setTimeout(() => {
        setLoading(false);
        
        // Match nearest property within 50m
        let nearestProp: any = null;
        let minDistance = 999999;
        
        properties.forEach(p => {
          const dist = calculateDistance(lat, lng, p.latitude, p.longitude);
          if (dist < minDistance) {
            minDistance = dist;
            nearestProp = p;
          }
        });

        if (nearestProp && minDistance <= 50) {
          Alert.alert(
            translate('Property Matched', isTamil),
            `${translate('Matched Owner', isTamil)}: ${nearestProp.ownerName}\n${translate('Door Number', isTamil)}: ${nearestProp.doorNumber}\n${translate('Distance', isTamil)}: ${minDistance}m`,
            [
              {
                text: translate('View Details', isTamil),
                onPress: () => {
                  setPhoto(null);
                  router.push({
                    pathname: '/property/details',
                    params: { id: nearestProp.id }
                  });
                }
              },
              {
                text: 'Retake',
                style: 'cancel',
                onPress: () => setPhoto(null)
              }
            ]
          );
        } else {
          Alert.alert(
            translate('No Match Found', isTamil),
            translate('No property within 50 meters matched your current coordinates. Would you like to register a new property at this location?', isTamil),
            [
              {
                text: translate('Register Property', isTamil),
                onPress: () => {
                  const captured = photo;
                  setPhoto(null);
                  router.push({
                    pathname: '/property/add',
                    params: { capturedPhoto: captured }
                  });
                }
              },
              {
                text: 'Dismiss',
                style: 'cancel',
                onPress: () => setPhoto(null)
              }
            ]
          );
        }
      }, 1000);
    }
  };

  const renderWatermark = () => (
    <View style={styles.watermarkContainer}>
      <Text style={styles.watermarkText}>📷 {translate('Panchayat Verification Feed', isTamil)}</Text>
      <Text style={styles.watermarkText}>👷 {translate('Active Officer', isTamil)}: {currentOfficer?.name || 'Officer Swamy'}</Text>
      <Text style={styles.watermarkText}>📍 LAT: {lat.toFixed(6)} | LNG: {lng.toFixed(6)} (±{acc}m)</Text>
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
        title="Camera"
        subtitle={translate('Capture Property Photo', isTamil)}
        isTamil={isTamil}
        showBack={!!actionType}
        onBack={() => router.back()}
      />

      <View style={styles.content}>
        {photo ? (
          // Captured Preview Screen
          <View style={styles.previewContainer}>
            <Image source={{ uri: photo }} style={styles.previewImage} />
            {renderWatermark()}
            
            <View style={styles.previewActions}>
              <TouchableOpacity
                onPress={() => setPhoto(null)}
                style={[styles.actionButton, { backgroundColor: Colors.pending }]}
              >
                <Ionicons name="close-circle" size={24} color={Colors.white} />
                <Text style={styles.actionButtonText}>Retake</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={handleConfirmPhoto}
                disabled={loading}
                style={[styles.actionButton, { backgroundColor: Colors.paid }]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={24} color={Colors.white} />
                    <Text style={styles.actionButtonText}>Confirm</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          // Active Camera Feed Screen
          <View style={styles.cameraContainer}>
            {useSimulatorFeed ? (
              // Simulator Fallback layout
              <View style={styles.simulatorFeed}>
                <MaterialCommunityIcons name="video-off" size={48} color={Colors.textSecondary} />
                <Text style={styles.simTitle}>Simulator Feed (No Camera Hardware)</Text>
                <Text style={styles.simSub}>Select a mock property image to simulate a camera capture:</Text>
                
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
                  <Text style={styles.galleryButtonText}>Open Photo Gallery</Text>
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
    backgroundColor: '#000',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  previewImage: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    resizeMode: 'cover',
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  actionButton: {
    flexDirection: 'row',
    height: 48,
    width: '42%',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  actionButtonText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 15,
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
    fontSize: 14,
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
});
