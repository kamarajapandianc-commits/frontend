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
      'வெளியேறு',
      'நீங்கள் கணக்கிலிருந்து நிச்சயமாக வெளியேற வேண்டுமா?',
      [
        {
          text: 'ஆம்',
          onPress: async () => {
            await logoutOfficer();
            router.replace('/login');
          }
        },
        { text: 'இல்லை', style: 'cancel' }
      ]
    );
  };

  const handleBackup = () => {
    Alert.alert(
      'உள்ளூர் தரவு காப்புப்பிரதி',
      'திடக்கழிவு சேகரிப்புத் தரவுகள், புகைப்படங்கள் மற்றும் குறுஞ்செய்தி விவரங்கள் அனைத்தும் உங்கள் சாதனத்தில் வெற்றிகரமாகச் சேமிக்கப்பட்டன.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="சுயவிவரம்"
        subtitle="அதிகாரியின் விவரங்கள் மற்றும் அமைப்புகள்"
        isTamil={isTamil}
      />

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={[styles.responsiveContainer, { padding: responsive.padding }]}>
          {/* Officer info card */}
          <View style={styles.profileCard}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {currentOfficer?.name ? currentOfficer.name.split(' ').map((n: string) => n[0]).join('') : 'OF'}
              </Text>
            </View>
            <Text style={styles.profileName}>{currentOfficer?.name || 'கள அதிகாரி'}</Text>
            <Text style={styles.profileRole}>
              {currentOfficer?.role === 'admin' ? 'பேரூராட்சி நிர்வாக அதிகாரி' : 'துப்புரவு களப் பணி கண்காணிப்பாளர்'}
            </Text>
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>வார்டு: {currentOfficer?.ward || '03'}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: Colors.primaryLight }]}>
                <Text style={[styles.badgeText, { color: Colors.primary }]}>செயலில் உள்ளார்</Text>
              </View>
            </View>
          </View>

          {/* Settings options */}
          <Text style={styles.sectionTitle}>கணினி அமைப்புகள்</Text>
          
          <View style={styles.settingsGroup}>
            {/* Bilingual setting */}
            <View style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Ionicons name="language" size={22} color={Colors.primary} style={styles.settingIcon} />
                <View>
                  <Text style={styles.settingLabel}>தமிழ் இடைமுகம்</Text>
                  <Text style={styles.settingSubLabel}>இருமொழி மாற்றத்திற்கான பொத்தான்</Text>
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
                  <Text style={styles.settingLabel}>கைரேகை விரைவு உள்நுழைவு</Text>
                  <Text style={styles.settingSubLabel}>விரைவாக உள்நுழைய கைரேகையைப் பயன்படுத்துக</Text>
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
                  <Text style={styles.settingLabel}>உள்ளூர் தரவுகளை ஒத்திசைக்கவும்</Text>
                  <Text style={styles.settingSubLabel}>புகைப்படங்கள் மற்றும் விபரங்களை சேமிக்கவும்</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Info & Logout */}
          <Text style={styles.sectionTitle}>பேரூராட்சி ஆதரவு மற்றும் விவரங்கள்</Text>
          
          <View style={styles.settingsGroup}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>பேரூராட்சி பெயர்</Text>
              <Text style={styles.infoVal}>{currentOfficer?.panchayat === 'Peraiyur Town Panchayat' ? 'பேரையூர் பேரூராட்சி' : 'பேரையூர் பேரூராட்சி'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>மாவட்டம்</Text>
              <Text style={styles.infoVal}>மதுரை</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>அதிகாரியின் மின்னஞ்சல் / ஐடி</Text>
              <Text style={styles.infoVal}>{currentOfficer?.email || 'officer@panchayat.in'}</Text>
            </View>
          </View>

          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <MaterialCommunityIcons name="logout" size={20} color={Colors.white} style={{ marginRight: 6 }} />
            <Text style={styles.logoutButtonText}>வெளியேறவும்</Text>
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
  scrollContainer: {
    flexGrow: 1,
  },
  responsiveContainer: {
    maxWidth: 1000,
    width: '100%',
    alignSelf: 'center',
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
