import type { Job } from "../types/job";

type Salary = NonNullable<Job["salary"]>;

function periodLabel(period: Salary["period"]) {
  return period === "yearly" ? "yr" : period;
}

/**
 * Salary range text. Jobs may have only a minimum or only a maximum; those
 * show as "From …" / "Up to …" instead of a range ending in 0 ("10k - 0k").
 *
 * - "short" (job cards): `GBP 85k - 110k / yr`
 * - "long" (job detail): `GBP85,000 - GBP110,000/yr`
 */
export function formatSalary(salary: Job["salary"], style: "short" | "long"): string | null {
  if (!salary) return null;
  const { min, max, currency } = salary;
  if (!min && !max) return null;

  // "k" only for amounts in the thousands: hourly or small monthly pay
  // (e.g. 12.50) would otherwise read "0k".
  const amount =
    style === "short"
      ? (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(0)}k` : n.toLocaleString())
      : (n: number) => `${currency}${n.toLocaleString()}`;
  const prefix = style === "short" ? `${currency} ` : "";
  const suffix = style === "short" ? ` / ${periodLabel(salary.period)}` : `/${periodLabel(salary.period)}`;

  let range: string;
  if (min && max && max !== min) range = `${amount(min)} - ${amount(max)}`;
  else if (min && max) range = amount(min);
  else if (min) range = `From ${amount(min)}`;
  else range = `Up to ${amount(max)}`;

  return `${prefix}${range}${suffix}`;
}
