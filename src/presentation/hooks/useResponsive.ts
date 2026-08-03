import { useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isTablet = Math.min(width, height) >= 768;

  return {
    width,
    height,
    isTablet,
    isLandscape: width > height
  };
}
