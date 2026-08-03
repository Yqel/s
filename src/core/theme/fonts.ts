import { widthPercentageToDP as wp } from 'react-native-responsive-screen';

export const Fonts = {
  size: {
    xs: wp('3%'),
    sm: wp('3.5%'),
    md: wp('4%'),
    lg: wp('4.5%'),
    xl: wp('5.5%'),
    xxl: wp('7%'),
    xxxl: wp('10%')
  },
  weight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const
  },
  family: {
    primary: 'Inter'
  }
} as const;
