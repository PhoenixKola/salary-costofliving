import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { note, radius, space } from "../theme";
import { Guilloche } from "./Guilloche";
import { Txt } from "./Txt";

/** The engraved green panel that holds each screen's main answer. */
export function NotePanel({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.panel, style]}>
      <View style={styles.art} pointerEvents="none">
        <Guilloche size={340} />
      </View>
      {children}
    </View>
  );
}

export type NoteFact = { label: string; value: string; detail?: string };

/** Supporting figures inside a NotePanel. They stack when space runs out. */
export function NoteFacts({ facts }: { facts: NoteFact[] }) {
  return (
    <View style={styles.facts}>
      {facts.map((x) => (
        <View key={x.label} style={styles.fact}>
          <Txt v="small" color={note.sub}>
            {x.label}
          </Txt>
          <Txt v="heading" color={note.ink} numberOfLines={1} adjustsFontSizeToFit>
            {x.value}
          </Txt>
          {x.detail ? (
            <Txt v="small" color={note.sub}>
              {x.detail}
            </Txt>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: note.bg,
    borderRadius: radius.lg,
    padding: space.xl - 4,
    overflow: "hidden"
  },
  facts: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.md,
    marginTop: space.lg,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: "#24544A"
  },
  fact: { flexGrow: 1, flexBasis: 125 },
  art: { position: "absolute", top: -130, right: -150, opacity: 0.75 }
});
