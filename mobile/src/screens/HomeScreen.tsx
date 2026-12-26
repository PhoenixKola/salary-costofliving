import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import type { Tabs } from "../navigation/RootNavigator";
import { useData, type Economy } from "../context/DataContext";
import { useSettings } from "../context/SettingsContext";
import { useNetPay } from "../context/useNetPay";
import { raiseCheck } from "../lib/stats";
import { grossFromNet } from "../lib/tax";
import { homeCost } from "../lib/housing";
import { makeStyles, note, radius, space, useTheme } from "../theme";
import { BarList } from "../components/Bars";
import { CountUp } from "../components/CountUp";
import { NoteFacts, NotePanel } from "../components/NotePanel";
import { Press } from "../components/Press";
import { Screen } from "../components/Screen";
import { Txt } from "../components/Txt";
import { Button, Panel, SectionTitle } from "../components/ui";

type Nav = BottomTabNavigationProp<Tabs>;

function PersonalHero({ eco }: { eco: Economy }) {
  const { profile, t, f } = useSettings();
  const { net } = useNetPay();
  const nav = useNavigation<Nav>();
  const check = profile ? raiseCheck(net, profile.since, eco.cpi) : null;
  if (!profile || !check) return <CountryHero eco={eco} />;

  const when = f.period(profile.since);
  const flat = Math.abs(check.power) < 0.05;
  const message = flat
    ? t.heroEven
    : check.power < 0
      ? t.heroBehind(f.money(check.worth), when)
      : t.heroAhead(when);

  return (
    <Press onPress={() => nav.navigate("Pay")}>
      <NotePanel>
        <Txt v="label" color={note.sub}>
          {t.heroYou}
        </Txt>
        <CountUp
          v="hero"
          color={flat ? note.ink : check.power < 0 ? note.price : note.pay}
          value={check.power}
          format={(n) => f.signedPct(n)}
          style={{ marginTop: space.xs }}
        />
        <Txt v="label" color={note.sub}>
          {t.heroSince(when)}
        </Txt>
        <Txt color={note.ink} style={{ marginTop: space.lg, maxWidth: 420 }}>
          {message}
        </Txt>
        {check.power < 0 && !flat ? (
          <NoteFacts
            facts={[
              { label: t.heroNeed, value: f.money(check.needed) },
              { label: t.heroNeedGross, value: f.money(grossFromNet(check.needed)) }
            ]}
          />
        ) : null}
      </NotePanel>
    </Press>
  );
}

function CountryHero({ eco }: { eco: Economy }) {
  const { t, f } = useSettings();
  const nav = useNavigation<Nav>();
  const power = eco.realYoy ?? 0;
  return (
    <NotePanel>
      <Txt v="label" color={note.sub}>
        {t.heroCountry}
      </Txt>
      <CountUp
        v="hero"
        color={power < 0 ? note.price : note.pay}
        value={power}
        format={(n) => f.signedPct(n)}
        style={{ marginTop: space.xs }}
      />
      <Txt v="label" color={note.sub}>
        {t.heroCountrySince}
      </Txt>
      <Txt color={note.ink} style={{ marginTop: space.lg, marginBottom: space.lg, maxWidth: 420 }}>
        {power < 0 ? t.heroCountryDown : t.heroCountryUp}
      </Txt>
      <Press
        onPress={() => nav.navigate("Pay")}
        style={{
          minHeight: 50,
          borderRadius: radius.md,
          backgroundColor: note.ink,
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <Txt v="strong" color={note.bg}>
          {t.addSalary}
        </Txt>
      </Press>
    </NotePanel>
  );
}

function Fact({ label, value, detail, color }: { label: string; value: string; detail: string; color?: string }) {
  const { c } = useTheme();
  const s = useStyles();
  return (
    <View style={s.fact} accessible accessibilityLabel={`${label}: ${value}, ${detail}`}>
      <Txt v="small" color={c.sub}>
        {label}
      </Txt>
      <Txt v="heading" color={color} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
      <Txt v="small" color={c.faint}>
        {detail}
      </Txt>
    </View>
  );
}

function Today({ eco }: { eco: Economy }) {
  const { t, f } = useSettings();
  const { c } = useTheme();
  const s = useStyles();
  const { average, median, minimum } = eco.gross;
  return (
    <Panel>
      <SectionTitle title={t.today} />
      <View style={s.facts}>
        {eco.inflationNow ? (
          <Fact
            label={t.inflation}
            value={f.pct(eco.inflationNow.v)}
            detail={f.period(eco.inflationNow.t)}
            color={c.price}
          />
        ) : null}
        {average ? (
          <Fact
            label={t.averageWage}
            value={f.money(average)}
            detail={eco.wageYoy !== null ? `${f.signedPct(eco.wageYoy)} ${t.yearly}` : t.gross}
            color={c.pay}
          />
        ) : null}
        {median ? <Fact label={t.medianWage} value={f.money(median)} detail={t.medianHint} /> : null}
        {minimum ? <Fact label={t.minimumWage} value={f.money(minimum)} detail={t.gross} /> : null}
      </View>
    </Panel>
  );
}

export function HomeScreen() {
  const { t, f } = useSettings();
  const { eco } = useData();
  const { net, mine } = useNetPay();
  const { c } = useTheme();
  const nav = useNavigation<Nav>();
  const s = useStyles();

  const movers = [...(eco?.divisions ?? [])]
    .filter((d) => (d.yoy ?? 0) > 0)
    .sort((a, b) => (b.yoy ?? 0) - (a.yoy ?? 0))
    .slice(0, 4);
  const tirana = eco?.housing?.cities.find((p) => p.id === "tirane");
  const m2 = tirana && eco?.housing && net > 0 ? homeCost(tirana.sale, eco.housing.eurAll, 1, net) : null;

  return (
    <Screen
      title={t.appName}
      right={
        <Press onPress={() => nav.navigate("Settings")} accessibilityLabel={t.settings} style={s.gear}>
          <Ionicons name="settings-outline" size={21} color={c.ink} />
        </Press>
      }
    >
      {eco ? (
        <>
          <PersonalHero eco={eco} />
          <Today eco={eco} />
          {m2 ? (
            <Press onPress={() => nav.navigate("Homes")}>
              <Panel style={s.m2}>
                <View style={s.tile}>
                  <Txt v="heading" color={c.pay}>
                    m²
                  </Txt>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt v="small" color={c.sub}>
                    {t.m2Title}
                  </Txt>
                  <Txt v="heading">{f.money(m2.perM2)}</Txt>
                  <Txt v="small" color={c.sub}>
                    {t.m2Body(f.fixed(m2.monthsPerM2, 1), mine)}
                  </Txt>
                </View>
                <Ionicons name="chevron-forward" size={20} color={c.faint} />
              </Panel>
            </Press>
          ) : null}
          {movers.length ? (
            <Panel>
              <SectionTitle title={t.moversTitle} sub={t.moversSub} />
              <BarList
                bars={movers.map((d) => ({
                  key: d.code,
                  label: t.divisions[d.code],
                  value: d.yoy ?? 0,
                  text: f.signedPct(d.yoy ?? 0),
                  color: c.price
                }))}
              />
              <Button kind="quiet" label={t.allPrices} onPress={() => nav.navigate("Prices")} />
            </Panel>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  gear: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.surface
  },
  facts: { flexDirection: "row", flexWrap: "wrap", rowGap: space.lg, columnGap: space.lg },
  fact: { flexGrow: 1, flexBasis: "42%", gap: 1 },
  m2: { flexDirection: "row", alignItems: "center" },
  tile: {
    width: 64,
    height: 64,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.paySoft
  }
}));
