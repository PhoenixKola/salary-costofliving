import { payslip } from "../lib/tax";
import { useData } from "./DataContext";
import { useSettings } from "./SettingsContext";

/** Monthly take-home: the user's own, or the average wage after tax. */
export function useNetPay(): { net: number; mine: boolean } {
  const { profile } = useSettings();
  const { eco } = useData();
  if (profile) return { net: payslip(profile.gross).net, mine: true };
  return { net: payslip(eco?.gross.average ?? 0).net, mine: false };
}
