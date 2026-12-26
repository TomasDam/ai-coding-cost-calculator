/* Standalone AI Coding Plan vs Pay-As-You-Go API Cost Calculator */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.AICodingCostCalculator = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODELS = {
    sonnet: { label: "Claude Sonnet 4.6", inputPerM: 3.0, outputPerM: 15.0 },
    opus: { label: "Claude Opus 4.6", inputPerM: 5.0, outputPerM: 25.0 },
    gpt5: { label: "GPT-5 / Codex", inputPerM: 2.0, outputPerM: 12.0 },
    gemini: { label: "Gemini 2.5 Pro", inputPerM: 1.25, outputPerM: 10.0 },
  };

  const CONTEXT_PROFILES = {
    light: { label: "Light edits (~8k in / 1.2k out)", inputTokens: 8000, outputTokens: 1200 },
    medium: { label: "Repo context (~25k in / 2.2k out)", inputTokens: 25000, outputTokens: 2200 },
    heavy: { label: "Agentic multi-file (~60k in / 4k out)", inputTokens: 60000, outputTokens: 4000 },
  };

  const PLANS = {
    "claude-pro": { label: "Claude Pro", price: 20, capApiValue: 95 },
    "claude-max": { label: "Claude Max", price: 100, capApiValue: 480 },
    "chatgpt-plus": { label: "ChatGPT Plus", price: 20, capApiValue: 90 },
    "cursor-pro": { label: "Cursor Pro", price: 20, capApiValue: 85 },
    "google-ai-pro": { label: "Google AI Pro", price: 20, capApiValue: 110 },
  };

  const WEEKS_PER_MONTH = 4.33;
  const CACHED_INPUT_SHARE = 0.7;
  const CACHED_INPUT_RATE = 0.1;

  function formatMoney(amount) {
    return "$" + Math.round(amount).toLocaleString("en-US");
  }

  function clampInputs(raw) {
    const input = raw || {};
    const parsedHours = Number(input.hours);
    const parsedPrompts = Number(input.promptsPerHour);
    const hours = Number.isFinite(parsedHours) ? Math.min(45, Math.max(2, parsedHours)) : 12;
    const promptsPerHour = Number.isFinite(parsedPrompts) ? Math.min(60, Math.max(5, parsedPrompts)) : 18;

    return {
      hours: Math.round(hours),
      promptsPerHour: Math.round(promptsPerHour),
      contextKey: CONTEXT_PROFILES[input.contextKey] ? input.contextKey : "medium",
      modelKey: MODELS[input.modelKey] ? input.modelKey : "sonnet",
      planKey: PLANS[input.planKey] ? input.planKey : "claude-pro",
    };
  }

  function calculateComparison(raw) {
    const clean = clampInputs(raw);
    const profile = CONTEXT_PROFILES[clean.contextKey];
    const model = MODELS[clean.modelKey];
    const plan = PLANS[clean.planKey];

    // Assume ~70% cached input reads billed at 10% of full input rate.
    const effectiveInputRate = model.inputPerM * ((1 - CACHED_INPUT_SHARE) + CACHED_INPUT_SHARE * CACHED_INPUT_RATE);
    const costPerTurn =
      (profile.inputTokens / 1e6) * effectiveInputRate +
      (profile.outputTokens / 1e6) * model.outputPerM;
    const turnsPerMonth = clean.hours * WEEKS_PER_MONTH * clean.promptsPerHour;
    const apiMonthly = turnsPerMonth * costPerTurn;
    const savings = apiMonthly - plan.price;
    const costPerHour = clean.promptsPerHour * costPerTurn;
    const breakevenHoursPerWeek = costPerHour > 0 ? plan.price / (costPerHour * WEEKS_PER_MONTH) : 0;
    const quotaPct = Math.round((apiMonthly / plan.capApiValue) * 100);

    let verdict;
    if (savings >= 15) {
      verdict = `At this pace, ${plan.label} beats metered ${model.label} API billing by roughly ${formatMoney(savings)}/month.`;
    } else if (savings >= 0) {
      verdict = `Close call: ${plan.label} saves about ${formatMoney(savings)}/month and caps surprise retry bills.`;
    } else {
      verdict = `Pay-as-you-go ${model.label} API looks cheaper by ~${formatMoney(Math.abs(savings))}/month at this light usage.`;
    }

    let quotaNote;
    if (quotaPct < 65) {
      const unused = Math.max(0, 100 - quotaPct);
      quotaNote = `Roughly ${unused}% of typical flat-rate capacity may sit unused at reset — ideal for isolated overnight sprints.`;
    } else if (quotaPct <= 100) {
      quotaNote = `You're right in the sweet spot of ${plan.label}'s monthly capacity.`;
    } else {
      quotaNote = `Expect rate-limit pauses on ${plan.label}; consider a higher tier, a second CLI plan, or API fallback for burst nights.`;
    }

    return {
      inputs: clean,
      modelLabel: model.label,
      planLabel: plan.label,
      planPrice: plan.price,
      apiMonthly: apiMonthly,
      savings: savings,
      breakevenHoursPerWeek: breakevenHoursPerWeek,
      quotaPct: quotaPct,
      verdict: verdict,
      quotaNote: quotaNote,
    };
  }

  function mountWidget(container) {
    if (typeof document === "undefined" || !container) return;

    const hoursEl = container.querySelector("#calc-hours");
    const promptsEl = container.querySelector("#calc-prompts");
    const contextEl = container.querySelector("#calc-context");
    const modelEl = container.querySelector("#calc-model");
    const planEl = container.querySelector("#calc-plan");
    if (!hoursEl || !promptsEl || !contextEl || !modelEl || !planEl) return;

    const hoursVal = container.querySelector("#calc-hours-val");
    const promptsVal = container.querySelector("#calc-prompts-val");
    const resApiCost = container.querySelector("#res-api-cost");
    const resPlanLabel = container.querySelector("#res-plan-label");
    const resPlanCost = container.querySelector("#res-plan-cost");
    const resSavings = container.querySelector("#res-savings");
    const resBreakeven = container.querySelector("#res-breakeven");
    const resVerdict = container.querySelector("#res-verdict");
    const resQuotaPct = container.querySelector("#res-quota-pct");
    const resQuotaFill = container.querySelector("#res-quota-fill");
    const resQuotaNote = container.querySelector("#res-quota-note");
    const statusEl = container.querySelector("#calc-status");

    const params = new URLSearchParams(window.location.search);
    const seeded = clampInputs({
      hours: params.get("h") || hoursEl.value,
      promptsPerHour: params.get("p") || promptsEl.value,
      contextKey: params.get("c") || contextEl.value,
      modelKey: params.get("m") || modelEl.value,
      planKey: params.get("plan") || planEl.value,
    });
    hoursEl.value = String(seeded.hours);
    promptsEl.value = String(seeded.promptsPerHour);
    contextEl.value = seeded.contextKey;
    modelEl.value = seeded.modelKey;
    planEl.value = seeded.planKey;

    function showStatus(msg) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      window.setTimeout(() => {
        if (statusEl.textContent === msg) statusEl.textContent = "";
      }, 2600);
    }

    function render() {
      const result = calculateComparison({
        hours: hoursEl.value,
        promptsPerHour: promptsEl.value,
        contextKey: contextEl.value,
        modelKey: modelEl.value,
        planKey: planEl.value,
      });

      hoursVal.textContent = String(result.inputs.hours);
      promptsVal.textContent = String(result.inputs.promptsPerHour);
      resApiCost.textContent = formatMoney(result.apiMonthly);
      resPlanLabel.textContent = result.planLabel;
      resPlanCost.textContent = formatMoney(result.planPrice);
      resSavings.textContent =
        result.savings >= 0 ? formatMoney(result.savings) : "-" + formatMoney(Math.abs(result.savings));
      resBreakeven.textContent = `${result.breakevenHoursPerWeek.toFixed(1)} hrs/wk`;
      resVerdict.textContent = result.verdict;

      const barPct = Math.min(100, Math.max(0, result.quotaPct));
      resQuotaPct.textContent = result.quotaPct > 100 ? "100%+" : `${result.quotaPct}%`;
      resQuotaFill.style.width = `${barPct}%`;
      resQuotaFill.classList.toggle("is-over", result.quotaPct > 100);
      resQuotaNote.textContent = result.quotaNote;
    }

    [hoursEl, promptsEl, contextEl, modelEl, planEl].forEach((el) => {
      el.addEventListener("input", render);
      el.addEventListener("change", render);
    });

    container.querySelector("#calc-copy-link")?.addEventListener("click", () => {
      const u = new URL(window.location.href);
      u.searchParams.set("h", hoursEl.value);
      u.searchParams.set("p", promptsEl.value);
      u.searchParams.set("c", contextEl.value);
      u.searchParams.set("m", modelEl.value);
      u.searchParams.set("plan", planEl.value);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(u.toString()).then(
          () => showStatus("Share link copied"),
          () => showStatus("Copy URL from address bar")
        );
      } else {
        showStatus("Copy URL from address bar");
      }
    });

    container.querySelector("#calc-reset")?.addEventListener("click", () => {
      hoursEl.value = "12";
      promptsEl.value = "18";
      contextEl.value = "medium";
      modelEl.value = "sonnet";
      planEl.value = "claude-pro";
      render();
      showStatus("Defaults restored");
    });

    render();
  }

  if (typeof document !== "undefined") {
    const autoRoot = document.querySelector("[data-ai-cost-calculator]");
    if (autoRoot) {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => mountWidget(autoRoot));
      } else {
        mountWidget(autoRoot);
      }
    }
  }

  return {
    MODELS,
    CONTEXT_PROFILES,
    PLANS,
    formatMoney,
    clampInputs,
    calculateComparison,
    mountWidget,
  };
});
