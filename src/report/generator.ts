import type { AnalysisResult, ComponentAnalysis, IssueSeverity } from '../types/index.js';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

// ─── Report Generator ────────────────────────────────────────────────────────

export function generateHTMLReport(result: AnalysisResult, outputPath?: string): string {
  const html = buildReportHTML(result);
  const filePath = resolve(outputPath || `uitest-report-${result.runId}.html`);
  writeFileSync(filePath, html, 'utf-8');
  return filePath;
}

// ─── Severity helpers ────────────────────────────────────────────────────────

function severityColor(s: IssueSeverity): string {
  return { critical: '#FF3B5C', major: '#FF8C42', minor: '#F5C518', info: '#4FC3F7' }[s];
}

function severityBg(s: IssueSeverity): string {
  return { critical: '#1A0008', major: '#1A0A00', minor: '#1A1600', info: '#00121A' }[s];
}

function statusBadge(status: ComponentAnalysis['status']): string {
  const map = {
    pass: { color: '#00E676', bg: '#003314', label: '✓ PASS' },
    fail: { color: '#FF3B5C', bg: '#1A0008', label: '✗ FAIL' },
    warning: { color: '#FF8C42', bg: '#1A0A00', label: '⚠ WARN' },
    missing: { color: '#9E9E9E', bg: '#111', label: '? MISSING' },
  };
  const s = map[status];
  return `<span style="background:${s.bg};color:${s.color};border:1px solid ${s.color};padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;letter-spacing:1px">${s.label}</span>`;
}

function scoreRing(score: number): string {
  const color = score >= 80 ? '#00E676' : score >= 60 ? '#FF8C42' : '#FF3B5C';
  const r = 40;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return `
    <svg width="100" height="100" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="${r}" fill="none" stroke="#1e1e1e" stroke-width="10"/>
      <circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="10"
        stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${circ / 4}"
        stroke-linecap="round" transform="rotate(-90 50 50)"/>
      <text x="50" y="50" dominant-baseline="middle" text-anchor="middle"
        fill="${color}" font-size="20" font-weight="800" font-family="'JetBrains Mono', monospace">
        ${score}
      </text>
      <text x="50" y="66" dominant-baseline="middle" text-anchor="middle"
        fill="#666" font-size="9" font-family="'JetBrains Mono', monospace">
        /100
      </text>
    </svg>`;
}

function componentScoreBar(score: number): string {
  const color = score >= 80 ? '#00E676' : score >= 60 ? '#FF8C42' : '#FF3B5C';
  return `
    <div style="display:flex;align-items:center;gap:10px;">
      <div style="flex:1;height:6px;background:#1e1e1e;border-radius:3px;overflow:hidden">
        <div style="width:${score}%;height:100%;background:${color};border-radius:3px;transition:width 1s ease"></div>
      </div>
      <span style="color:${color};font-size:12px;font-weight:700;font-family:'JetBrains Mono',monospace;min-width:35px">${score}</span>
    </div>`;
}

// ─── Build HTML ──────────────────────────────────────────────────────────────

function buildReportHTML(result: AnalysisResult): string {
  const ts = new Date(result.timestamp).toLocaleString();
  const scoreColor = result.overallScore >= 80 ? '#00E676' : result.overallScore >= 60 ? '#FF8C42' : '#FF3B5C';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>figma-uitest · Report ${result.runId}</title>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700;800&family=Syne:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg: #0a0a0a;
      --surface: #111111;
      --surface2: #161616;
      --border: #222222;
      --text: #e8e8e8;
      --muted: #555;
      --green: #00E676;
      --orange: #FF8C42;
      --red: #FF3B5C;
      --blue: #4FC3F7;
      --font-display: 'Syne', sans-serif;
      --font-mono: 'JetBrains Mono', monospace;
    }

    body {
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-display);
      line-height: 1.6;
      min-height: 100vh;
    }

    /* ── Scanline overlay ── */
    body::before {
      content: '';
      position: fixed;
      inset: 0;
      background: repeating-linear-gradient(
        0deg,
        transparent,
        transparent 2px,
        rgba(0,0,0,0.03) 2px,
        rgba(0,0,0,0.03) 4px
      );
      pointer-events: none;
      z-index: 9999;
    }

    /* ── Header ── */
    .header {
      border-bottom: 1px solid var(--border);
      padding: 28px 48px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      background: rgba(10,10,10,0.95);
      backdrop-filter: blur(20px);
      z-index: 100;
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo-mark {
      width: 36px;
      height: 36px;
      background: linear-gradient(135deg, var(--green), #00BFA5);
      border-radius: 8px;
      display: grid;
      place-items: center;
      font-family: var(--font-mono);
      font-weight: 800;
      font-size: 14px;
      color: #000;
    }

    .logo-text {
      font-family: var(--font-mono);
      font-weight: 700;
      font-size: 16px;
      color: var(--text);
    }

    .logo-text span { color: var(--green); }

    .run-id {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--muted);
      border: 1px solid var(--border);
      padding: 6px 14px;
      border-radius: 6px;
    }

    /* ── Main layout ── */
    .container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 48px;
    }

    /* ── Hero section ── */
    .hero {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 48px;
      align-items: start;
      margin-bottom: 56px;
      padding-bottom: 56px;
      border-bottom: 1px solid var(--border);
    }

    .hero-title {
      font-size: 13px;
      font-family: var(--font-mono);
      color: var(--green);
      letter-spacing: 3px;
      text-transform: uppercase;
      margin-bottom: 12px;
    }

    .hero-name {
      font-size: 40px;
      font-weight: 800;
      line-height: 1.1;
      margin-bottom: 8px;
    }

    .hero-frame {
      font-size: 18px;
      color: var(--muted);
      margin-bottom: 24px;
    }

    .hero-meta {
      display: flex;
      gap: 24px;
      flex-wrap: wrap;
    }

    .meta-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .meta-label {
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--muted);
      letter-spacing: 2px;
      text-transform: uppercase;
    }

    .meta-value {
      font-family: var(--font-mono);
      font-size: 13px;
      color: var(--text);
    }

    .meta-value a {
      color: var(--blue);
      text-decoration: none;
    }

    .meta-value a:hover { text-decoration: underline; }

    .score-card {
      text-align: center;
      padding: 32px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      min-width: 180px;
    }

    .score-label {
      font-family: var(--font-mono);
      font-size: 10px;
      letter-spacing: 3px;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 16px;
    }

    .score-grade {
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 700;
      color: ${scoreColor};
      letter-spacing: 2px;
      margin-top: 12px;
    }

    /* ── Stats row ── */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 16px;
      margin-bottom: 56px;
    }

    .stat-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      position: relative;
      overflow: hidden;
    }

    .stat-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
    }

    .stat-card.green::before { background: var(--green); }
    .stat-card.red::before { background: var(--red); }
    .stat-card.orange::before { background: var(--orange); }
    .stat-card.blue::before { background: var(--blue); }
    .stat-card.gray::before { background: var(--muted); }

    .stat-number {
      font-family: var(--font-mono);
      font-size: 36px;
      font-weight: 800;
      line-height: 1;
      margin-bottom: 6px;
    }

    .stat-card.green .stat-number { color: var(--green); }
    .stat-card.red .stat-number { color: var(--red); }
    .stat-card.orange .stat-number { color: var(--orange); }
    .stat-card.blue .stat-number { color: var(--blue); }
    .stat-card.gray .stat-number { color: var(--muted); }

    .stat-label {
      font-size: 12px;
      color: var(--muted);
      font-family: var(--font-mono);
      letter-spacing: 1px;
    }

    /* ── Section headers ── */
    .section {
      margin-bottom: 56px;
    }

    .section-header {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
    }

    .section-title {
      font-size: 22px;
      font-weight: 800;
    }

    .section-count {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--muted);
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 4px 12px;
      border-radius: 20px;
    }

    .section-divider {
      flex: 1;
      height: 1px;
      background: var(--border);
    }

    /* ── AI Insights ── */
    .insights-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-left: 3px solid var(--green);
      border-radius: 12px;
      padding: 28px 32px;
      margin-bottom: 24px;
    }

    .insights-label {
      font-family: var(--font-mono);
      font-size: 10px;
      letter-spacing: 3px;
      text-transform: uppercase;
      color: var(--green);
      margin-bottom: 12px;
    }

    .insights-text {
      font-size: 15px;
      line-height: 1.8;
      color: #ccc;
    }

    /* ── Recommendations ── */
    .recommendations {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 12px;
      margin-top: 20px;
    }

    .rec-item {
      background: var(--surface2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px 20px;
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }

    .rec-num {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 700;
      color: var(--green);
      background: rgba(0,230,118,0.1);
      border: 1px solid rgba(0,230,118,0.2);
      border-radius: 50%;
      width: 24px;
      height: 24px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .rec-text {
      font-size: 13px;
      color: #bbb;
      line-height: 1.6;
    }

    /* ── Component cards ── */
    .component-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      margin-bottom: 16px;
      overflow: hidden;
      transition: border-color 0.2s;
    }

    .component-card:hover { border-color: #333; }

    .component-header {
      padding: 20px 28px;
      display: grid;
      grid-template-columns: 1fr auto auto;
      gap: 20px;
      align-items: center;
      cursor: pointer;
      user-select: none;
    }

    .component-header:hover { background: rgba(255,255,255,0.02); }

    .component-name {
      font-weight: 700;
      font-size: 16px;
    }

    .component-type {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--muted);
      margin-top: 2px;
    }

    .component-score-col {
      min-width: 160px;
    }

    .component-body {
      border-top: 1px solid var(--border);
      padding: 24px 28px;
      display: none;
    }

    .component-body.open { display: block; }

    .issues-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .issue-row {
      display: flex;
      gap: 14px;
      align-items: flex-start;
      padding: 14px 18px;
      border-radius: 10px;
      border: 1px solid transparent;
    }

    .issue-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin-top: 6px;
      flex-shrink: 0;
    }

    .issue-content { flex: 1; }

    .issue-message {
      font-size: 14px;
      color: var(--text);
      margin-bottom: 4px;
    }

    .issue-detail {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
      margin-top: 6px;
    }

    .issue-chip {
      font-family: var(--font-mono);
      font-size: 11px;
      padding: 2px 10px;
      border-radius: 4px;
    }

    .issue-chip.expected {
      background: rgba(0,230,118,0.1);
      color: var(--green);
      border: 1px solid rgba(0,230,118,0.2);
    }

    .issue-chip.actual {
      background: rgba(255,59,92,0.1);
      color: var(--red);
      border: 1px solid rgba(255,59,92,0.2);
    }

    .issue-suggestion {
      font-size: 12px;
      color: var(--blue);
      margin-top: 6px;
      font-style: italic;
    }

    .no-issues {
      text-align: center;
      padding: 32px;
      color: var(--green);
      font-family: var(--font-mono);
      font-size: 13px;
    }

    /* ── Accessibility table ── */
    .a11y-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0 8px;
    }

    .a11y-table th {
      font-family: var(--font-mono);
      font-size: 10px;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: var(--muted);
      text-align: left;
      padding: 0 16px 8px;
    }

    .a11y-table td {
      padding: 16px;
      background: var(--surface);
      font-size: 13px;
    }

    .a11y-table td:first-child { border-radius: 10px 0 0 10px; }
    .a11y-table td:last-child { border-radius: 0 10px 10px 0; }

    .wcag-badge {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 4px;
      background: rgba(79,195,247,0.1);
      color: var(--blue);
      border: 1px solid rgba(79,195,247,0.2);
      white-space: nowrap;
    }

    .severity-badge {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 20px;
      letter-spacing: 1px;
      white-space: nowrap;
    }

    /* ── Token drift ── */
    .token-row {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px 20px;
      display: grid;
      grid-template-columns: auto 1fr 1fr auto;
      gap: 20px;
      align-items: center;
      margin-bottom: 8px;
    }

    .color-swatch {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.1);
    }

    /* ── Footer ── */
    .footer {
      border-top: 1px solid var(--border);
      padding: 32px 48px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 80px;
    }

    .footer-brand {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--muted);
    }

    .footer-brand span { color: var(--green); }

    .footer-ts {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--muted);
    }

    /* ── Empty state ── */
    .empty {
      text-align: center;
      padding: 48px;
      color: var(--muted);
      font-family: var(--font-mono);
      font-size: 13px;
      background: var(--surface);
      border: 1px dashed var(--border);
      border-radius: 14px;
    }

    @media (max-width: 768px) {
      .container, .header { padding: 24px; }
      .hero { grid-template-columns: 1fr; }
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
    }
  </style>
</head>
<body>

<!-- ── HEADER ── -->
<header class="header">
  <div class="logo">
    <div class="logo-mark">FU</div>
    <span class="logo-text">figma-<span>uitest</span></span>
  </div>
  <span class="run-id">RUN · ${result.runId}</span>
</header>

<!-- ── MAIN ── -->
<main class="container">

  <!-- ── HERO ── -->
  <section class="hero">
    <div>
      <div class="hero-title">UI/UX Analysis Report</div>
      <h1 class="hero-name">${escapeHtml(result.figmaFileName)}</h1>
      <div class="hero-frame">Frame: ${escapeHtml(result.frameName)}</div>
      <div class="hero-meta">
        <div class="meta-item">
          <span class="meta-label">Generated</span>
          <span class="meta-value">${ts}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Figma File</span>
          <span class="meta-value"><a href="${result.figmaUrl}" target="_blank">${result.figmaUrl}</a></span>
        </div>
        ${result.appUrl ? `
        <div class="meta-item">
          <span class="meta-label">Live App</span>
          <span class="meta-value"><a href="${result.appUrl}" target="_blank">${result.appUrl}</a></span>
        </div>` : ''}
      </div>
    </div>
    <div class="score-card">
      <div class="score-label">Overall Score</div>
      ${scoreRing(result.overallScore)}
      <div class="score-grade">${scoreGrade(result.overallScore)}</div>
    </div>
  </section>

  <!-- ── STATS ── -->
  <div class="stats-grid">
    <div class="stat-card green">
      <div class="stat-number">${result.summary.passed}</div>
      <div class="stat-label">Passed</div>
    </div>
    <div class="stat-card red">
      <div class="stat-number">${result.summary.failed}</div>
      <div class="stat-label">Failed</div>
    </div>
    <div class="stat-card orange">
      <div class="stat-number">${result.summary.warnings}</div>
      <div class="stat-label">Warnings</div>
    </div>
    <div class="stat-card red">
      <div class="stat-number">${result.summary.criticalIssues}</div>
      <div class="stat-label">Critical Issues</div>
    </div>
    <div class="stat-card orange">
      <div class="stat-number">${result.summary.majorIssues}</div>
      <div class="stat-label">Major Issues</div>
    </div>
    <div class="stat-card blue">
      <div class="stat-number">${result.summary.totalComponents}</div>
      <div class="stat-label">Components</div>
    </div>
  </div>

  <!-- ── AI INSIGHTS ── -->
  <section class="section">
    <div class="section-header">
      <h2 class="section-title">AI Insights</h2>
      <div class="section-divider"></div>
    </div>
    <div class="insights-box">
      <div class="insights-label">Claude Analysis</div>
      <div class="insights-text">${escapeHtml(result.aiInsights || 'No AI insights available.')}</div>
    </div>
    ${result.recommendations.length > 0 ? `
    <div class="insights-label" style="font-family:var(--font-mono);font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#555;margin-bottom:12px;">Top Recommendations</div>
    <div class="recommendations">
      ${result.recommendations.map((rec, i) => `
      <div class="rec-item">
        <div class="rec-num">${i + 1}</div>
        <div class="rec-text">${escapeHtml(rec)}</div>
      </div>`).join('')}
    </div>` : ''}
  </section>

  <!-- ── COMPONENTS ── -->
  <section class="section">
    <div class="section-header">
      <h2 class="section-title">Component Analysis</h2>
      <span class="section-count">${result.components.length} components</span>
      <div class="section-divider"></div>
    </div>

    ${result.components.length === 0
      ? `<div class="empty">No components found in this frame.</div>`
      : result.components.map((comp, i) => buildComponentCard(comp, i)).join('')
    }
  </section>

  <!-- ── ACCESSIBILITY ── -->
  <section class="section">
    <div class="section-header">
      <h2 class="section-title">Accessibility (WCAG 2.1)</h2>
      <span class="section-count">${result.accessibilityIssues.length} issues</span>
      <div class="section-divider"></div>
    </div>

    ${result.accessibilityIssues.length === 0
      ? `<div class="empty">✓ No accessibility issues detected.</div>`
      : `<table class="a11y-table">
          <thead>
            <tr>
              <th>Severity</th>
              <th>Rule</th>
              <th>Element</th>
              <th>Issue</th>
              <th>WCAG</th>
              <th>Fix</th>
            </tr>
          </thead>
          <tbody>
            ${result.accessibilityIssues.map(issue => `
            <tr>
              <td>${buildSeverityBadge(issue.severity)}</td>
              <td style="font-family:var(--font-mono);font-size:12px;color:#888">${escapeHtml(issue.rule)}</td>
              <td style="font-weight:600">${escapeHtml(issue.element)}</td>
              <td style="color:#ccc;font-size:13px">${escapeHtml(issue.message)}</td>
              <td>${issue.wcagCriteria ? `<span class="wcag-badge">${escapeHtml(issue.wcagCriteria)}</span>` : '—'}</td>
              <td style="font-size:12px;color:var(--blue);font-style:italic">${escapeHtml(issue.suggestion)}</td>
            </tr>`).join('')}
          </tbody>
        </table>`
    }
  </section>

  <!-- ── TOKEN DRIFT ── -->
  ${result.designTokenIssues.length > 0 ? `
  <section class="section">
    <div class="section-header">
      <h2 class="section-title">Design Token Drift</h2>
      <span class="section-count">${result.designTokenIssues.length} drifts</span>
      <div class="section-divider"></div>
    </div>
    ${result.designTokenIssues.map(issue => `
    <div class="token-row">
      ${issue.token === 'color' ? `<div class="color-swatch" style="background:${escapeHtml(issue.actual)}"></div>` : `<div style="font-family:var(--font-mono);font-size:12px;color:var(--muted)">${escapeHtml(issue.token)}</div>`}
      <div>
        <div style="font-size:14px;font-weight:600">Used in: ${issue.usedIn.join(', ')}</div>
        <div style="font-size:12px;color:var(--muted);margin-top:4px">Not matching design token</div>
      </div>
      <div style="font-family:var(--font-mono);font-size:12px">
        <div style="color:var(--muted);font-size:10px;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px">Expected</div>
        <div style="color:var(--green)">${escapeHtml(issue.expected)}</div>
      </div>
      <div style="font-family:var(--font-mono);font-size:12px">
        <div style="color:var(--muted);font-size:10px;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px">Actual</div>
        <div style="color:var(--red)">${escapeHtml(issue.actual)}</div>
      </div>
    </div>`).join('')}
  </section>` : ''}

</main>

<!-- ── FOOTER ── -->
<footer class="footer">
  <div class="footer-brand">figma-<span>uitest</span> · Powered by Claude AI + Figma MCP</div>
  <div class="footer-ts">Generated ${ts} · Run ${result.runId}</div>
</footer>

<script>
  // Accordion toggle for component cards
  document.querySelectorAll('.component-header').forEach(header => {
    header.addEventListener('click', () => {
      const body = header.nextElementSibling;
      body.classList.toggle('open');
    });
  });

  // Auto-open failed/warning components
  document.querySelectorAll('.component-card').forEach(card => {
    const status = card.dataset.status;
    if (status === 'fail' || status === 'warning') {
      card.querySelector('.component-body')?.classList.add('open');
    }
  });
</script>
</body>
</html>`;
}

// ─── Component card builder ───────────────────────────────────────────────────

function buildComponentCard(comp: ComponentAnalysis, index: number): string {
  return `
  <div class="component-card" data-status="${comp.status}">
    <div class="component-header">
      <div>
        <div class="component-name">${escapeHtml(comp.componentName)}</div>
        <div class="component-type">${comp.componentType} · ID: ${comp.componentId}</div>
      </div>
      <div class="component-score-col">
        ${componentScoreBar(comp.score)}
      </div>
      <div>${statusBadge(comp.status)}</div>
    </div>
    <div class="component-body">
      ${comp.issues.length === 0
        ? `<div class="no-issues">✓ No issues found — this component looks good</div>`
        : `<div class="issues-list">
            ${comp.issues.map(issue => buildIssueRow(issue)).join('')}
          </div>`
      }
    </div>
  </div>`;
}

function buildIssueRow(issue: ComponentIssue): string {
  const color = severityColor(issue.severity);
  const bg = severityBg(issue.severity);

  return `
  <div class="issue-row" style="background:${bg};border-color:${color}22">
    <div class="issue-dot" style="background:${color}"></div>
    <div class="issue-content">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px">
        ${buildSeverityBadge(issue.severity)}
        <span style="font-family:var(--font-mono);font-size:11px;color:#555;text-transform:uppercase;letter-spacing:1px">${issue.type}</span>
      </div>
      <div class="issue-message">${escapeHtml(issue.message)}</div>
      ${(issue.expected || issue.actual) ? `
      <div class="issue-detail">
        ${issue.expected ? `<span class="issue-chip expected">Expected: ${escapeHtml(issue.expected)}</span>` : ''}
        ${issue.actual ? `<span class="issue-chip actual">Actual: ${escapeHtml(issue.actual)}</span>` : ''}
      </div>` : ''}
      ${issue.suggestion ? `<div class="issue-suggestion">💡 ${escapeHtml(issue.suggestion)}</div>` : ''}
    </div>
  </div>`;
}

function buildSeverityBadge(severity: IssueSeverity): string {
  const color = severityColor(severity);
  const bg = severityBg(severity);
  return `<span class="severity-badge" style="background:${bg};color:${color};border:1px solid ${color}44">${severity.toUpperCase()}</span>`;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function scoreGrade(score: number): string {
  if (score >= 90) return 'EXCELLENT';
  if (score >= 75) return 'GOOD';
  if (score >= 60) return 'FAIR';
  if (score >= 40) return 'POOR';
  return 'CRITICAL';
}

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
