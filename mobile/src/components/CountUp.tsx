import React from "react";
import { Animated, Easing } from "react-native";
import { Txt } from "./Txt";
import { useReducedMotion } from "./useReducedMotion";

type Props = Omit<React.ComponentProps<typeof Txt>, "children"> & {
  value: number;
  format: (n: number) => string;
};

/** Text that rolls from its previous value to the next one. */
export function CountUp({ value, format, ...rest }: Props) {
  const [shown, setShown] = React.useState(value);
  const shownRef = React.useRef(value);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const from = shownRef.current;
    if (from === value) return;
    if (reduced) {
      shownRef.current = value;
      setShown(value);
      return;
    }
    const anim = new Animated.Value(0);
    anim.addListener(({ value: p }) => {
      shownRef.current = from + (value - from) * p;
      setShown(shownRef.current);
    });
    Animated.timing(anim, {
      toValue: 1,
      duration: 450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false
    }).start();
    return () => {
      anim.stopAnimation();
      anim.removeAllListeners();
    };
  }, [value, reduced]);

  return (
    <Txt accessibilityLabel={format(value)} {...rest}>
      {format(shown)}
    </Txt>
  );
}
