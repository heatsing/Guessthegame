// The typed text is deliberately transient. Both games run in this tab.
export type Extras = { sparks: number; banned: string };
export const emptyExtras: Extras = { sparks: 0, banned: "" };
export type Rule = {
  text: string;
  hint: string;
  test: (input: string, extras: Extras) => boolean;
  action?: "sparks" | "ban" | "star" | "snack";
  color?: string;
  detail?: (input: string) => string;
};
export function rule(
  text: string,
  hint: string,
  test: Rule["test"],
  options: Partial<Pick<Rule, "action" | "color" | "detail">> = {},
): Rule {
  return { text, hint, test, ...options };
}

// Reveal one more rule only after all visible rules pass. Never forget a rule
// when a later edit breaks it. Already-satisfied new rules appear in sequence.
export function inspect(rules: Rule[], input: string, visible: number, extras: Extras) {
  const checks = rules.slice(0, visible).map((r) => r.test(input, extras));
  const failed = checks.flatMap((met, i) => (met ? [] : [i]));
  const passed = checks.length - failed.length;
  return {
    failed,
    passed,
    next: failed.length ? visible : Math.min(visible + 1, rules.length),
    complete: passed === rules.length,
  };
}

export function prime(n: number) {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}
