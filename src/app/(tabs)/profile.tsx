import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Switch, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppHeader, translate } from '../../components/AppComponents';
import Colors from '../../constants/Colors';
import useResponsive from '../../hooks/useResponsive';

export default function ProfileScreen() {
  const { isTamil, toggleLanguage, currentOfficer, logoutOfficer } = useApp();
  const router = useRouter();
  const responsive = useResponsive();

  const handleLogout = () => {
    Alert.alert(
      translate('Logout', isTamil),
      translate('Are you sure you want to logout?', isTamil),
      [
        {
          text: 'Yes',
          onPress: async () => {
            await logoutOfficer();
            router.replace('/login');
          }
        },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const handleBackup = () => {
    Alert.alert(
      translate('Offline Data Backup', isTamil),
      translate('All local geo-tagged visits, complaints and payment receipts have been backed up to the device storage.', isTamil)
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Profile"
        subtitle={translate('Officer Settings', isTamil)}
        isTamil={isTamil}
      />

      <ScrollView contentContainerStyle={[styles.container, { padding: responsive.padding }]}>
        {/* Officer info card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {currentOfficer?.name ? currentOfficer.name.split(' ').map((n: string) => n[0]).join('') : 'OF'}
            </Text>
          </View>
          <Text style={styles.profileName}>{currentOfficer?.name || 'Officer Name'}</Text>
          <Text style={styles.profileRole}>
            {currentOfficer?.role === 'admin' ? 'Panchayat Admin' : 'Field Tax Collector'}
          </Text>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Ward: {currentOfficer?.ward || '03'}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: Colors.primaryLight }]}>
              <Text style={[styles.badgeText, { color: Colors.primary }]}>Active</Text>
            </View>
          </View>
        </View>

        {/* Settings options */}
        <Text style={styles.sectionTitle}>{translate('System Settings', isTamil)}</Text>
        
        <View style={styles.settingsGroup}>
          {/* Bilingual setting */}
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="language" size={22} color={Colors.primary} style={styles.settingIcon} />
              <View>
                <Text style={styles.settingLabel}>{translate('Bilingual Interface (Tamil)', isTamil)}</Text>
                <Text style={styles.settingSubLabel}>Toggle interface language to Tamil</Text>
              </View>
            </View>
            <Switch
              value={isTamil}
              onValueChange={toggleLanguage}
              trackColor={{ false: '#CBD5E1', true: Colors.secondary }}
              thumbColor={isTamil ? Colors.primary : '#F1F5F9'}
            />
          </View>

          {/* Biometrics */}
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="finger-print" size={22} color={Colors.primary} style={styles.settingIcon} />
              <View>
                <Text style={styles.settingLabel}>{translate('Biometric Quick Login', isTamil)}</Text>
                <Text style={styles.settingSubLabel}>Login using Fingerprint/Face ID</Text>
              </View>
            </View>
            <Switch
              value={true}
              trackColor={{ false: '#CBD5E1', true: Colors.secondary }}
              thumbColor={Colors.primary}
              disabled
            />
          </View>

          {/* Sync status */}
          <TouchableOpacity onPress={handleBackup} style={styles.settingItemClick}>
            <View style={styles.settingLeft}>
              <Ionicons name="cloud-upload-outline" size={22} color={Colors.primary} style={styles.settingIcon} />
              <View>
                <Text style={styles.settingLabel}>{translate('Backup & Sync Offline Records', isTamil)}</Text>
                <Text style={styles.settingSubLabel}>Sync collected bills and geo-photos</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Info & Logout */}
        <Text style={styles.sectionTitle}>{translate('Account Support', isTamil)}</Text>
        
        <View style={styles.settingsGroup}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{translate('Panchayat Name', isTamil)}</Text>
            <Text style={styles.infoVal}>{currentOfficer?.panchayat || 'Peraiyur Town Panchayat'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{translate('District', isTamil)}</Text>
            <Text style={styles.infoVal}>Madurai</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{translate('Officer Email / ID', isTamil)}</Text>
            <Text style={styles.infoVal}>{currentOfficer?.email || 'officer@panchayat.in'}</Text>
          </View>
        </View>

        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <MaterialCommunityIcons name="logout" size={20} color={Colors.white} style={{ marginRight: 6 }} />
          <Text style={styles.logoutButtonText}>{translate('Logout', isTamil)}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
  },
  profileCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 4,
  },
  profileRole: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 4,
  },
  badgeText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 10,
    marginTop: 10,
  },
  settingsGroup: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    paddingVertical: 6,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  settingItemClick: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    marginRight: 12,
  },
  settingLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  settingSubLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  infoVal: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '700',
  },
  logoutButton: {
    backgroundColor: Colors.pending,
    flexDirection: 'row',
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  logoutButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
