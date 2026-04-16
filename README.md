# figma-ui-test

> **UI/UX testing CLI — powered by Figma MCP + Claude AI**

Compare your Figma designs to live frontend applications. Get a component-by-component analysis with WCAG accessibility checks, design token validation, and a polished HTML report — all from your terminal or CI/CD pipeline.

```bash
npx figma-ui-test compare \
  --figma-url "https://www.figma.com/file/ABC123/MyApp?node-id=1-2" \
  --app-url "https://myapp.com"
```

![NPM](https://img.shields.io/badge/npm-ready-blue) ![Node](https://img.shields.io/badge/node-%3E%3D18-green) ![License](https://img.shields.io/badge/license-MIT-lightgrey) ![MCP](https://img.shields.io/badge/MCP-Figma-purple) ![AI](https://img.shields.io/badge/AI-Claude-orange)

---

## What it does

`figma-ui-test` connects to your Figma file via the **Model Context Protocol (MCP)**, pulls every component in a frame, and uses **Claude AI** to analyze:

- Spacing, sizing, and layout differences
- Typography drift (font family, weight, size, line-height)
- Color and fill mismatches against design tokens
- WCAG 2.1 accessibility violations
- Interactive state coverage (hover, focus, active)
- Design token drift between Figma and your CSS

All results are written to a single **self-contained HTML report** you can open in any browser, share with your team, or upload as a CI artifact.

---

## Install

```bash
# Zero-install — run directly with npx
npx figma-ui-test compare --figma-url <url>

# Or install globally
npm install -g figma-ui-test

# Or as a dev dependency in your project
npm install --save-dev figma-ui-test
```

---

## Prerequisites

| Requirement | Where to get it |
|---|---|
| **Node.js ≥ 18** | [nodejs.org](https://nodejs.org) |
| **Figma Personal Access Token** | Figma → Settings → Account → Personal access tokens |
| **Anthropic API Key** | [console.anthropic.com](https://console.anthropic.com) |

```bash
export FIGMA_ACCESS_TOKEN=fig_xxxxxxxxxxxxxxxx
export ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxx
```

---

## Commands

### `compare` — Design vs Live App

```bash
figma-ui-test compare \
  --figma-url "https://www.figma.com/file/ABC123/MyApp?node-id=1-2" \
  --app-url "https://myapp.com" \
  --output my-report.html
```

| Flag | Default | Description |
|---|---|---|
| `-f, --figma-url` | *(required)* | Figma file or frame URL |
| `-a, --app-url` | — | Live app URL to screenshot and compare |
| `-o, --output` | `uitest-report.html` | HTML report output path |
| `--no-open` | — | Don't auto-open report after generation |
| `--token` | `$FIGMA_ACCESS_TOKEN` | Figma personal access token |
| `--anthropic-key` | `$ANTHROPIC_API_KEY` | Anthropic API key |
| `-v, --verbose` | — | Verbose terminal output |

---

### `a11y` — WCAG Accessibility Check

Focused WCAG 2.1 audit of your Figma design. No live URL needed.

```bash
figma-ui-test a11y \
  --figma-url "https://www.figma.com/file/ABC123/MyApp?node-id=1-2"
```

Checks: WCAG 1.4.3 (Contrast), 1.1.1 (Alt text), 2.4.7 (Focus visible), 1.4.11 (Non-text contrast) + AI-powered checks.

---

### `tokens` — Design Token Validation

```bash
# Extract tokens from Figma
figma-ui-test tokens --figma-url "https://www.figma.com/file/ABC123"

# Compare against your CSS variables
figma-ui-test tokens \
  --figma-url "https://www.figma.com/file/ABC123" \
  --css ./src/styles/tokens.css
```

---

## HTML Report

The generated report is a **single self-contained HTML file**:

| Section | Content |
|---|---|
| **Score Ring** | 0–100 overall score with grade |
| **Summary Stats** | Passed / Failed / Warnings / Critical / Major / Minor |
| **AI Insights** | Claude's analysis of systemic issues |
| **Recommendations** | Top 5 prioritized fixes |
| **Component Cards** | Expandable per component — Expected vs Actual for every issue |
| **Accessibility Table** | WCAG issues with criterion references and fix suggestions |
| **Token Drift** | Color swatches showing CSS vs Figma token mismatches |

---

## CI/CD Integration

### GitHub Actions

```yaml
name: UI/UX Regression Test

on:
  pull_request:
    branches: [main]

jobs:
  uitest:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Run UI/UX tests
        env:
          FIGMA_ACCESS_TOKEN: ${{ secrets.FIGMA_ACCESS_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
        run: |
          npx figma-ui-test compare \
            --figma-url "${{ vars.FIGMA_FRAME_URL }}" \
            --app-url "${{ vars.STAGING_URL }}" \
            --output uitest-report.html \
            --no-open

      - name: Upload report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: uitest-report-${{ github.sha }}
          path: uitest-report.html
```

---

## Architecture

```
CLI (commander)
  └── FigmaMCPClient
        └── Figma MCP Server (@figma/mcp-server-figma)
              └── Figma REST API → Design data
                    └── DesignAnalyzer
                          ├── Rule-based checks (spacing, typography, color)
                          └── Claude AI analysis (insights, a11y, recommendations)
                                └── HTMLReportGenerator → uitest-report.html
```

### Project Structure

```
src/
├── index.ts              # CLI entry point
├── commands/
│   ├── compare.ts        # Full design vs live app pipeline
│   ├── a11y.ts           # Accessibility-focused run
│   └── tokens.ts         # Token extraction + CSS comparison
├── mcp/
│   └── figmaClient.ts    # MCP client → Figma MCP server (stdio)
├── ai/
│   └── analyzer.ts       # Claude analysis engine
├── report/
│   └── generator.ts      # HTML report builder
└── types/
    └── index.ts          # TypeScript types
```

---

## Development

```bash
git clone https://github.com/YOUR_USERNAME/figma-ui-test.git
cd figma-ui-test
npm install
npm run build

# Link locally for CLI testing
npm link
figma-ui-test --help
```

---

## License

MIT
