import React from "react";
import { Text, type TextProps, type TextStyle } from "react-native";
import { fonts, useTheme } from "../theme";

const variants = {
  hero: { fontFamily: fonts.displayHeavy, fontSize: 60, lineHeight: 66, letterSpacing: -2 },
  figure: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  title: { fontFamily: fonts.displayHeavy, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  heading: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  strong: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 }
} satisfies Record<string, TextStyle>;

type Props = TextProps & { v?: keyof typeof variants; color?: string };

export function Txt({ v = "body", color, style, ...rest }: Props) {
  const { c } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={v === "hero" || v === "figure" ? 1.1 : 1.35}
      accessibilityRole={v === "title" || v === "heading" ? "header" : undefined}
      {...rest}
      style={[variants[v], { color: color ?? c.ink }, style]}
    />
  );
}
