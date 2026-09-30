import { Linking, Platform } from 'react-native';
import Purchases from 'react-native-purchases';

const PLAY_REDEEM = 'https://play.google.com/redeem';

/**
 * Offer codes are the store's own, so they are entered in the store's own
 * sheet; a code field of the app's would break App Review 3.1.1. A redeemed
 * code reaches the app through the usual customer-info listener.
 */
export function redeemCode(): Promise<void> {
  if (Platform.OS === 'ios') return Purchases.presentCodeRedemptionSheet();
  return Linking.openURL(PLAY_REDEEM);
}
