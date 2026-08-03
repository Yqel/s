export const Colors = {
  primary: '#F5A623',
  primaryDark: '#E09000',
  primaryLight: '#FFF3E0',
  secondary: '#F8B500',
  secondaryDark: '#D49A00',
  black: '#1E1E1E',
  dark: '#2D2D2D',
  gray: '#6B7280',
  grayLight: '#9CA3AF',
  grayLighter: '#E5E7EB',
  grayLightest: '#F3F4F6',
  white: '#FFFFFF',
  success: '#10B981',
  successLight: '#D1FAE5',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  info: '#3B82F6',
  infoLight: '#DBEAFE',
  overlay: 'rgba(30, 30, 30, 0.6)'
} as const;

export type ColorType = keyof typeof Colors;
