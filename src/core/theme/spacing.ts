import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';

export const Spacing = {
  xs: wp('2%'),
  sm: wp('3%'),
  md: wp('4%'),
  lg: wp('6%'),
  xl: wp('8%'),
  xxl: wp('10%'),
  vxs: hp('1%'),
  vsm: hp('1.5%'),
  vmd: hp('2%'),
  vlg: hp('3%'),
  vxl: hp('4%'),
  vxxl: hp('6%'),
  radiusSm: wp('2%'),
  radiusMd: wp('3%'),
  radiusLg: wp('4%'),
  radiusXl: wp('5%'),
  radiusFull: wp('50%'),
  touchTarget: 48,
  minButtonHeight: hp('7%'),
  minInputHeight: hp('7%')
} as const;
