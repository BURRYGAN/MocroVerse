/**
 * Mirrors the backend password rule:
 * Illuminate\Validation\Rules\Password::min(8)->mixedCase()->numbers()
 */
export const PASSWORD_RULES = [
  {
    id: "length",
    label: "At least 8 characters",
    test: (v) => (v || "").length >= 8,
  },
  {
    id: "upper",
    label: "An uppercase letter (A–Z)",
    test: (v) => /[A-Z]/.test(v || ""),
  },
  {
    id: "lower",
    label: "A lowercase letter (a–z)",
    test: (v) => /[a-z]/.test(v || ""),
  },
  {
    id: "number",
    label: "A number (0–9)",
    test: (v) => /\d/.test(v || ""),
  },
];

export function evaluatePassword(value) {
  return PASSWORD_RULES.map((r) => ({
    ...r,
    pass: r.test(value),
  }));
}

export function passwordStrength(value) {
  const checks = evaluatePassword(value);
  const score = checks.filter((c) => c.pass).length;
  return {
    score,
    total: checks.length,
    checks,
    valid: score === checks.length,
  };
}
