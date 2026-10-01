import Purchases from 'react-native-purchases';

/**
 * Offer codes are the App Store's own, so they are entered in its own sheet; a
 * code field of the app's would break App Review 3.1.1. A redeemed code reaches
 * the app through the usual customer-info listener.
 */
export function redeemCode(): Promise<void> {
  return Purchases.presentCodeRedemptionSheet();
}
