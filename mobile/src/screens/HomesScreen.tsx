import React from "react";
import { Linking, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useData } from "../context/DataContext";
import { useSettings } from "../context/SettingsContext";
import { useNetPay } from "../context/useNetPay";
import { homeCost, loanPayment } from "../lib/housing";
import type { Housing, HousingPlace } from "../types";
import { makeStyles, note, radius, space, useTheme } from "../theme";
import { BarList } from "../components/Bars";
import { CountUp } from "../components/CountUp";
import { NoteFacts, NotePanel } from "../components/NotePanel";
import { Press } from "../components/Press";
import { Screen } from "../components/Screen";
import { Txt } from "../components/Txt";
import { Chips, Line, Notice, Panel, SectionTitle, Sheet, Stepper } from "../components/ui";

const WHOLE_CITY = "all";

/** One tile per square metre. Filled tiles are what a year of pay buys. */
function FloorTiles({ size, bought }: { size: number; bought: number }) {
  const { c } = useTheme();
  const s = useStyles();
  return (
    <View style={s.tiles}>
      {Array.from({ length: size }, (_, i) => {
        const fill = Math.max(0, Math.min(1, bought - i));
        return (
          <View key={i} style={s.tile}>
            <View style={{ width: `${fill * 100}%`, height: "100%", backgroundColor: c.pay }} />
          </View>
        );
      })}
    </View>
  );
}

function Calculator({ housing }: { housing: Housing }) {
  const { t, f } = useSettings();
  const { c } = useTheme();
  const { net, mine } = useNetPay();
  const s = useStyles();
  const cityName = (p: HousingPlace) => (p.id === "tirane" ? t.cities.Tirana : p.name);
  const [cityId, setCityId] = React.useState(housing.cities[0].id);
  const [zoneId, setZoneId] = React.useState(WHOLE_CITY);
  const [zonesOpen, setZonesOpen] = React.useState(false);
  const [size, setSize] = React.useState(70);
  const [deposit, setDeposit] = React.useState(20);
  const [years, setYears] = React.useState(25);
  const [rate, setRate] = React.useState(4);

  const city = housing.cities.find((p) => p.id === cityId) ?? housing.cities[0];
  const zone = city.id === "tirane" ? housing.zones.find((z) => z.id === zoneId) : undefined;
  const place = zone ?? city;
  const cost = homeCost(place.sale, housing.eurAll, size, net);
  const monthly = loanPayment(cost.total * (1 - deposit / 100), rate, years);
  const rent = place.rent === null ? null : place.rent * housing.eurAll * size;
  const share = (amount: number) => f.pct((amount / net) * 100, 0);

  const pickZone = (id: string) => {
    setZoneId(id);
    setZonesOpen(false);
  };

  return (
    <>
      <Chips
        bleed={space.lg}
        value={city.id}
        onChange={(id) => {
          setCityId(id);
          setZoneId(WHOLE_CITY);
        }}
        options={housing.cities.map((p) => ({ key: p.id, label: cityName(p) }))}
      />

      <NotePanel>
        <Txt v="label" color={note.sub}>
          {zone?.name ?? cityName(city)}, {t.priceM2}
        </Txt>
        <CountUp
          v="figure"
          style={{ fontSize: 44, lineHeight: 52 }}
          color={note.price}
          value={cost.perM2}
          format={f.money}
          numberOfLines={1}
          adjustsFontSizeToFit
        />
        <Txt v="label" color={note.sub}>
          {f.euro(place.sale)}
        </Txt>
        <NoteFacts
          facts={[
            { label: `${t.homePrice}, ${size} m²`, value: f.millions(cost.total), detail: f.euro(place.sale * size) },
            {
              label: t.homeTime,
              value: t.homeYears(f.fixed(cost.years, 1)),
              detail: mine ? t.homeYearsMine : t.homeYearsAvg
            }
          ]}
        />
      </NotePanel>

      <Panel>
        {city.id === "tirane" && housing.zones.length ? (
          <Press onPress={() => setZonesOpen(true)} style={s.picker}>
            <Txt color={c.sub} style={{ flex: 1 }}>
              {t.zone}
            </Txt>
            <Txt v="strong" numberOfLines={1} style={{ flexShrink: 1 }}>
              {zone?.name ?? t.wholeCity}
            </Txt>
            <Ionicons name="chevron-down" size={18} color={c.sub} />
          </Press>
        ) : null}
        <Stepper
          label={t.size}
          value={`${size} m²`}
          onLess={size > 30 ? () => setSize(size - 5) : undefined}
          onMore={size < 150 ? () => setSize(size + 5) : undefined}
        />
        <View style={s.rule} />
        <SectionTitle
          title={t.tilesTitle}
          sub={cost.m2PerYear >= size ? t.tilesFull : t.tilesBody(f.fixed(cost.m2PerYear, 1), String(size))}
        />
        <FloorTiles size={size} bought={cost.m2PerYear} />
      </Panel>

      <Panel>
        <SectionTitle title={t.loanTitle} />
        <View style={{ gap: space.sm }}>
          <Stepper
            label={t.deposit}
            value={f.pct(deposit, 0)}
            onLess={deposit > 0 ? () => setDeposit(deposit - 5) : undefined}
            onMore={deposit < 80 ? () => setDeposit(deposit + 5) : undefined}
          />
          <Stepper
            label={t.loanYears}
            value={`${years} ${t.yearsUnit}`}
            onLess={years > 5 ? () => setYears(years - 5) : undefined}
            onMore={years < 35 ? () => setYears(years + 5) : undefined}
          />
          <Stepper
            label={t.rate}
            value={f.pct(rate)}
            onLess={rate > 0.5 ? () => setRate(rate - 0.5) : undefined}
            onMore={rate < 12 ? () => setRate(rate + 0.5) : undefined}
          />
        </View>
        <View style={s.rule} />
        <View style={{ gap: 2 }}>
          <Line label={t.loanPayment} value={f.money(monthly)} color={c.price} strong />
          <Txt v="small" color={c.faint}>
            {t.loanShare(share(monthly))}
          </Txt>
        </View>
        <View style={{ gap: 2 }}>
          <Line label={t.rentInstead} value={rent === null ? "–" : f.money(rent)} strong />
          <Txt v="small" color={c.faint}>
            {rent === null ? t.rentUnknown : t.loanShare(share(rent))}
          </Txt>
        </View>
      </Panel>

      <Panel>
        <SectionTitle title={t.citiesTitle} sub={t.citiesSub} />
        <BarList
          bars={[...housing.cities]
            .sort((a, b) => b.sale - a.sale)
            .map((p) => ({
              key: p.id,
              label: cityName(p),
              value: p.sale,
              text: f.euro(p.sale),
              strong: p.id === city.id,
              color: p.id === city.id ? c.price : c.faint
            }))}
        />
      </Panel>

      <Sheet open={zonesOpen} title={t.chooseZone} onClose={() => setZonesOpen(false)}>
        <ScrollView style={{ flexGrow: 0 }}>
          {[{ id: WHOLE_CITY, name: t.wholeCity, sale: city.sale }, ...housing.zones].map((z) => {
            const on = z.id === (zone?.id ?? WHOLE_CITY);
            return (
              <Press
                key={z.id}
                onPress={() => pickZone(z.id)}
                accessibilityState={{ selected: on }}
                style={[s.zoneRow, on && { backgroundColor: c.paySoft }]}
              >
                <Txt v={on ? "strong" : "body"} style={{ flex: 1 }}>
                  {z.name}
                </Txt>
                <Txt v="strong" color={c.sub}>
                  {f.euro(z.sale)}
                </Txt>
              </Press>
            );
          })}
        </ScrollView>
      </Sheet>

      <View style={{ gap: space.xs }}>
        <Txt v="small" color={c.faint}>
          {t.housingNote(f.day(housing.asOf), f.int(place.n), f.fixed(housing.eurAll, 2))}
        </Txt>
        <Txt
          v="label"
          color={c.pay}
          accessibilityRole="link"
          onPress={() => Linking.openURL(housing.url)}
          style={{ paddingVertical: space.md }}
        >
          {t.housingCredit}
        </Txt>
      </View>
    </>
  );
}

export function HomesScreen() {
  const { t } = useSettings();
  const { eco } = useData();
  const housing = eco?.housing;
  return (
    <Screen title={t.homesTitle}>
      {housing?.cities.length ? (
        <Calculator housing={housing} />
      ) : (
        <Notice icon="home-outline" body={t.noHousing} tone="plain" />
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  picker: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: c.sunken
  },
  rule: { height: 1, backgroundColor: c.line },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 3 },
  tile: { width: 26, height: 26, borderRadius: 3, overflow: "hidden", backgroundColor: c.sunken },
  zoneRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.md,
    borderRadius: radius.md
  }
}));
