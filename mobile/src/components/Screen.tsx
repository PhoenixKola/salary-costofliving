import React from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useData } from "../context/DataContext";
import { useSettings } from "../context/SettingsContext";
import { space, useTheme } from "../theme";
import { Button, Notice, Skeleton } from "./ui";
import { Txt } from "./Txt";

type Props = {
  title: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  /** Replaces the content while there are no figures to show. */
  needsData?: boolean;
};

export function Screen({ title, left, right, children, needsData = true }: Props) {
  const { c } = useTheme();
  const { t } = useSettings();
  const { eco, failed, offline, refreshing, refresh } = useData();
  const insets = useSafeAreaInsets();

  let body = children;
  if (needsData && !eco) {
    body = failed ? (
      <View style={{ alignItems: "center", gap: space.sm, paddingVertical: 80 }}>
        <Ionicons name="cloud-offline-outline" size={36} color={c.faint} />
        <Txt v="heading">{t.couldNotLoad}</Txt>
        <Txt color={c.sub}>{t.checkConnection}</Txt>
        <Button label={t.tryAgain} icon="refresh" onPress={refresh} style={{ marginTop: space.md }} />
      </View>
    ) : (
      <>
        <Skeleton height={270} />
        <Skeleton height={190} />
        <Skeleton height={150} />
      </>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + space.md,
        paddingHorizontal: space.lg,
        paddingBottom: space.xxl,
        gap: space.md,
        width: "100%",
        maxWidth: 640,
        alignSelf: "center"
      }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={
        needsData ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={c.pay}
            colors={[c.pay]}
            progressBackgroundColor={c.surface}
          />
        ) : undefined
      }
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 44 }}>
        {left}
        <Txt v="title" style={{ flex: 1 }}>
          {title}
        </Txt>
        {right}
      </View>
      {needsData && offline ? <Notice icon="cloud-offline-outline" body={t.offline} tone="plain" /> : null}
      {body}
    </ScrollView>
  );
}
