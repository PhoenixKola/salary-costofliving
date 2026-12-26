import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useData } from "../context/DataContext";
import { useSettings } from "../context/SettingsContext";
import { useNetPay } from "../context/useNetPay";
import { calcBudget, FLAT_PRICES, HOME_SIZE, HOUSING_ID } from "../lib/budget";
import type { BudgetScenario, City, Household, Lifestyle } from "../types";
import { makeStyles, note, radius, space, useTheme } from "../theme";
import { StackBar } from "../components/Bars";
import { CountUp } from "../components/CountUp";
import { NoteFacts, NotePanel } from "../components/NotePanel";
import { Press } from "../components/Press";
import { Screen } from "../components/Screen";
import { Txt } from "../components/Txt";
import { AmountField, Button, Chips, Line, Panel, SectionTitle, Segmented, Stepper } from "../components/ui";

const CITIES: City[] = ["Tirana", "Durres", "Vlore", "Shkoder", "Other"];
const LIFESTYLES: Lifestyle[] = ["Basic", "Normal", "Comfort"];
const MAX_SAVED = 6;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      <Txt v="label" color={c.sub}>
        {label}
      </Txt>
      {children}
    </View>
  );
}

export function BudgetScreen() {
  const { t, f, budget, scenarios, update } = useSettings();
  const { eco } = useData();
  const { net, mine } = useNetPay();
  const { c } = useTheme();
  const s = useStyles();

  const set = (patch: Partial<BudgetScenario>) => update({ budget: { ...budget, ...patch } });
  const { categories, total } = calcBudget(budget, eco?.priceLevels ?? FLAT_PRICES);
  const earners = budget.earners ?? 1;
  const income = net * earners;
  const left = income - total;

  const size = HOME_SIZE[budget.household];
  const local = eco?.housing?.cities.find((p) => p.id === HOUSING_ID[budget.city]);
  const typical = local?.rent && eco?.housing ? Math.round((local.rent * eco.housing.eurAll * size) / 1000) * 1000 : null;

  const save = () => {
    const scenario = { ...budget, id: String(Date.now()), total };
    update({ scenarios: [scenario, ...scenarios].slice(0, MAX_SAVED) });
  };

  return (
    <Screen title={t.budgetTitle}>
      <NotePanel>
        <Txt v="label" color={note.sub}>
          {left >= 0 ? t.leftOver : t.shortBy}
        </Txt>
        <CountUp
          v="figure"
          style={{ fontSize: 44, lineHeight: 52 }}
          color={left >= 0 ? note.pay : note.price}
          value={Math.abs(left)}
          format={f.money}
          numberOfLines={1}
          adjustsFontSizeToFit
        />
        <NoteFacts
          facts={[
            { label: t.budgetIn, value: f.money(income) },
            { label: t.budgetOut, value: f.money(total) }
          ]}
        />
        {mine ? null : (
          <Txt v="small" color={note.sub} style={{ marginTop: space.md }}>
            {t.usingAverage}
          </Txt>
        )}
      </NotePanel>

      <Panel>
        <SectionTitle title={t.whereItGoes} />
        <StackBar parts={categories.map((x) => ({ key: x.key, value: x.amount, color: c.spend[x.key] }))} />
        <View style={{ gap: space.md }}>
          {categories.map((x) => (
            <Line key={x.key} dot={c.spend[x.key]} label={t.spend[x.key]} value={f.money(x.amount)} />
          ))}
        </View>
      </Panel>

      <Panel>
        <Field label={t.city}>
          <Chips
            bleed={space.lg}
            value={budget.city}
            onChange={(city) => set({ city })}
            options={CITIES.map((key) => ({ key, label: t.cities[key] }))}
          />
        </Field>
        <Field label={t.lifestyle}>
          <Segmented
            value={budget.lifestyle}
            onChange={(lifestyle) => set({ lifestyle })}
            options={LIFESTYLES.map((key) => ({ key, label: t.lifestyles[key] }))}
          />
        </Field>
        <View style={{ gap: space.sm }}>
          <Stepper
            label={t.household}
            value={String(budget.household)}
            onLess={budget.household > 1 ? () => set({ household: (budget.household - 1) as Household }) : undefined}
            onMore={budget.household < 4 ? () => set({ household: (budget.household + 1) as Household }) : undefined}
          />
          <Stepper
            label={t.earners}
            value={String(earners)}
            onLess={earners > 1 ? () => set({ earners: 1 }) : undefined}
            onMore={earners < 2 ? () => set({ earners: 2 }) : undefined}
          />
        </View>
        <Field label={t.rent}>
          <AmountField label={t.rent} value={budget.rent} onChange={(rent) => set({ rent })} />
          <View style={s.quick}>
            {typical !== null ? (
              <Press onPress={() => set({ rent: typical })} style={s.quickChip}>
                <Txt v="label">{t.typicalRent(f.money(typical), size)}</Txt>
              </Press>
            ) : null}
            <Press onPress={() => set({ rent: 0 })} style={s.quickChip}>
              <Txt v="label">{t.noRent}</Txt>
            </Press>
          </View>
        </Field>
        <Button label={t.saveScenario} icon="bookmark-outline" onPress={save} />
      </Panel>

      {scenarios.length ? (
        <Panel>
          <SectionTitle title={t.savedTitle} />
          {scenarios.map((x) => {
            const name = `${t.cities[x.city]}, ${t.lifestyles[x.lifestyle].toLowerCase()}`;
            return (
              <View key={x.id} style={s.saved}>
                <Press
                  outer={{ flex: 1 }}
                  accessibilityLabel={`${t.open}: ${name}`}
                  onPress={() => {
                    const { id: _id, total: _total, ...rest } = x;
                    update({ budget: { ...rest, earners: rest.earners ?? 1 } });
                  }}
                  style={s.savedMain}
                >
                  <View style={{ flex: 1 }}>
                    <Txt v="strong">{name}</Txt>
                    <Txt v="small" color={c.faint}>
                      {t.people(x.household)}, {x.rent ? `${t.rent.toLowerCase()} ${f.money(x.rent)}` : t.noRent.toLowerCase()}
                    </Txt>
                  </View>
                  <Txt v="strong">{f.money(x.total)}</Txt>
                </Press>
                <Press
                  accessibilityLabel={`${t.remove}: ${name}`}
                  onPress={() => update({ scenarios: scenarios.filter((y) => y.id !== x.id) })}
                  style={s.remove}
                >
                  <Ionicons name="trash-outline" size={18} color={c.faint} />
                </Press>
              </View>
            );
          })}
        </Panel>
      ) : null}

      <Txt v="small" color={c.faint}>
        {t.budgetNote}
      </Txt>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  quick: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  quickChip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: c.sunken
  },
  saved: { flexDirection: "row", alignItems: "center", gap: space.xs },
  savedMain: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 48 },
  remove: { width: 44, height: 44, alignItems: "center", justifyContent: "center" }
}));
