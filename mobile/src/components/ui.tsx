import React from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { fonts, makeStyles, radius, space, useTheme } from "../theme";
import { useSettings } from "../context/SettingsContext";
import { Press } from "./Press";
import { Txt } from "./Txt";

export type IconName = keyof typeof Ionicons.glyphMap;

export function Panel({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useStyles();
  return <View style={[s.panel, style]}>{children}</View>;
}

export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 2 }}>
      <Txt v="heading">{title}</Txt>
      {sub ? (
        <Txt v="small" color={c.faint}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

/** Label on the left, figure on the right. */
export function Line({
  label,
  value,
  color,
  strong,
  dot
}: {
  label: string;
  value: string;
  color?: string;
  strong?: boolean;
  dot?: string;
}) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <View style={s.line} accessible accessibilityLabel={`${label}: ${value}`}>
      {dot ? <View style={[s.dot, { backgroundColor: dot }]} /> : null}
      <Txt v={strong ? "strong" : "body"} color={strong ? c.ink : c.sub} style={{ flex: 1 }}>
        {label}
      </Txt>
      <Txt v="strong" color={color}>
        {value}
      </Txt>
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon,
  kind = "primary",
  style
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: "primary" | "quiet";
  style?: StyleProp<ViewStyle>;
}) {
  const s = useStyles();
  const { c } = useTheme();
  const fg = kind === "primary" ? c.onPrimary : c.ink;
  return (
    <Press onPress={onPress} outer={style} style={[s.button, kind === "quiet" && { backgroundColor: c.sunken }]}>
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Txt v="strong" color={fg}>
        {label}
      </Txt>
    </Press>
  );
}

export type Option<T extends string> = { key: T; label: string };

/** Equal-width switch for two to four short options. */
export function Segmented<T extends string>({
  options,
  value,
  onChange
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <View style={s.segments} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Press
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            outer={{ flex: 1 }}
            style={[s.segment, on && s.segmentOn]}
          >
            <Txt v="label" numberOfLines={1} color={on ? c.ink : c.faint}>
              {o.label}
            </Txt>
          </Press>
        );
      })}
    </View>
  );
}

/** Choices that scroll sideways to the screen edge. */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  bleed = 0
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  bleed?: number;
}) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -bleed, flexGrow: 0 }}
      contentContainerStyle={{ gap: space.sm, paddingHorizontal: bleed }}
      accessibilityRole="radiogroup"
    >
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Press
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[s.chip, on && s.chipOn]}
          >
            <Txt v="label" color={on ? c.onPrimary : c.sub}>
              {o.label}
            </Txt>
          </Press>
        );
      })}
    </ScrollView>
  );
}

export function Stepper({
  label,
  value,
  onLess,
  onMore
}: {
  label: string;
  value: string;
  onLess?: () => void;
  onMore?: () => void;
}) {
  const s = useStyles();
  const { c } = useTheme();
  const { t } = useSettings();
  const button = (icon: IconName, action: string, onPress?: () => void) => (
    <Press
      disabled={!onPress}
      onPress={onPress}
      accessibilityLabel={`${label}: ${action}`}
      style={[s.step, !onPress && { opacity: 0.35 }]}
    >
      <Ionicons name={icon} size={20} color={c.ink} />
    </Press>
  );
  return (
    <View style={s.stepper}>
      <Txt v="body" color={c.sub} style={{ flex: 1, minWidth: 0 }}>
        {label}
      </Txt>
      {button("remove", t.less, onLess)}
      <Txt v="strong" style={s.stepValue} accessibilityLiveRegion="polite">
        {value}
      </Txt>
      {button("add", t.more, onMore)}
    </View>
  );
}

/** Large whole-number money input. Digits are grouped when not being edited. */
export function AmountField({
  label,
  value,
  onChange,
  color,
  background
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  color?: string;
  background?: string;
}) {
  const s = useStyles();
  const { c } = useTheme();
  const { f } = useSettings();
  const [focused, setFocused] = React.useState(false);
  const fg = color ?? c.ink;
  return (
    <View style={[s.amount, { backgroundColor: background ?? c.sunken }]}>
      <TextInput
        accessibilityLabel={label}
        value={focused ? (value ? String(value) : "") : f.int(value)}
        onChangeText={(text) => onChange(Number(text.replace(/\D/g, "").slice(0, 8)))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        returnKeyType="done"
        selectTextOnFocus
        placeholder="0"
        placeholderTextColor={fg}
        selectionColor={fg}
        maxFontSizeMultiplier={1.1}
        style={[s.amountInput, { color: fg }]}
      />
      <Txt v="label" color={fg}>
        {f.unit}
      </Txt>
    </View>
  );
}

export function Sheet({
  open,
  title,
  onClose,
  children
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const s = useStyles();
  const { c } = useTheme();
  const { t } = useSettings();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={s.sheetHolder}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]}
          onPress={onClose}
          accessibilityLabel={t.close}
        />
        <View style={[s.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={s.sheetHead}>
            <Txt v="heading" style={{ flex: 1 }}>
              {title}
            </Txt>
            <Press onPress={onClose} accessibilityLabel={t.close} style={s.step}>
              <Ionicons name="close" size={20} color={c.ink} />
            </Press>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Notice({
  icon,
  title,
  body,
  tone = "price"
}: {
  icon: IconName;
  title?: string;
  body: string;
  tone?: "price" | "plain";
}) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <View style={[s.notice, { backgroundColor: tone === "price" ? c.priceSoft : c.sunken }]}>
      <Ionicons name={icon} size={18} color={tone === "price" ? c.price : c.sub} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <Txt v="strong">{title}</Txt> : null}
        <Txt v="small" color={c.sub}>
          {body}
        </Txt>
      </View>
    </View>
  );
}

export function Skeleton({ height, style }: { height: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const pulse = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    const to = (toValue: number) =>
      Animated.timing(pulse, { toValue, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([to(0.45), to(1)]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Animated.View
      style={[{ height, borderRadius: radius.lg, backgroundColor: c.sunken, opacity: pulse }, style]}
    />
  );
}

const useStyles = makeStyles((c) => ({
  panel: { backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.lg },
  line: { flexDirection: "row", alignItems: "center", gap: space.sm },
  dot: { width: 10, height: 10, borderRadius: 3 },
  button: {
    minHeight: 50,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    backgroundColor: c.primary
  },
  segments: { flexDirection: "row", backgroundColor: c.sunken, borderRadius: radius.md, padding: 3 },
  segment: {
    minHeight: 40,
    paddingHorizontal: 6,
    borderRadius: radius.md - 3,
    alignItems: "center",
    justifyContent: "center"
  },
  segmentOn: { backgroundColor: c.raised },
  chip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: c.sunken
  },
  chipOn: { backgroundColor: c.primary },
  stepper: { flexDirection: "row", alignItems: "center", gap: space.sm },
  step: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.sunken
  },
  stepValue: { minWidth: 64, textAlign: "center" },
  amount: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderRadius: radius.md,
    paddingHorizontal: space.lg
  },
  amountInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    fontFamily: fonts.display,
    fontSize: 32,
    letterSpacing: -0.6
  },
  sheetHolder: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "85%",
    backgroundColor: c.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: space.lg,
    gap: space.lg
  },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: space.md },
  notice: { flexDirection: "row", gap: space.md, padding: space.md, borderRadius: radius.md }
}));
