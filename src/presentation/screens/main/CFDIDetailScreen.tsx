import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Clipboard from 'expo-clipboard';
import { useCallback } from 'react';
import { Alert, Linking, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

import { Colors, Fonts, Spacing } from '@/core/theme';
import { useTheme } from '@/presentation/context/ThemeContext';
import type { RootStackParamList } from '@/types';

type IconName = keyof typeof Icon.glyphMap;

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2
  }).format(amount);
}

export function CFDIDetailScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'CFDIDetail'>>();
  const { cfdi } = route.params;

  const handleUnavailableDownload = useCallback(() => {
    Alert.alert('No disponible', 'El backend actual no expone una descarga móvil para PDF/XML de CFDI.');
  }, []);

  const handleCopyUuid = useCallback(async () => {
    await Clipboard.setStringAsync(cfdi.uuid);
    Alert.alert('UUID copiado', 'El UUID se copió al portapapeles.');
  }, [cfdi.uuid]);

  const handleShare = useCallback(async () => {
    try {
      await Share.share({
        message: `CFDI ${cfdi.uuid} - ${cfdi.clientName} - ${formatCurrency(cfdi.amount, cfdi.currency)}`,
        title: 'Compartir CFDI'
      });
    } catch (error) {
      console.error('Share error:', error);
    }
  }, [cfdi]);

  const detailItems = [
    { label: 'UUID', value: cfdi.uuid, icon: 'identifier' },
    { label: 'Cliente', value: cfdi.clientName, icon: 'account-tie' },
    { label: 'Monto', value: formatCurrency(cfdi.amount, cfdi.currency), icon: 'currency-usd', highlight: true },
    { label: 'Moneda', value: cfdi.currency, icon: 'cash' },
    { label: 'Viaje asociado', value: `#${cfdi.tripId}`, icon: 'truck-delivery' },
    {
      label: 'Fecha de emisión',
      value: new Date(cfdi.issuedAt).toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      icon: 'calendar-clock'
    },
    {
      label: 'Estado',
      value: cfdi.status === 'available' ? 'Disponible' : cfdi.status === 'downloaded' ? 'Descargado' : 'Expirado',
      icon: 'check-circle'
    }
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={wp('6%')} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Detalle CFDI</Text>
        <TouchableOpacity onPress={handleShare} style={styles.shareButton}>
          <Icon name="share-variant" size={wp('5.5%')} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.iconContainer}>
          <Icon name="file-document-outline" size={wp('15%')} color={Colors.error} />
        </View>

        <View style={[styles.uuidCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.uuidLabel, { color: colors.textSecondary }]}>UUID</Text>
          <Text style={[styles.uuidValue, { color: colors.text }]}>{cfdi.uuid}</Text>
          <TouchableOpacity style={styles.copyButton} onPress={handleCopyUuid}>
            <Icon name="content-copy" size={wp('4%')} color={Colors.primary} />
            <Text style={styles.copyText}>Copiar UUID</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Información del comprobante</Text>
          {detailItems.map((item, index) => (
            <View
              key={item.label}
              style={[styles.detailRow, index < detailItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
            >
              <View style={styles.detailLeft}>
                <Icon name={item.icon as IconName} size={wp('5%')} color={Colors.primary} />
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{item.label}</Text>
              </View>
              <Text style={[styles.detailValue, { color: item.highlight ? Colors.success : colors.text }, item.highlight && styles.highlightValue]}>
                {item.value}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: Colors.primary }]} onPress={handleUnavailableDownload}>
            <Icon name="download" size={wp('6%')} color={Colors.white} />
            <Text style={styles.actionButtonText}>Descargar PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: Colors.info }]} onPress={handleUnavailableDownload}>
            <Icon name="xml" size={wp('6%')} color={Colors.white} />
            <Text style={styles.actionButtonText}>Ver XML</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1.5 }]}
            onPress={() => Linking.openURL('https://portalcfdi.facturaelectronica.sat.gob.mx')}
          >
            <Icon name="web" size={wp('6%')} color={Colors.primary} />
            <Text style={styles.satButtonText}>Verificar en SAT</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1
  },
  backButton: { width: wp('10%'), height: wp('10%'), justifyContent: 'center' },
  headerTitle: { fontSize: Fonts.size.lg, fontWeight: Fonts.weight.bold },
  shareButton: { width: wp('10%'), height: wp('10%'), justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.vxxl },
  iconContainer: {
    width: wp('25%'),
    height: wp('25%'),
    borderRadius: wp('12.5%'),
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: Spacing.lg,
    backgroundColor: Colors.errorLight
  },
  uuidCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    alignItems: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1
  },
  uuidLabel: {
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.semibold,
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  uuidValue: {
    fontFamily: 'monospace',
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.bold,
    marginTop: Spacing.xs,
    textAlign: 'center'
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusMd
  },
  copyText: { color: Colors.primary, fontSize: Fonts.size.sm, fontWeight: Fonts.weight.semibold },
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1
  },
  cardTitle: { fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold, marginBottom: Spacing.md },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.md },
  detailLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  detailLabel: { fontSize: Fonts.size.sm, fontWeight: Fonts.weight.medium },
  detailValue: {
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
    textAlign: 'right',
    maxWidth: wp('50%')
  },
  highlightValue: { fontWeight: '700' },
  actionsContainer: { gap: Spacing.sm },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    gap: Spacing.sm,
    height: Spacing.minButtonHeight
  },
  actionButtonText: { color: Colors.white, fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold },
  satButtonText: { color: Colors.primary, fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold }
});

export default CFDIDetailScreen;

