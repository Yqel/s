import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, Text } from 'react-native';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

import { Colors } from '@/core/theme';
import { useTheme } from '@/presentation/context/ThemeContext';
import { CFDIDetailScreen } from '@/presentation/screens/main/CFDIDetailScreen';
import { CFDIScreen } from '@/presentation/screens/main/CFDIScreen';
import { EvidenceUploadScreen } from '@/presentation/screens/main/EvidenceUploadScreen';
import { IncidentReportScreen } from '@/presentation/screens/main/IncidentReportScreen';
import { LiveTrackingScreen } from '@/presentation/screens/main/LiveTrackingScreen';
import { NotificationsScreen } from '@/presentation/screens/main/NotificationsScreen';
import { ProfileScreen } from '@/presentation/screens/main/ProfileScreen';
import { ProfileEditScreen } from '@/presentation/screens/main/ProfileEditScreen';
import { SecurityScreen } from '@/presentation/screens/main/SecurityScreen';
import { TripDetailScreen } from '@/presentation/screens/main/TripDetailScreen';
import { TripsScreen } from '@/presentation/screens/main/TripsScreen';
import type { MainTabParamList, RootStackParamList } from '@/types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

type IconName = keyof typeof Icon.glyphMap;

function TabBarIcon({ name, color, size }: { name: IconName; color: string; size: number }) {
  return <Icon name={name} size={size} color={color} />;
}

function TabBarLabel({ focused, label, color }: { focused: boolean; label: string; color: string }) {
  return <Text style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}>{label}</Text>;
}

function MainTabs() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: [styles.tabBar, { backgroundColor: colors.surface, borderTopColor: colors.border }],
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarIcon: ({ color }) => {
          const icons: Record<keyof MainTabParamList, IconName> = {
            Viajes: 'truck-delivery',
            CFDI: 'file-document-outline',
            Alertas: 'bell-outline',
            Perfil: 'account-outline'
          };

          return <TabBarIcon name={icons[route.name]} color={color} size={wp('6%')} />;
        },
        tabBarLabel: ({ focused, color }) => <TabBarLabel focused={focused} label={route.name} color={color} />
      })}
    >
      <Tab.Screen name="Viajes" component={TripsScreen} />
      <Tab.Screen name="CFDI" component={CFDIScreen} />
      <Tab.Screen name="Alertas" component={NotificationsScreen} />
      <Tab.Screen name="Perfil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="TripDetail" component={TripDetailScreen} />
      <Stack.Screen name="LiveTracking" component={LiveTrackingScreen} />
      <Stack.Screen name="CFDIDetail" component={CFDIDetailScreen} />
      <Stack.Screen name="IncidentReport" component={IncidentReportScreen} />
      <Stack.Screen name="EvidenceUpload" component={EvidenceUploadScreen} />
      <Stack.Screen name="ProfileEdit" component={ProfileEditScreen} />
      <Stack.Screen name="Security" component={SecurityScreen} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.grayLighter,
    height: hp('9%'),
    paddingBottom: hp('1.5%'),
    paddingTop: hp('0.5%'),
    elevation: 8,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8
  },
  tabLabel: {
    fontSize: wp('2.8%'),
    fontWeight: '500'
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: '700'
  }
});

