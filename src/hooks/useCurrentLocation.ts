import { useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';

// Default coordinates centered at Peraiyur Town Panchayat, Madurai, Tamil Nadu
export const DEFAULT_LATITUDE = 9.735821;
export const DEFAULT_LONGITUDE = 77.789240;

export function useCurrentLocation() {
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number | null;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [permissionStatus, setPermissionStatus] = useState<Location.PermissionStatus | null>(null);
  const [isSimulated, setIsSimulated] = useState<boolean>(false);

  const fetchLocation = useCallback(async (forceReal = false) => {
    if (isSimulated && !forceReal) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionStatus(status);
      
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        // Fallback to default coordinates on denial (but flag as simulated)
        setLocation({
          latitude: DEFAULT_LATITUDE,
          longitude: DEFAULT_LONGITUDE,
          accuracy: 10,
        });
        setIsSimulated(true);
        setLoading(false);
        return;
      }

      const currentPosition = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLocation({
        latitude: currentPosition.coords.latitude,
        longitude: currentPosition.coords.longitude,
        accuracy: Math.round(currentPosition.coords.accuracy || 5),
      });
      setErrorMsg(null);
      setIsSimulated(false);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error getting GPS location');
      // Fallback
      setLocation({
        latitude: DEFAULT_LATITUDE,
        longitude: DEFAULT_LONGITUDE,
        accuracy: 15,
      });
      setIsSimulated(true);
    } finally {
      setLoading(false);
    }
  }, [isSimulated]);

  useEffect(() => {
    fetchLocation();
  }, []);

  const simulateLocation = useCallback((latitude: number, longitude: number, accuracy = 5) => {
    setLocation({ latitude, longitude, accuracy });
    setIsSimulated(true);
    setErrorMsg(null);
  }, []);

  const resetToReal = useCallback(() => {
    setIsSimulated(false);
    fetchLocation(true);
  }, [fetchLocation]);

  return {
    location,
    errorMsg,
    loading,
    permissionStatus,
    isSimulated,
    refreshLocation: fetchLocation,
    simulateLocation,
    resetToReal,
  };
}

export default useCurrentLocation;
