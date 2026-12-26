import React from "react";
import {
  Animated,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle
} from "react-native";
import * as Haptics from "expo-haptics";

export function tick() {
  if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
}

type Props = Omit<PressableProps, "style" | "children"> & {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Layout of the outer wrapper, such as flex. */
  outer?: StyleProp<ViewStyle>;
};

/** Pressable that dips slightly and gives a haptic tick. */
export function Press({ children, style, outer, onPress, ...rest }: Props) {
  const scale = React.useRef(new Animated.Value(1)).current;
  const to = (toValue: number) =>
    Animated.spring(scale, { toValue, speed: 60, bounciness: 0, useNativeDriver: true }).start();

  return (
    <Animated.View style={[{ transform: [{ scale }] }, outer]}>
      <Pressable
        accessibilityRole="button"
        {...rest}
        onPressIn={() => to(0.97)}
        onPressOut={() => to(1)}
        onPress={(e) => {
          tick();
          onPress?.(e);
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
