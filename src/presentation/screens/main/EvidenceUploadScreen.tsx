import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

import { getApiErrorMessage } from '@/data/api/httpClient';
import type { EvidenceType } from '@/data/api/realTypes';
import { tripsService } from '@/data/api/tripsService';
import { Colors, Fonts, Spacing } from '@/core/theme';
import { useTheme } from '@/presentation/context/ThemeContext';
import type { RootStackParamList } from '@/types';

type IconName = keyof typeof Icon.glyphMap;

const EvidenceTypes: { id: EvidenceType; label: string; icon: IconName; capture: 'camera' | 'document' }[] = [
  { id: 'ODOMETRO_INICIAL', label: 'Odómetro', icon: 'counter', capture: 'camera' },
  { id: 'DOCUMENTOS_CARGA', label: 'Carga', icon: 'file-document', capture: 'document' },
  { id: 'SELLOS_CAJA', label: 'Sellos', icon: 'lock-check', capture: 'camera' },
  { id: 'TICKET_CASETA', label: 'Caseta', icon: 'receipt', capture: 'document' },
  { id: 'DOCUMENTOS_DESCARGA', label: 'Descarga', icon: 'file-check', capture: 'document' },
  { id: 'OTRA', label: 'Otra', icon: 'paperclip', capture: 'document' }
];

type EvidenceFile = {
  uri: string;
  name: string;
  type: string;
};

function getFileName(uri: string, fallback: string) {
  const value = uri.split('/').pop();
  return value || fallback;
}

function isImageFile(file: EvidenceFile) {
  return file.type.startsWith('image/');
}

export function EvidenceUploadScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'EvidenceUpload'>>();
  const { tripId } = route.params;

  const [selectedType, setSelectedType] = useState<EvidenceType>('ODOMETRO_INICIAL');
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [scanPdfMode, setScanPdfMode] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const selectedConfig = EvidenceTypes.find((type) => type.id === selectedType) || EvidenceTypes[0];
  const previewFile = previewIndex !== null ? files[previewIndex] : undefined;

  const handleTakePhoto = useCallback(async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permiso requerido', 'Activa el permiso de cámara para tomar evidencia.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const photo = {
        uri: asset.uri,
        name: asset.fileName || getFileName(asset.uri, `evidencia-${Date.now()}.jpg`),
        type: asset.mimeType || 'image/jpeg'
      };

      setScanPdfMode(false);
      setFiles((currentFiles) => (scanPdfMode ? [photo] : [...currentFiles, photo]));
    }
  }, [scanPdfMode]);

  const handlePickDocument = useCallback(async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
      copyToCacheDirectory: true,
      multiple: false
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const document = {
        uri: asset.uri,
        name: asset.name || getFileName(asset.uri, `evidencia-${Date.now()}`),
        type: asset.mimeType || 'application/octet-stream'
      };

      setScanPdfMode(false);
      setFiles((currentFiles) => (scanPdfMode ? [document] : [...currentFiles, document]));
    }
  }, [scanPdfMode]);

  const captureDocumentPage = useCallback(async (replaceFiles = false, replaceIndex?: number) => {
    if (!replaceFiles && replaceIndex === undefined && files.length >= 10) {
      Alert.alert('Límite alcanzado', 'Puedes capturar hasta 10 páginas por documento.');
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permiso requerido', 'Activa el permiso de cámara para capturar documentos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.9
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const page: EvidenceFile = {
        uri: asset.uri,
        name: asset.fileName || getFileName(asset.uri, `documento-${Date.now()}.jpg`),
        type: asset.mimeType || 'image/jpeg'
      };

      setScanPdfMode(true);
      setFiles((currentFiles) => {
        if (replaceIndex !== undefined) {
          const nextFiles = [...currentFiles];
          nextFiles[replaceIndex] = page;
          setPreviewIndex(replaceIndex);
          return nextFiles;
        }

        const nextFiles = replaceFiles ? [page] : [...currentFiles, page];
        setPreviewIndex(replaceFiles ? 0 : nextFiles.length - 1);
        return nextFiles;
      });
    }
  }, [files.length]);

  const handleCaptureDocument = useCallback(async () => {
    if (!scanPdfMode && files.length > 0) {
      Alert.alert('Cambiar a documento PDF', 'Se reemplazarán los archivos actuales para crear un solo PDF escaneado.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Continuar', onPress: () => void captureDocumentPage(true) }
      ]);
      return;
    }

    await captureDocumentPage(false);
  }, [captureDocumentPage, files.length, scanPdfMode]);

  const handleRemovePhoto = useCallback((index: number) => {
    setFiles((currentFiles) => {
      const nextFiles = currentFiles.filter((_, currentIndex) => currentIndex !== index);
      if (nextFiles.length === 0) {
        setScanPdfMode(false);
      }
      return nextFiles;
    });
    setPreviewIndex(null);
  }, []);

  const handleRetakePreviewPage = useCallback(async () => {
    if (previewIndex === null) {
      return;
    }

    await captureDocumentPage(false, previewIndex);
  }, [captureDocumentPage, previewIndex]);

  const handleAddPreviewPage = useCallback(async () => {
    setPreviewIndex(null);
    await captureDocumentPage(false);
  }, [captureDocumentPage]);

  const handleUpload = useCallback(async () => {
    if (files.length === 0) {
      Alert.alert('Sin evidencia', 'Agrega al menos un archivo');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      if (scanPdfMode) {
        const hasOnlyImages = files.every(isImageFile);

        if (!hasOnlyImages) {
          Alert.alert('Archivo no compatible', 'Para crear un PDF escaneado, todas las páginas deben ser imágenes.');
          return;
        }

        await tripsService.uploadEvidenceScanPdf(Number(tripId), selectedType, files, `PDF escaneado desde app móvil: ${selectedConfig.label}`);
        setUploadProgress(100);
      } else {
        for (let index = 0; index < files.length; index += 1) {
          await tripsService.uploadEvidence(Number(tripId), selectedType, files[index], `Subido desde app móvil: ${selectedConfig.label}`);
          setUploadProgress(Math.round(((index + 1) / files.length) * 100));
        }
      }

      Alert.alert('Evidencia subida', scanPdfMode ? 'Documento PDF generado y subido.' : `${files.length} archivo(s) subido(s).`, [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (requestError) {
      Alert.alert('Error', getApiErrorMessage(requestError));
    } finally {
      setUploading(false);
    }
  }, [files, navigation, scanPdfMode, selectedConfig.label, selectedType, tripId]);

  const renderCaptureButton = () => {
    return (
      <View style={styles.captureActions}>
        <TouchableOpacity style={styles.captureButton} onPress={handleTakePhoto}>
          <Icon name="camera" size={wp('8%')} color={Colors.white} />
          <Text style={styles.captureText}>Tomar foto</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.captureButton, styles.scanButton]} onPress={handleCaptureDocument}>
          <Icon name="file-document-edit" size={wp('8%')} color={Colors.white} />
          <Text style={styles.captureText}>Capturar documento</Text>
        </TouchableOpacity>
        {selectedConfig.capture === 'document' && (
          <TouchableOpacity style={styles.fileButton} onPress={handlePickDocument}>
            <Icon name="file-upload" size={wp('5.5%')} color={Colors.primary} />
            <Text style={styles.fileButtonText}>Seleccionar archivo</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={wp('6%')} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Subir Evidencia</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Tipo de evidencia</Text>
          <View style={styles.typeRow}>
            {EvidenceTypes.map((type) => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.typeButton,
                  {
                    backgroundColor: selectedType === type.id ? `${Colors.primary}20` : colors.inputBg,
                    borderColor: selectedType === type.id ? Colors.primary : colors.border
                  }
                ]}
                onPress={() => {
                  setSelectedType(type.id);
                  setFiles([]);
                  setScanPdfMode(false);
                }}
              >
                <Icon name={type.icon} size={wp('6%')} color={selectedType === type.id ? Colors.primary : colors.textSecondary} />
                <Text
                  style={[
                    styles.typeLabel,
                    {
                      color: selectedType === type.id ? Colors.primary : colors.textSecondary,
                      fontWeight: selectedType === type.id ? '700' : '500'
                    }
                  ]}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        {renderCaptureButton()}
        {files.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {scanPdfMode ? `Páginas del documento (${files.length})` : `Archivos (${files.length})`}
            </Text>
            <View style={styles.photoGrid}>
              {files.map((file, index) => (
                <View key={file.uri} style={styles.photoContainer}>
                  {isImageFile(file) ? (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={styles.photoPreviewButton}
                      onPress={() => {
                        if (scanPdfMode) {
                          setPreviewIndex(index);
                        }
                      }}
                    >
                      <Image source={{ uri: file.uri }} style={styles.photo} />
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.filePreview, { backgroundColor: colors.inputBg }]}>
                      <Icon name="file-pdf-box" size={wp('10%')} color={Colors.error} />
                      <Text style={[styles.fileName, { color: colors.textSecondary }]} numberOfLines={2}>
                        {file.name}
                      </Text>
                    </View>
                  )}
                  <TouchableOpacity style={styles.removeButton} onPress={() => handleRemovePhoto(index)}>
                    <Icon name="close-circle" size={wp('6%')} color={Colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        )}
        {uploading && (
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Subiendo...</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${uploadProgress}%` }]} />
            </View>
            <Text style={[styles.progressText, { color: colors.textSecondary }]}>{uploadProgress}%</Text>
          </View>
        )}
        <TouchableOpacity
          style={[styles.uploadButton, { opacity: uploading || files.length === 0 ? 0.6 : 1 }]}
          onPress={handleUpload}
          disabled={uploading || files.length === 0}
        >
          {uploading ? (
            <ActivityIndicator color={Colors.white} size="small" />
          ) : (
            <>
              <Icon name="cloud-upload" size={wp('6%')} color={Colors.white} />
              <Text style={styles.uploadButtonText}>Subir evidencia</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
      <Modal
        visible={scanPdfMode && !!previewFile}
        animationType="fade"
        transparent
        onRequestClose={() => setPreviewIndex(null)}
      >
        <View style={styles.previewOverlay}>
          <View style={[styles.previewPanel, { backgroundColor: colors.surface }]}>
            <View style={styles.previewHeader}>
              <Text style={[styles.previewTitle, { color: colors.text }]}>Previsualización</Text>
              <TouchableOpacity style={styles.previewCloseButton} onPress={() => setPreviewIndex(null)}>
                <Icon name="close" size={wp('6%')} color={colors.text} />
              </TouchableOpacity>
            </View>
            {previewFile && <Image source={{ uri: previewFile.uri }} style={styles.documentPreview} resizeMode="contain" />}
            <View style={styles.previewActions}>
              <TouchableOpacity style={[styles.previewActionButton, styles.previewSecondaryButton]} onPress={handleRetakePreviewPage}>
                <Icon name="camera-retake" size={wp('5%')} color={Colors.primary} />
                <Text style={styles.previewSecondaryText}>Repetir</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.previewActionButton, styles.previewSecondaryButton]} onPress={handleAddPreviewPage}>
                <Icon name="plus" size={wp('5%')} color={Colors.primary} />
                <Text style={styles.previewSecondaryText}>Agregar página</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.previewActionButton, styles.previewPrimaryButton]} onPress={() => setPreviewIndex(null)}>
                <Icon name="check" size={wp('5%')} color={Colors.white} />
                <Text style={styles.previewPrimaryText}>Usar documento</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  headerSpacer: { width: wp('10%') },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.vxxl },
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
  sectionTitle: { fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold, marginBottom: Spacing.md },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  typeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    gap: Spacing.xs,
    width: wp('25%'),
    minHeight: hp('10%')
  },
  typeLabel: { fontSize: Fonts.size.xs, textAlign: 'center' },
  captureActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md
  },
  captureButton: {
    flex: 1,
    minWidth: wp('42%'),
    backgroundColor: Colors.primary,
    minHeight: hp('16%'),
    borderRadius: Spacing.radiusLg,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5
  },
  scanButton: {
    backgroundColor: Colors.info,
    shadowColor: Colors.info
  },
  captureText: { color: Colors.white, fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold, marginTop: Spacing.sm, textAlign: 'center' },
  fileButton: {
    width: '100%',
    minHeight: Spacing.minButtonHeight,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    borderColor: Colors.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm
  },
  fileButtonText: { color: Colors.primary, fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  photoContainer: { position: 'relative', width: wp('27%'), height: wp('27%') },
  photoPreviewButton: { width: '100%', height: '100%' },
  photo: { width: '100%', height: '100%', borderRadius: Spacing.radiusMd },
  filePreview: {
    width: '100%',
    height: '100%',
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xs
  },
  fileName: { fontSize: wp('2.5%'), textAlign: 'center', marginTop: Spacing.xs },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: Colors.white,
    borderRadius: wp('3%')
  },
  progressBar: { height: 8, backgroundColor: Colors.grayLighter, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 4 },
  progressText: { fontSize: Fonts.size.sm, textAlign: 'center', marginTop: Spacing.xs },
  uploadButton: {
    backgroundColor: Colors.success,
    height: Spacing.minButtonHeight,
    borderRadius: Spacing.radiusMd,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md
  },
  uploadButtonText: { color: Colors.white, fontSize: Fonts.size.lg, fontWeight: Fonts.weight.bold },
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: Spacing.lg
  },
  previewPanel: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.md,
    maxHeight: hp('88%')
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md
  },
  previewTitle: { fontSize: Fonts.size.lg, fontWeight: Fonts.weight.bold },
  previewCloseButton: {
    width: wp('10%'),
    height: wp('10%'),
    justifyContent: 'center',
    alignItems: 'center'
  },
  documentPreview: {
    width: '100%',
    height: hp('52%'),
    borderRadius: Spacing.radiusMd,
    backgroundColor: Colors.black
  },
  previewActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md
  },
  previewActionButton: {
    flex: 1,
    minWidth: wp('36%'),
    minHeight: Spacing.minButtonHeight,
    borderRadius: Spacing.radiusMd,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm
  },
  previewSecondaryButton: {
    borderWidth: 1,
    borderColor: Colors.primary
  },
  previewPrimaryButton: {
    backgroundColor: Colors.success
  },
  previewSecondaryText: { color: Colors.primary, fontSize: Fonts.size.sm, fontWeight: Fonts.weight.bold, textAlign: 'center' },
  previewPrimaryText: { color: Colors.white, fontSize: Fonts.size.sm, fontWeight: Fonts.weight.bold, textAlign: 'center' }
});

export default EvidenceUploadScreen;

