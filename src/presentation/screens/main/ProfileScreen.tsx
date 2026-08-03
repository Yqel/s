import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { profileService } from '@/data/api/profileService';
import { Colors, Fonts, Spacing } from '@/core/theme';
import { useAuth } from '@/presentation/context/AuthContext';
import { useTheme } from '@/presentation/context/ThemeContext';
import type { OperatorProfile, RootStackParamList } from '@/types';

type IconName = keyof typeof Icon.glyphMap;

interface MenuItemProps {
  icon: IconName;
  label: string;
  iconBgColor: string;
  danger?: boolean;
  onPress: () => void;
}

function MenuItem({ icon, label, iconBgColor, danger = false, onPress }: MenuItemProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity style={[styles.menuItem, { backgroundColor: colors.surface }]} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.menuIcon, { backgroundColor: iconBgColor }]}>
        <Icon name={icon} size={wp('5.5%')} color={danger ? Colors.error : Colors.black} />
      </View>
      <Text style={[styles.menuText, { color: colors.text }, danger && styles.menuTextDanger]}>{label}</Text>
      <Icon name="chevron-right" size={wp('5%')} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

export function ProfileScreen() {
  const { toggleTheme, isDark, colors } = useTheme();
  const { signOut, user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [profile, setProfile] = useState<OperatorProfile>({
    id: String(user?.id || ''),
    fullName: user?.fullName || 'Operador SMT',
    email: user?.email || '',
    phone: 'Sin teléfono registrado',
    role: 'Operador de Transporte',
    employeeId: user?.id ? `OP-${user.id}` : 'OP-SMT',
    licenseNumber: 'Sin licencia registrada',
    licenseExpiry: 'Sin vencimiento registrado'
  });

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    const fallback: OperatorProfile = {
      id: String(user.id),
      fullName: user.fullName || 'Operador SMT',
      email: user.email || '',
      phone: 'Sin teléfono registrado',
      role: 'Operador de Transporte',
      employeeId: `OP-${user.id}`,
      licenseNumber: 'Sin licencia registrada',
      licenseExpiry: 'Sin vencimiento registrado'
    };

    profileService.getByUserId(user.id, fallback).then(setProfile).catch(() => undefined);
  }, [user]);

  const initials = useMemo(() => {
    const parts = profile.fullName.split(' ').filter(Boolean);
    return `${parts[0]?.[0] || 'S'}${parts[1]?.[0] || 'M'}`.toUpperCase();
  }, [profile.fullName]);

  const handleLogout = useCallback(() => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro de que deseas salir?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: signOut }
    ]);
  }, [signOut]);

  const menuItems: MenuItemProps[] = [
    { icon: 'pencil-outline', label: 'Editar Información', iconBgColor: Colors.infoLight, onPress: () => navigation.navigate('ProfileEdit') },
    { icon: 'clipboard-text-outline', label: 'Mis Documentos', iconBgColor: Colors.warningLight, onPress: () => undefined },
    { icon: 'truck-outline', label: 'Mi Vehículo Asignado', iconBgColor: Colors.successLight, onPress: () => undefined },
    { icon: 'bell-outline', label: 'Configurar Alertas', iconBgColor: '#E0E7FF', onPress: () => undefined },
    { icon: 'shield-lock-outline', label: 'Seguridad y Contraseña', iconBgColor: '#F3E8FF', onPress: () => navigation.navigate('Security') },
    {
      icon: 'theme-light-dark',
      label: isDark ? 'Modo Claro' : 'Modo Oscuro',
      iconBgColor: colors.inputBg,
      onPress: toggleTheme
    },
    { icon: 'help-circle-outline', label: 'Centro de Ayuda', iconBgColor: '#ECFDF5', onPress: () => undefined }
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.profileHeader, { backgroundColor: isDark ? '#050505' : Colors.black }]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.name}>{profile.fullName}</Text>
          <Text style={styles.role}>{profile.role}</Text>
          <Text style={styles.employeeId}>ID: {profile.employeeId} · SMT</Text>
        </View>
        <View style={styles.menuContainer}>
          {menuItems.map((item) => (
            <MenuItem key={item.label} {...item} />
          ))}
          <View style={styles.divider} />
          <MenuItem icon="logout" label="Cerrar Sesión" iconBgColor={Colors.errorLight} danger onPress={handleLogout} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: Spacing.vxxl },
  profileHeader: {
    backgroundColor: Colors.black,
    paddingVertical: Spacing.vxxl,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    borderBottomLeftRadius: Spacing.radiusXl,
    borderBottomRightRadius: Spacing.radiusXl
  },
  avatar: {
    width: wp('23%'),
    height: wp('23%'),
    borderRadius: wp('11.5%'),
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.15)'
  },
  avatarText: { color: Colors.black, fontSize: Fonts.size.xxl, fontWeight: Fonts.weight.bold },
  name: { color: Colors.white, fontSize: Fonts.size.xl, fontWeight: Fonts.weight.bold },
  role: {
    color: Colors.primary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
    marginTop: Spacing.xs
  },
  employeeId: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.medium,
    marginTop: Spacing.xs
  },
  menuContainer: { padding: Spacing.lg },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1
  },
  menuIcon: {
    width: wp('11%'),
    height: wp('11%'),
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md
  },
  menuText: {
    flex: 1,
    color: Colors.black,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold
  },
  menuTextDanger: { color: Colors.error },
  divider: { height: Spacing.md }
});

export default ProfileScreen;

