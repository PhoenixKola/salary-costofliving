import React from "react";
import { Platform, View } from "react-native";
import { BannerAd, BannerAdSize, TestIds } from "react-native-google-mobile-ads";
import { radius } from "../theme";

const UNIT_ID = __DEV__ ? TestIds.BANNER : "ca-app-pub-2653462201538649/2513886493";

/** Inline banner at the end of a screen. */
export function AdSlot() {
  if (Platform.OS !== "android") return null;
  return (
    <View style={{ borderRadius: radius.md, overflow: "hidden", alignItems: "center" }}>
      <BannerAd unitId={UNIT_ID} size={BannerAdSize.INLINE_ADAPTIVE_BANNER} />
    </View>
  );
}
