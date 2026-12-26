const test = require("node:test");
const assert = require("node:assert/strict");

const {
  MODELS,
  CONTEXT_PROFILES,
  PLANS,
  clampInputs,
  calculateComparison,
  formatMoney,
} = require("../calculator.js");

test("default medium Sonnet workload favors Claude Pro over metered API", () => {
  const result = calculateComparison({
    hours: 12,
    promptsPerHour: 18,
    contextKey: "medium",
    modelKey: "sonnet",
    planKey: "claude-pro",
  });

  // 12 * 4.33 * 18 = 935.28 turns/mo
  // Effective input rate = 3.0 * (0.3 + 0.07) = 1.11 / 1M
  // Cost per turn = 0.025 * 1.11 + 0.0022 * 15 = 0.02775 + 0.033 = 0.06075
  // Monthly API = 935.28 * 0.06075 = ~56.82
  assert.ok(result.apiMonthly > 55 && result.apiMonthly < 59);
  assert.equal(result.planPrice, 20);
  assert.ok(result.savings > 35);
  assert.ok(result.breakevenHoursPerWeek > 3 && result.breakevenHoursPerWeek < 6);
  assert.equal(result.quotaPct, Math.round((result.apiMonthly / PLANS["claude-pro"].capApiValue) * 100));
});

test("light Gemini workload favors pay-as-you-go API over Claude Max", () => {
  const result = calculateComparison({
    hours: 3,
    promptsPerHour: 6,
    contextKey: "light",
    modelKey: "gemini",
    planKey: "claude-max",
  });

  assert.ok(result.apiMonthly < 2);
  assert.ok(result.savings < -95);
  assert.match(result.verdict, /Pay-as-you-go/);
});

test("heavy Opus workload exceeds Claude Pro quota cap", () => {
  const result = calculateComparison({
    hours: 40,
    promptsPerHour: 30,
    contextKey: "heavy",
    modelKey: "opus",
    planKey: "claude-pro",
  });

  assert.ok(result.quotaPct > 100);
  assert.match(result.quotaNote, /rate-limit pauses/);
});

test("clampInputs sanitizes out-of-range and unknown keys", () => {
  const clean = clampInputs({
    hours: 999,
    promptsPerHour: -5,
    contextKey: "unknown",
    modelKey: "nope",
    planKey: "invalid",
  });

  assert.equal(clean.hours, 45);
  assert.equal(clean.promptsPerHour, 5);
  assert.equal(clean.contextKey, "medium");
  assert.equal(clean.modelKey, "sonnet");
  assert.equal(clean.planKey, "claude-pro");
  assert.ok(MODELS[clean.modelKey]);
  assert.ok(CONTEXT_PROFILES[clean.contextKey]);
  assert.ok(PLANS[clean.planKey]);
});

test("formatMoney rounds cleanly", () => {
  assert.equal(formatMoney(56.82), "$57");
  assert.equal(formatMoney(0), "$0");
});
