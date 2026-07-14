import { useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height, fontScale } = useWindowDimensions();

  const isSmallPhone = width < 360;
  const isPhone = width < 768;
  const isTablet = width >= 768;
  const isLandscape = width > height;

  // Layout columns for dashboard grids and list cards
  let columns = 1;
  if (width >= 900) {
    columns = 3;
  } else if (width >= 600) {
    columns = 2;
  }

  // Padding spacing
  const padding = isSmallPhone ? 12 : isPhone ? 16 : 28;

  // Dynamic font sizing factors
  const fontMultiplier = isTablet ? 1.2 : 1.0;

  return {
    width,
    height,
    fontScale,
    isSmallPhone,
    isPhone,
    isTablet,
    isLandscape,
    columns,
    padding,
    fontMultiplier,
    cardWidth: columns === 3 ? '31.5%' : columns === 2 ? '48%' : '100%',
  };
}

export default useResponsive;
