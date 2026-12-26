import React from "react";
import { Linking, Share, View } from "react-native";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useData } from "../context/DataContext";
import { useSettings } from "../context/SettingsContext";
import { last } from "../lib/stats";
import { makeStyles, radius, space, useTheme } from "../theme";
import { AdSlot } from "../components/AdSlot";
import { Press } from "../components/Press";
import { Screen } from "../components/Screen";
import { Txt } from "../components/Txt";
import { Button, Panel, SectionTitle, Segmented, Sheet, type IconName } from "../components/ui";

const STORE_URL = "https://play.google.com/store/apps/details?id=com.phoenixkola.kostojeteseshqiperi";
const PRIVACY_URL = "https://github.com/PhoenixKola/salary-costofliving/blob/main/privacy-policy.md";
const CPI_URL = "https://www.instat.gov.al/en/themes/prices/consumer-price-index/";
const WAGE_URL = "https://www.instat.gov.al/en/themes/labour-market-and-education/wages/";

function Row({ icon, label, value, onPress }: { icon: IconName; label: string; value?: string; onPress: () => void }) {
  const { c } = useTheme();
  const s = useStyles();
  return (
    <Press onPress={onPress} style={s.row} accessibilityLabel={value ? `${label}, ${value}` : label}>
      <Ionicons name={icon} size={20} color={c.pay} />
      <Txt style={{ flex: 1 }}>{label}</Txt>
      {value ? (
        <Txt v="small" color={c.faint}>
          {value}
        </Txt>
      ) : null}
      <Ionicons name="chevron-forward" size={16} color={c.faint} />
    </Press>
  );
}

export function SettingsScreen() {
  const { lang, themeMode, t, f, update, clearPersonal, profile, scenarios } = useSettings();
  const { eco } = useData();
  const { c } = useTheme();
  const nav = useNavigation();
  const s = useStyles();
  const [confirming, setConfirming] = React.useState(false);
  const open = (url: string) => () => Linking.openURL(url).catch(() => {});
  const cpiAt = last(eco?.cpi ?? []);
  const wageAt = last(eco?.wage ?? []);

  return (
    <Screen
      title={t.settings}
      needsData={false}
      left={
        <Press onPress={() => nav.goBack()} accessibilityLabel={t.back} style={s.back}>
          <Ionicons name="arrow-back" size={21} color={c.ink} />
        </Press>
      }
    >
      <Panel>
        <SectionTitle title={t.language} />
        <Segmented
          value={lang}
          onChange={(v) => update({ lang: v })}
          options={[
            { key: "sq", label: "Shqip" },
            { key: "en", label: "English" }
          ]}
        />
        <SectionTitle title={t.appearance} />
        <Segmented
          value={themeMode}
          onChange={(v) => update({ themeMode: v })}
          options={[
            { key: "system", label: t.themeSystem },
            { key: "light", label: t.themeLight },
            { key: "dark", label: t.themeDark }
          ]}
        />
      </Panel>

      <Panel style={{ gap: space.xs }}>
        <SectionTitle title={t.sources} />
        <Row
          icon="pricetags-outline"
          label={`${t.srcCpi}: INSTAT`}
          value={cpiAt ? f.period(cpiAt.t) : undefined}
          onPress={open(CPI_URL)}
        />
        <Row
          icon="cash-outline"
          label={`${t.srcWage}: INSTAT`}
          value={wageAt ? f.period(wageAt.t) : undefined}
          onPress={open(WAGE_URL)}
        />
        {eco?.housing ? (
          <Row
            icon="home-outline"
            label={`${t.srcHousing}: ${eco.housing.source}`}
            value={f.day(eco.housing.asOf)}
            onPress={open(eco.housing.url)}
          />
        ) : null}
      </Panel>

      <Panel style={{ gap: space.xs }}>
        <SectionTitle title={t.about} />
        <Row
          icon="share-social-outline"
          label={t.shareApp}
          onPress={() => Share.share({ message: `${t.shareMessage} ${STORE_URL}` }).catch(() => {})}
        />
        <Row icon="star-outline" label={t.rateApp} onPress={open(STORE_URL)} />
        <Row icon="shield-checkmark-outline" label={t.privacy} onPress={open(PRIVACY_URL)} />
        {profile || scenarios.length ? (
          <Row icon="trash-outline" label={t.clearData} onPress={() => setConfirming(true)} />
        ) : null}
      </Panel>

      <Txt v="small" color={c.faint} style={{ textAlign: "center" }}>
        {t.version} {Constants.expoConfig?.version}
      </Txt>
      <AdSlot />

      <Sheet open={confirming} title={t.clearData} onClose={() => setConfirming(false)}>
        <Txt color={c.sub}>{t.clearConfirm}</Txt>
        <View style={{ flexDirection: "row", gap: space.sm }}>
          <Button kind="quiet" label={t.cancel} onPress={() => setConfirming(false)} style={{ flex: 1 }} />
          <Button
            label={t.remove}
            onPress={() => {
              clearPersonal();
              setConfirming(false);
            }}
            style={{ flex: 1 }}
          />
        </View>
      </Sheet>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.surface
  },
  row: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: space.md }
}));
