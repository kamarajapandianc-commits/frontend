import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import Colors from '../constants/Colors';

export default function SplashScreen() {
  const { currentOfficer, isTamil } = useApp();
  const router = useRouter();

  useEffect(() => {
    // 2-second splash redirect
    const timer = setTimeout(() => {
      if (currentOfficer) {
        router.replace('/(tabs)/dashboard');
      } else {
        router.replace('/login');
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [currentOfficer]);

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <View style={styles.logoBackground}>
          <MaterialCommunityIcons name="home-city" size={60} color={Colors.primary} />
        </View>
        <Text style={styles.titleTamil}>தமிழ்நாடு பேரூராட்சி</Text>
        <Text style={styles.titleEnglish}>TOWN PANCHAYAT</Text>
        <Text style={styles.subtitle}>Geo-Tagged Property & Tax Management</Text>
      </View>
      
      <View style={styles.footer}>
        <ActivityIndicator size="large" color={Colors.white} style={styles.loader} />
        <Text style={styles.version}>Version 1.0.0 (Beta)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 100,
  },
  logoBackground: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 8,
  },
  titleTamil: {
    color: Colors.white,
    fontSize: 26,
    fontWeight: 'bold',
    fontFamily: 'sans-serif',
    marginBottom: 4,
    textAlign: 'center',
  },
  titleEnglish: {
    color: Colors.primaryLight,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  footer: {
    alignItems: 'center',
  },
  loader: {
    marginBottom: 20,
  },
  version: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
  },
});
