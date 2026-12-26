import mobileAds, { AdsConsent } from "react-native-google-mobile-ads";

/** Asks for ad consent where the law needs it, then starts the ad SDK. */
export async function startAds(): Promise<void> {
  try {
    await AdsConsent.gatherConsent();
  } catch {
    // Fails offline, or when no consent message is set up in AdMob. Google then
    // applies its own regional limits to ad requests.
  }
  await mobileAds()
    .initialize()
    .catch(() => {});
}
