import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { translate } from '../components/AppComponents';
import Colors from '../constants/Colors';
import useResponsive from '../hooks/useResponsive';

const PANCHAYATS = [
  'Peraiyur Town Panchayat',
  'Vadipatti Town Panchayat',
  'T.Kallupatti Town Panchayat',
  'Alanganallur Town Panchayat'
];

export default function LoginScreen() {
  const { loginOfficer, isTamil, toggleLanguage } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const [email, setEmail] = useState('officer@panchayat.in');
  const [password, setPassword] = useState('password');
  const [selectedPanchayat, setSelectedPanchayat] = useState(PANCHAYATS[0]);
  const [showPanchayatList, setShowPanchayatList] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(
        translate('Login Error', isTamil),
        translate('Please enter both Email and Password.', isTamil)
      );
      return;
    }

    setLoading(true);
    const success = await loginOfficer(email, password);
    setLoading(false);

    if (success) {
      router.replace('/(tabs)/dashboard');
    } else {
      Alert.alert(
        translate('Login Failed', isTamil),
        translate('Invalid credentials. Use officer@panchayat.in / password', isTamil)
      );
    }
  };

  const handleBiometricLogin = () => {
    Alert.alert(
      translate('Biometric Authentication', isTamil),
      translate('Simulating fingerprint scan...', isTamil),
      [
        {
          text: 'Success',
          onPress: async () => {
            await loginOfficer('officer@panchayat.in', 'password');
            router.replace('/(tabs)/dashboard');
          }
        },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Language Toggle Float */}
        <TouchableOpacity onPress={toggleLanguage} style={styles.langToggleFloat}>
          <Text style={styles.langToggleFloatText}>{isTamil ? 'English' : 'தமிழ்'}</Text>
        </TouchableOpacity>

        <View style={[styles.card, { padding: responsive.padding, maxWidth: responsive.isTablet ? 500 : '100%', alignSelf: 'center', width: '100%' }]}>
          {/* Header section inside card */}
          <View style={styles.cardHeader}>
            <View style={styles.logoCircle}>
              <MaterialCommunityIcons name="recycle" size={38} color={Colors.primary} />
            </View>
            <Text style={styles.titleTamil}>உங்கள் குப்பை உங்கள் பொறுப்பு</Text>
            <Text style={styles.titleEnglish}>TOWN PANCHAYAT</Text>
            <Text style={styles.appSubtitle}>திடக்கழிவு சேகரிப்பு கள அதிகாரி செயலி</Text>
          </View>

          {/* Form fields */}
          <View style={styles.form}>
            {/* Panchayat Dropdown Selector */}
            <Text style={styles.label}>{isTamil ? 'பேரூராட்சியைத் தேர்ந்தெடுக்கவும்' : translate('Select Panchayat', isTamil)}</Text>
            <TouchableOpacity
              onPress={() => setShowPanchayatList(!showPanchayatList)}
              style={styles.dropdownBtn}
            >
              <Text style={styles.dropdownBtnText}>{isTamil && selectedPanchayat === 'Peraiyur Town Panchayat' ? 'பேரையூர் பேரூராட்சி' : selectedPanchayat}</Text>
              <Ionicons
                name={showPanchayatList ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={Colors.textSecondary}
              />
            </TouchableOpacity>

            {showPanchayatList && (
              <View style={styles.dropdownList}>
                {PANCHAYATS.map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => {
                      setSelectedPanchayat(p);
                      setShowPanchayatList(false);
                    }}
                    style={styles.dropdownItem}
                  >
                    <Text style={styles.dropdownItemText}>{isTamil && p === 'Peraiyur Town Panchayat' ? 'பேரையூர் பேரூராட்சி' : p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Email Field */}
            <Text style={styles.label}>{isTamil ? 'அதிகாரியின் மின்னஞ்சல் (மின்னஞ்சல் முகவரி)' : translate('Officer Email / ID', isTamil)}</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="officer@panchayat.in"
                placeholderTextColor="#94A3B8"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Password Field */}
            <Text style={styles.label}>{isTamil ? 'கடவுச்சொல்' : translate('Password', isTamil)}</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={Colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {/* Remember Me & Forgot Password */}
            <View style={styles.row}>
              <TouchableOpacity
                onPress={() => setRememberMe(!rememberMe)}
                style={styles.checkboxContainer}
              >
                <Ionicons
                  name={rememberMe ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={Colors.primary}
                />
                <Text style={styles.checkboxLabel}>{isTamil ? 'என்னை நினைவில் கொள்க' : translate('Remember me', isTamil)}</Text>
              </TouchableOpacity>
              <TouchableOpacity>
                <Text style={styles.forgotPassText}>{isTamil ? 'கடவுச்சொல் மறந்ததா?' : translate('Forgot Password?', isTamil)}</Text>
              </TouchableOpacity>
            </View>

            {/* Login buttons */}
            <TouchableOpacity
              onPress={handleLogin}
              activeOpacity={0.8}
              style={styles.loginBtn}
              disabled={loading}
            >
              <Text style={styles.loginBtnText}>
                {loading ? (isTamil ? 'உள்நுழைகிறது...' : translate('Logging in...', isTamil)) : (isTamil ? 'உள்நுழையவும்' : translate('Login', isTamil))}
              </Text>
            </TouchableOpacity>

            {/* Biometric login */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>{isTamil ? 'அல்லது' : translate('OR', isTamil)}</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity onPress={handleBiometricLogin} style={styles.biometricBtn}>
              <Ionicons name="finger-print-outline" size={24} color={Colors.primary} style={{ marginRight: 8 }} />
              <Text style={styles.biometricBtnText}>{isTamil ? 'கைரேகை மூலம் உள்நுழைக' : translate('Use Biometric Login', isTamil)}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.footerText}>
          © 2026 Directorate of Town Panchayats, Tamil Nadu.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  langToggleFloat: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: Colors.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    zIndex: 10,
  },
  langToggleFloatText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 12,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
    marginTop: 40,
    marginBottom: 20,
  },
  cardHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleTamil: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.primary,
    textAlign: 'center',
  },
  titleEnglish: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: 1.5,
    marginTop: 2,
    textAlign: 'center',
  },
  appSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
    marginTop: 14,
  },
  dropdownBtn: {
    flexDirection: 'row',
    height: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
  },
  dropdownBtnText: {
    fontSize: 14,
    color: Colors.text,
  },
  dropdownList: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    marginTop: 4,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 3,
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dropdownItemText: {
    fontSize: 14,
    color: Colors.text,
  },
  inputContainer: {
    flexDirection: 'row',
    height: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    color: Colors.text,
    fontSize: 14,
  },
  eyeIcon: {
    padding: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxLabel: {
    marginLeft: 6,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  forgotPassText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
  },
  loginBtn: {
    height: 48,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  loginBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  biometricBtn: {
    flexDirection: 'row',
    height: 48,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  biometricBtnText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  footerText: {
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
});
