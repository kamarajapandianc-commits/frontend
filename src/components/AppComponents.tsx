import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, useColorScheme } from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome } from '@expo/vector-icons';
import Colors from '../constants/Colors';
import useResponsive from '../hooks/useResponsive';

// Helper for Tamil Translation
export function translate(text: string, isTamil: boolean): string {
  if (!isTamil) return text;
  // Import translation mapping from sampleData to avoid circular imports or direct map it:
  const TAMIL_MAP: Record<string, string> = {
    'Town Panchayat': 'பேரூராட்சி',
    'Geo-Tagged Property Tracking': 'புவிசார் சொத்து கண்காணிப்பு',
    'Dashboard': 'முகப்பு',
    'Nearby': 'அருகில்',
    'Camera': 'கேமரா',
    'Map': 'வரைபடம்',
    'Profile': 'சுயவிவரம்',
    'Login': 'உள்நுழை',
    'Logout': 'வெளியேறு',
    'Total Houses': 'மொத்த வீடுகள்',
    'Fully Paid': 'முழுவதும் செலுத்தப்பட்டது',
    'Pending Payments': 'நிலுவைத் தொகை',
    'Today Collection': 'இன்றைய வசூல்',
    'Monthly Collection': 'மாதாந்திர வசூல்',
    'Visits Today': 'இன்றைய வருகைகள்',
    'Identify House': 'வீடு கண்டறிதல்',
    'Add New House': 'புதிய வீடு சேர்',
    'Nearby Houses': 'அருகில் உள்ளவை',
    'Search': 'தேடுதல்',
    'Pending Bills': 'நிலுவை வரிகள்',
    'Visits': 'வருகை பதிவுகள்',
    'Complaints': 'புகார்கள்',
    'Notices': 'அறிவிப்புகள்',
    'Reports': 'அறிக்கைகள்',
    'Verified': 'சரிபார்க்கப்பட்டது',
    'Pending': 'நிலுவையில்',
    'Unverified': 'சரிபார்க்கப்படாதது',
    'Water Tax': 'குடிநீர் வரி',
    'Property Tax': 'சொத்து வரி',
    'Professional Tax': 'தொழில் வரி',
    'Drainage Tax': 'கழிவுநீர் வரி',
    'Solid Waste': 'குப்பை வரி',
    'Street Light': 'தெருவிளக்கு வரி',
    'Collect Payment': 'வரி வசூலி',
    'GPS Status': 'ஜி.பி.எஸ் நிலை',
    'Connected': 'இணைக்கப்பட்டுள்ளது',
    'Accuracy': 'துல்லியம்',
    'Simulated Location': 'போலி இருப்பிடம்',
    'Real GPS': 'உண்மை ஜி.பி.எஸ்',
    'Refresh GPS': 'ஜி.பி.எஸ் புதுப்பி',
    'Active Officer': 'அதிகாரி',
    'Residential': 'குடியிருப்பு',
    'Commercial': 'வணிகம்',
    'Industrial': 'தொழில்துறை',
    'Agricultural': 'விவசாயம்',
    'Due Date': 'கடைசி தேதி',
  };
  return TAMIL_MAP[text] || text;
}

// 1. AppHeader Component
export const AppHeader: React.FC<{
  title: string;
  subtitle?: string;
  isTamil: boolean;
  onToggleLang?: () => void;
  showBack?: boolean;
  onBack?: () => void;
}> = ({ title, subtitle, isTamil, onToggleLang, showBack, onBack }) => {
  const responsive = useResponsive();
  return (
    <View style={[styles.headerContainer, { paddingHorizontal: responsive.padding }]}>
      <View style={styles.headerLeft}>
        {showBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.white} />
          </TouchableOpacity>
        )}
        <View style={styles.logoCircle}>
          <MaterialCommunityIcons name="home-city" size={24} color={Colors.primary} />
        </View>
        <View style={styles.headerTitleGroup}>
          <Text style={[styles.headerTitle, { fontSize: responsive.isTablet ? 22 : 18 }]}>
            {translate(title, isTamil)}
          </Text>
          <Text style={[styles.headerSubtitle, { fontSize: responsive.isTablet ? 14 : 12 }]}>
            {subtitle ? translate(subtitle, isTamil) : translate('Geo-Tagged Property Tracking', isTamil)}
          </Text>
        </View>
      </View>
      {onToggleLang && (
        <TouchableOpacity onPress={onToggleLang} style={styles.langButton}>
          <Text style={styles.langButtonText}>{isTamil ? 'EN' : 'தமிழ்'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// 2. DashboardCard Component
export const DashboardCard: React.FC<{
  title: string;
  value: string | number;
  icon: string;
  color: string;
  isTamil: boolean;
  onPress?: () => void;
}> = ({ title, value, icon, color, isTamil, onPress }) => {
  const responsive = useResponsive();
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={[
        styles.dashboardCard,
        {
          width: responsive.cardWidth as any,
          borderLeftColor: color,
          borderLeftWidth: 5,
        },
      ]}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{translate(title, isTamil)}</Text>
        <View style={[styles.iconContainer, { backgroundColor: color + '15' }]}>
          <MaterialCommunityIcons name={icon as any} size={22} color={color} />
        </View>
      </View>
      <Text style={styles.cardValue}>{value}</Text>
    </TouchableOpacity>
  );
};

// 3. StatusBadge Component
export const StatusBadge: React.FC<{
  status: 'Verified' | 'Pending' | 'Unverified' | 'Paid' | 'Partially Paid' | 'Unpaid';
  isTamil: boolean;
}> = ({ status, isTamil }) => {
  let backgroundColor = Colors.unverified + '20';
  let color = Colors.unverified;

  if (status === 'Verified' || status === 'Paid') {
    backgroundColor = Colors.paid + '20';
    color = Colors.paid;
  } else if (status === 'Pending' || status === 'Partially Paid') {
    backgroundColor = Colors.partial + '20';
    color = Colors.partial;
  } else if (status === 'Unverified' || status === 'Unpaid') {
    backgroundColor = Colors.pending + '20';
    color = Colors.pending;
  }

  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <Text style={[styles.badgeText, { color }]}>{translate(status, isTamil)}</Text>
    </View>
  );
};

// 4. PropertyCard Component
export const PropertyCard: React.FC<{
  property: any;
  distance?: number;
  isTamil: boolean;
  onPress: () => void;
}> = ({ property, distance, isTamil, onPress }) => {
  const isClose = distance !== undefined && distance <= 10;
  const isNearby = distance !== undefined && distance > 10 && distance <= 25;
  const isPossible = distance !== undefined && distance > 25 && distance <= 50;

  let distanceColor = Colors.textSecondary;
  let distanceCategory = 'Far';

  if (isClose) {
    distanceColor = Colors.paid;
    distanceCategory = 'Very Close';
  } else if (isNearby) {
    distanceColor = Colors.partial;
    distanceCategory = 'Nearby';
  } else if (isPossible) {
    distanceColor = Colors.blue;
    distanceCategory = 'Possible Match';
  }

  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={styles.propertyCard}>
      <View style={styles.propertyRow}>
        <View style={styles.propertyDetails}>
          <Text style={styles.propNum}>{property.propertyNumber}</Text>
          <Text style={styles.propOwner}>{property.ownerName}</Text>
          <Text style={styles.propAddress}>
            {property.doorNumber}, {property.street}, {property.village}
          </Text>
          <View style={styles.propBadgeRow}>
            <StatusBadge status={property.verificationStatus} isTamil={isTamil} />
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>{translate(property.propertyType, isTamil)}</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.propertyRightSide}>
          {distance !== undefined && (
            <View style={[styles.distanceContainer, { borderColor: distanceColor }]}>
              <Text style={[styles.distanceText, { color: distanceColor }]}>
                {distance} m
              </Text>
              <Text style={[styles.distanceSub, { color: distanceColor }]}>
                {translate(distanceCategory, isTamil)}
              </Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

// 5. GPSStatus Panel Component
export const GPSStatusPanel: React.FC<{
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  isSimulated: boolean;
  loading: boolean;
  isTamil: boolean;
  onRefresh: () => void;
  onOpenSim?: () => void;
}> = ({ latitude, longitude, accuracy, isSimulated, loading, isTamil, onRefresh, onOpenSim }) => {
  return (
    <View style={styles.gpsPanel}>
      <View style={styles.gpsRow}>
        <View style={styles.gpsLeft}>
          <View style={[styles.gpsIndicator, { backgroundColor: isSimulated ? Colors.partial : Colors.paid }]} />
          <Text style={styles.gpsTitle}>
            {translate('GPS Status', isTamil)}: {isSimulated ? translate('Simulated Location', isTamil) : translate('Connected', isTamil)}
          </Text>
        </View>
        
        <View style={styles.gpsActions}>
          {onOpenSim && (
            <TouchableOpacity onPress={onOpenSim} style={[styles.gpsActionBtn, { marginRight: 8 }]}>
              <MaterialCommunityIcons name="layers-triple-outline" size={18} color={Colors.primary} />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={onRefresh} style={styles.gpsActionBtn} disabled={loading}>
            {loading ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons name="refresh" size={18} color={Colors.primary} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {latitude && longitude && (
        <View style={styles.gpsCoordsGrid}>
          <View style={styles.coordBox}>
            <Text style={styles.coordLabel}>{translate('Latitude', isTamil)}</Text>
            <Text style={styles.coordValue}>{latitude.toFixed(6)}</Text>
          </View>
          <View style={styles.coordBox}>
            <Text style={styles.coordLabel}>{translate('Longitude', isTamil)}</Text>
            <Text style={styles.coordValue}>{longitude.toFixed(6)}</Text>
          </View>
          <View style={styles.coordBox}>
            <Text style={styles.coordLabel}>{translate('Accuracy', isTamil)}</Text>
            <Text style={styles.coordValue}>± {accuracy ?? '--'} m</Text>
          </View>
        </View>
      )}
    </View>
  );
};

// 6. Custom Button Component
export const PrimaryButton: React.FC<{
  title: string;
  icon?: string;
  color?: string;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
}> = ({ title, icon, color = Colors.primary, loading = false, disabled = false, onPress }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.primaryBtn,
        { backgroundColor: disabled ? Colors.unverified : color }
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={Colors.white} />
      ) : (
        <View style={styles.btnContent}>
          {icon && <Ionicons name={icon as any} size={20} color={Colors.white} style={{ marginRight: 8 }} />}
          <Text style={styles.btnText}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  // AppHeader
  headerContainer: {
    backgroundColor: Colors.primary,
    height: 85,
    paddingTop: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 10,
    padding: 4,
  },
  logoCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  headerTitleGroup: {
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.white,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: Colors.primaryLight,
  },
  langButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  langButtonText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 12,
  },

  // DashboardCard
  dashboardCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text,
  },

  // Badges
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginRight: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
    alignSelf: 'flex-start',
  },
  typeBadgeText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },

  // PropertyCard
  propertyCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  propertyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  propertyDetails: {
    flex: 1,
    paddingRight: 8,
  },
  propNum: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '700',
    marginBottom: 2,
  },
  propOwner: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 4,
  },
  propAddress: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  propBadgeRow: {
    flexDirection: 'row',
  },
  propertyRightSide: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  distanceContainer: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    marginRight: 10,
    backgroundColor: Colors.white,
    minWidth: 80,
  },
  distanceText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  distanceSub: {
    fontSize: 8,
    fontWeight: '700',
    textTransform: 'uppercase',
  },

  // GPSStatusPanel
  gpsPanel: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  gpsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  gpsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gpsIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  gpsTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.text,
  },
  gpsActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gpsActionBtn: {
    backgroundColor: Colors.primaryLight,
    padding: 6,
    borderRadius: 8,
  },
  gpsCoordsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
  },
  coordBox: {
    alignItems: 'center',
    flex: 1,
  },
  coordLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  coordValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.text,
  },

  // Buttons
  primaryBtn: {
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    paddingHorizontal: 20,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
