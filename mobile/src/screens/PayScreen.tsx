import React from "react";
import { Keyboard, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useData, type Economy } from "../context/DataContext";
import { useSettings } from "../context/SettingsContext";
import { last, raiseCheck } from "../lib/stats";
import { bandTrap, grossFromNet, PAYROLL_YEAR, payslip } from "../lib/tax";
import { makeStyles, note, radius, space, useTheme } from "../theme";
import { BarList, StackBar, type Bar } from "../components/Bars";
import { CountUp } from "../components/CountUp";
import { NotePanel } from "../components/NotePanel";
import { Press } from "../components/Press";
import { Screen } from "../components/Screen";
import { Txt } from "../components/Txt";
import { AmountField, Button, Chips, Line, Notice, Panel, SectionTitle, Sheet } from "../components/ui";

type Mode = "gross" | "net";

/** Month label a year before the newest price data. */
function defaultSince(eco: Economy | null): string {
  const end = last(eco?.cpi ?? [])?.t ?? "01-26";
  const [m, y] = end.split("-");
  return `${m}-${String(Number(y) - 1).padStart(2, "0")}`;
}

function MonthPicker({
  value,
  onChange,
  onClose,
  open
}: {
  value: string;
  onChange: (t: string) => void;
  onClose: () => void;
  open: boolean;
}) {
  const { t, f } = useSettings();
  const { eco } = useData();
  const { c } = useTheme();
  const s = useStyles();
  const [year, setYear] = React.useState(value.slice(3));
  const available = new Set(eco?.cpi.map((p) => p.t));
  const years = [...new Set(eco?.cpi.map((p) => p.t.slice(3)))].reverse();
  return (
    <Sheet open={open} title={t.raisePick} onClose={onClose}>
      <Chips
        bleed={space.lg}
        value={year}
        onChange={setYear}
        options={years.map((y) => ({ key: y, label: `20${y}` }))}
      />
      <View style={s.months}>
        {f.months.map((name, i) => {
          const key = `${String(i + 1).padStart(2, "0")}-${year}`;
          const on = key === value;
          const enabled = available.has(key);
          return (
            <Press
              key={name}
              disabled={!enabled}
              accessibilityState={{ selected: on, disabled: !enabled }}
              outer={s.monthOuter}
              style={[s.month, on && { backgroundColor: c.primary }, !enabled && { opacity: 0.35 }]}
              onPress={() => {
                onChange(key);
                onClose();
              }}
            >
              <Txt v="strong" color={on ? c.onPrimary : c.ink}>
                {name}
              </Txt>
            </Press>
          );
        })}
      </View>
    </Sheet>
  );
}

export function PayScreen() {
  const { t, f, profile, update } = useSettings();
  const { eco } = useData();
  const { c } = useTheme();
  const s = useStyles();
  const [mode, setMode] = React.useState<Mode>("gross");
  const [draft, setDraft] = React.useState<number | null>(null);
  const [draftSince, setDraftSince] = React.useState<string | null>(null);
  const [picking, setPicking] = React.useState(false);

  const savedGross = profile?.gross ?? Math.round((eco?.gross.average ?? 80000) / 1000) * 1000;
  const gross = draft === null ? savedGross : mode === "gross" ? draft : grossFromNet(draft);
  const slip = payslip(gross);
  const amount = draft ?? (mode === "gross" ? savedGross : Math.round(slip.net));
  const since = draftSince ?? profile?.since ?? defaultSince(eco);
  const trap = bandTrap(gross);
  const check = eco ? raiseCheck(slip.net, since, eco.cpi) : null;
  const changed = !profile || profile.gross !== gross || profile.since !== since;

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setDraft(Math.round(next === "gross" ? gross : slip.net));
  };
  const save = () => {
    Keyboard.dismiss();
    update({ profile: { gross, since } });
    setDraft(null);
    setDraftSince(null);
  };

  const ladder: Bar[] = [
    { key: "minimum", label: t.minimumWage, value: eco?.gross.minimum },
    { key: "median", label: t.medianWage, value: eco?.gross.median, hint: t.medianHint },
    { key: "private", label: t.privateWage, value: eco?.gross.private },
    { key: "average", label: t.averageWage, value: eco?.gross.average },
    { key: "public", label: t.publicWage, value: eco?.gross.public },
    { key: "you", label: t.you, value: gross }
  ]
    .filter((r): r is typeof r & { value: number } => typeof r.value === "number")
    .sort((a, b) => b.value - a.value)
    .map((r) => ({
      ...r,
      text: f.money(r.value),
      strong: r.key === "you",
      color: r.key === "you" ? c.pay : c.faint
    }));

  return (
    <Screen title={t.payTitle}>
      <NotePanel>
        <View style={{ gap: space.md }}>
          <View style={s.askRow}>
            <Txt v="label" color={note.sub} style={{ flex: 1 }}>
              {t.payAsk}
            </Txt>
            {(["gross", "net"] as const).map((m) => (
              <Press
                key={m}
                onPress={() => switchMode(m)}
                accessibilityRole="radio"
                accessibilityState={{ checked: mode === m }}
                style={[s.mode, mode === m && { backgroundColor: note.ink }]}
              >
                <Txt v="label" color={mode === m ? note.bg : note.ink}>
                  {m === "gross" ? t.gross : t.net}
                </Txt>
              </Press>
            ))}
          </View>
          <AmountField label={t.payAsk} value={amount} onChange={setDraft} color={note.ink} background={note.well} />
          <View>
            <Txt v="label" color={note.sub}>
              {mode === "gross" ? t.takeHome : t.grossIs}
            </Txt>
            <CountUp
              v="figure"
              color={note.pay}
              value={mode === "gross" ? slip.net : gross}
              format={f.money}
              numberOfLines={1}
              adjustsFontSizeToFit
            />
          </View>
        </View>
      </NotePanel>

      {trap ? (
        <Notice
          icon="alert-circle"
          title={t.trapTitle}
          body={t.trapBody(f.money(trap.edge), f.money(trap.loss), f.money(trap.escape))}
        />
      ) : null}

      <Panel>
        <StackBar
          parts={[
            { key: "net", value: slip.net, color: c.pay },
            { key: "ins", value: slip.social + slip.health, color: c.spend.utilities },
            { key: "tax", value: slip.tax, color: c.price }
          ]}
        />
        <View style={{ gap: space.md }}>
          <Line dot={c.pay} label={t.takeHome} value={f.money(slip.net)} strong />
          <Line dot={c.spend.utilities} label={t.socialIns} value={f.money(slip.social)} />
          <Line dot={c.spend.utilities} label={t.healthIns} value={f.money(slip.health)} />
          <Line dot={c.price} label={t.incomeTax} value={f.money(slip.tax)} />
        </View>
        <View style={s.rule} />
        <Line label={t.employerCost} value={f.money(slip.employerCost)} />
        {changed && gross > 0 ? (
          <Button label={t.saveSalary} onPress={save} />
        ) : profile ? (
          <View style={s.saved}>
            <Ionicons name="checkmark-circle" size={18} color={c.pay} />
            <Txt v="label" color={c.pay}>
              {t.salarySaved}
            </Txt>
          </View>
        ) : null}
      </Panel>

      {check ? (
        <Panel>
          <SectionTitle title={t.raiseTitle} />
          <Press onPress={() => setPicking(true)} style={s.picker} accessibilityLabel={`${t.raiseAsk}: ${f.period(since)}`}>
            <Txt color={c.sub} style={{ flex: 1 }}>
              {t.raiseAsk}
            </Txt>
            <Txt v="strong">{f.period(since)}</Txt>
            <Ionicons name="chevron-down" size={18} color={c.sub} />
          </Press>
          <View style={{ gap: space.md }}>
            <Line label={t.raisePrices} value={f.signedPct(check.inflation)} color={c.price} />
            <Line
              label={t.raisePower}
              value={f.signedPct(check.power)}
              color={check.power < -0.05 ? c.price : c.pay}
            />
          </View>
          {check.inflation > 0.05 ? (
            <>
              <View style={s.rule} />
              <View style={{ gap: space.md }}>
                <Line label={t.raiseNeed} value={f.money(check.needed)} strong />
                <Line label={t.raiseNeedGross} value={f.money(grossFromNet(check.needed))} />
              </View>
            </>
          ) : null}
        </Panel>
      ) : null}

      <Panel>
        <SectionTitle title={t.compareTitle} sub={t.compareSub(f.period(last(eco?.wage ?? [])?.t ?? ""))} />
        <BarList bars={ladder} />
      </Panel>

      <Txt v="small" color={c.faint}>
        {t.payNote(PAYROLL_YEAR)} {t.sourceInstat}.
      </Txt>

      {picking ? (
        <MonthPicker open value={since} onChange={setDraftSince} onClose={() => setPicking(false)} />
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  askRow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  mode: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center"
  },
  rule: { height: 1, backgroundColor: c.line },
  saved: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", minHeight: 32 },
  picker: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: c.sunken
  },
  months: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  monthOuter: { flexGrow: 1, flexBasis: "22%" },
  month: {
    minHeight: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.sunken
  }
}));
