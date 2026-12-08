import { isNpr } from "./currency";
import { SERVICE_CHARGE_CAP_NPR } from "./sources";
import { FREE_VISA_COUNTRIES } from "./countries";
import type { Extraction } from "./types";


export type MoneyView = {
  wage?: { amount: number; currency: string };
  /** deductions taken every month, in the wage currency */
  monthlyDeduction?: number;
  deductionMonths?: number;
  takeHome?: number;
  totalDeducted?: number;
  /** fees the worker pays in NPR, and the part the free-visa free-ticket policy does not allow */
  feesAskedNpr: number;
  mustNotPayNpr: number;
  freeVisaCountry: boolean;
  /** fees in other currencies that could not be compared */
  otherCurrencyFees: boolean;
};

/** Plain arithmetic on extracted facts. Never an estimate of anything not written in the contract. */
export function moneyView(t: Extraction): MoneyView {
  const free = (FREE_VISA_COUNTRIES as readonly string[]).includes(t.destination_country);
  const npr = t.worker_fees.filter((f) => isNpr(f.currency) && f.amount != null);
  const sum = (cats: string[]) => npr.filter((f) => cats.includes(f.category)).reduce((s, f) => s + (f.amount ?? 0), 0);
  const service = sum(["service_charge"]);
  const asked = sum(["service_charge", "visa", "air_ticket", "deposit", "training", "other"]);
  const mustNot = free ? sum(["visa", "air_ticket", "deposit"]) + Math.max(0, service - SERVICE_CHARGE_CAP_NPR) : 0;

  const w = t.monthly_wage;
  const view: MoneyView = {
    feesAskedNpr: asked,
    mustNotPayNpr: mustNot,
    freeVisaCountry: free,
    otherCurrencyFees: t.worker_fees.some((f) => !isNpr(f.currency) && f.amount != null),
  };
  if (w.amount != null && w.currency) {
    view.wage = { amount: w.amount, currency: w.currency };
    const cur = w.currency.toUpperCase();
    const monthly = t.deductions.filter((d) => d.per === "month" && d.amount != null && d.currency?.toUpperCase() === cur);
    if (monthly.length) {
      view.monthlyDeduction = monthly.reduce((s, d) => s + (d.amount ?? 0), 0);
      view.takeHome = w.amount - view.monthlyDeduction;
      const months = monthly.map((d) => d.months).filter((m): m is number => m != null);
      if (months.length) {
        view.deductionMonths = Math.max(...months);
        view.totalDeducted = monthly.reduce((s, d) => s + (d.amount ?? 0) * (d.months ?? 0), 0);
      }
    }
  }
  return view;
}
