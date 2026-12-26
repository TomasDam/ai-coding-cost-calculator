# ai-coding-cost-calculator

Standalone, zero-dependency HTML/CSS/JS widget comparing flat-rate AI coding subscriptions (`Claude Pro`, `Claude Max`, `ChatGPT Plus`, `Cursor Pro`, `Google AI Pro`) against pay-as-you-go API billing.

Live hosted edition + 6-Hour One-Night Sprint Planner: **[onenightchallenge.net/tools/](https://onenightchallenge.net/tools/)**

## What it calculates

- **Monthly metered API estimate** across four baseline model tiers (`Claude Sonnet 4.6`, `Claude Opus 4.6`, `GPT-5 / Codex`, `Gemini 2.5 Pro`), assuming ~70% prompt-cached input reads billed at 10% of the base input rate.
- **Monthly flat-rate savings** and **break-even coding pace** (`hrs/wk`).
- **Estimated subscription quota bar** showing how much flat-rate capacity may sit unused before reset.
- **Shareable URL query parameters** (`?h=12&p=18&c=medium&m=sonnet&plan=claude-pro`) for saving or comparing presets.

## Usage

### 1. Run locally as a standalone page

Open `index.html` directly in any browser or serve the directory with any static file server:

```bash
python -m http.server 8080
```

### 2. Embed in any static site or blog

Copy `styles.css`, `calculator.js`, and the `<main class="calc-shell" data-ai-cost-calculator>...</main>` markup from `index.html` into your page. `calculator.js` auto-mounts on `[data-ai-cost-calculator]` or exposes `window.AICodingCostCalculator.mountWidget(el)` / `calculateComparison(inputs)`.

### 3. Import the math engine in Node

```js
const { calculateComparison } = require("./calculator.js");

const out = calculateComparison({
  hours: 12,
  promptsPerHour: 18,
  contextKey: "medium",
  modelKey: "sonnet",
  planKey: "claude-pro",
});

console.log(out.verdict);
```

## Verification

```bash
node --check calculator.js
node --test tests/calculator.test.js
```

## Links & License

- Live tools & 6-Hour Sprint Planner: [onenightchallenge.net/tools/](https://onenightchallenge.net/tools/)
- License: [MIT](LICENSE)
