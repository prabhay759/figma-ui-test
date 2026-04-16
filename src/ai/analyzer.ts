import Anthropic from '@anthropic-ai/sdk';
import type {
  FigmaDesignData,
  ComponentAnalysis,
  ComponentIssue,
  AccessibilityIssue,
  DesignTokenIssue,
  AnalysisResult,
} from '../types/index.js';
import { randomUUID } from 'crypto';

// ─── Analyzer ────────────────────────────────────────────────────────────────

export class DesignAnalyzer {
  private client: Anthropic;

  constructor(apiKey?: string) {
    this.client = new Anthropic({ apiKey: apiKey || process.env.ANTHROPIC_API_KEY });
  }

  // ─── Full compare analysis ──────────────────────────────────────────────

  async analyzeDesign(
    figmaData: FigmaDesignData,
    liveScreenshot?: string,
    figmaScreenshot?: string
  ): Promise<AnalysisResult> {
    const runId = randomUUID().slice(0, 8).toUpperCase();

    // Build component analyses (rule-based first pass)
    const componentAnalyses = figmaData.components.map((comp) =>
      this.analyzeComponent(comp)
    );

    // AI pass — deep insights
    const aiResult = await this.runAIAnalysis(
      figmaData,
      componentAnalyses,
      liveScreenshot,
      figmaScreenshot
    );

    // Merge AI results into component analyses
    const mergedComponents = this.mergeAIIntoComponents(
      componentAnalyses,
      aiResult.componentInsights
    );

    // Accessibility checks
    const a11yIssues = await this.runAccessibilityAnalysis(figmaData, liveScreenshot);

    // Token drift checks
    const tokenIssues = this.analyzeTokenDrift(figmaData);

    // Calculate scores
    const summary = this.buildSummary(mergedComponents, a11yIssues);
    const overallScore = this.calculateOverallScore(mergedComponents, a11yIssues);

    return {
      runId,
      timestamp: new Date().toISOString(),
      figmaUrl: `https://www.figma.com/file/${figmaData.fileKey}`,
      figmaFileName: figmaData.fileName,
      frameName: figmaData.frameName,
      overallScore,
      summary,
      components: mergedComponents,
      accessibilityIssues: a11yIssues,
      designTokenIssues: tokenIssues,
      aiInsights: aiResult.overallInsights,
      recommendations: aiResult.recommendations,
    };
  }

  // ─── Rule-based component analysis ─────────────────────────────────────

  private analyzeComponent(comp: any): ComponentAnalysis {
    const issues: ComponentIssue[] = [];

    // Check sizing
    if (comp.boundingBox.width === 0 || comp.boundingBox.height === 0) {
      issues.push({
        type: 'sizing',
        severity: 'major',
        message: `Component "${comp.name}" has zero dimensions`,
        expected: 'Non-zero width and height',
        actual: `${comp.boundingBox.width}×${comp.boundingBox.height}`,
        suggestion: 'Check if the component is hidden or has no content',
      });
    }

    // Check typography
    if (comp.type === 'TEXT') {
      if (!comp.styles.fontFamily) {
        issues.push({
          type: 'typography',
          severity: 'minor',
          message: `Text component "${comp.name}" has no font family specified`,
          suggestion: 'Assign a font family from your design token system',
        });
      }
      if (!comp.styles.fontSize) {
        issues.push({
          type: 'typography',
          severity: 'minor',
          message: `Text component "${comp.name}" has no font size`,
          suggestion: 'Use a typography token for consistent sizing',
        });
      }
    }

    // Check fill/color
    if (['RECTANGLE', 'FRAME', 'COMPONENT'].includes(comp.type)) {
      if (!comp.styles.fill) {
        issues.push({
          type: 'color',
          severity: 'info',
          message: `Component "${comp.name}" has no fill color`,
          suggestion: 'Consider if this is intentional or a missing design spec',
        });
      }
    }

    // Check opacity
    if (comp.styles.opacity !== undefined && comp.styles.opacity < 0.3) {
      issues.push({
        type: 'accessibility',
        severity: 'major',
        message: `Component "${comp.name}" has very low opacity (${comp.styles.opacity})`,
        expected: 'Opacity > 0.3 for readable content',
        actual: String(comp.styles.opacity),
        suggestion: 'Low opacity may cause contrast/readability failures',
      });
    }

    // Recurse into children
    if (comp.children?.length) {
      for (const child of comp.children) {
        const childAnalysis = this.analyzeComponent(child);
        issues.push(...childAnalysis.issues.map((i) => ({
          ...i,
          message: `[${child.name}] ${i.message}`,
        })));
      }
    }

    const score = Math.max(0, 100 - issues.reduce((acc, i) => {
      if (i.severity === 'critical') return acc + 25;
      if (i.severity === 'major') return acc + 15;
      if (i.severity === 'minor') return acc + 5;
      return acc + 1;
    }, 0));

    return {
      componentId: comp.id,
      componentName: comp.name,
      componentType: comp.type,
      status: issues.some(i => i.severity === 'critical') ? 'fail'
        : issues.some(i => i.severity === 'major') ? 'warning'
        : issues.length === 0 ? 'pass'
        : 'warning',
      score,
      issues,
    };
  }

  // ─── AI analysis via Claude ─────────────────────────────────────────────

  private async runAIAnalysis(
    figmaData: FigmaDesignData,
    componentAnalyses: ComponentAnalysis[],
    liveScreenshot?: string,
    figmaScreenshot?: string
  ): Promise<{ componentInsights: Record<string, string[]>; overallInsights: string; recommendations: string[] }> {

    const prompt = this.buildAnalysisPrompt(figmaData, componentAnalyses);

    const messages: Anthropic.MessageParam[] = [];

    // If we have screenshots, include them
    if (figmaScreenshot || liveScreenshot) {
      const content: Anthropic.ContentBlockParam[] = [{ type: 'text', text: prompt }];

      if (figmaScreenshot) {
        content.push({
          type: 'image',
          source: { type: 'base64', media_type: 'image/png', data: figmaScreenshot },
        });
        content.push({ type: 'text', text: 'Above is the Figma design screenshot.' });
      }

      if (liveScreenshot) {
        content.push({
          type: 'image',
          source: { type: 'base64', media_type: 'image/png', data: liveScreenshot },
        });
        content.push({ type: 'text', text: 'Above is the live application screenshot.' });
      }

      messages.push({ role: 'user', content });
    } else {
      messages.push({ role: 'user', content: prompt });
    }

    const response = await this.client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 4000,
      system: `You are an expert UI/UX engineer and design systems specialist. 
Analyze Figma designs and identify issues with components. 
Always respond with valid JSON only — no markdown, no explanation outside JSON.`,
      messages,
    });

    const text = response.content
      .filter((b) => b.type === 'text')
      .map((b) => (b as Anthropic.TextBlock).text)
      .join('');

    try {
      const clean = text.replace(/```json|```/g, '').trim();
      return JSON.parse(clean);
    } catch {
      return {
        componentInsights: {},
        overallInsights: text,
        recommendations: ['Review components manually for detailed issues.'],
      };
    }
  }

  private buildAnalysisPrompt(figmaData: FigmaDesignData, componentAnalyses: ComponentAnalysis[]): string {
    return `
Analyze the following Figma design data and component analysis results.

FILE: ${figmaData.fileName}
FRAME: ${figmaData.frameName}

COMPONENTS (${figmaData.components.length} total):
${JSON.stringify(figmaData.components.slice(0, 20), null, 2)}

INITIAL RULE-BASED ISSUES:
${JSON.stringify(componentAnalyses.map(c => ({ name: c.componentName, score: c.score, issues: c.issues })), null, 2)}

DESIGN TOKENS:
${JSON.stringify(figmaData.designTokens, null, 2)}

Provide a thorough UI/UX analysis. Return ONLY this JSON structure:
{
  "componentInsights": {
    "<componentId>": ["<specific actionable insight>", ...]
  },
  "overallInsights": "<2-3 paragraph summary of the design quality, consistency, and key areas to improve>",
  "recommendations": [
    "<top recommendation 1>",
    "<top recommendation 2>",
    "<top recommendation 3>",
    "<top recommendation 4>",
    "<top recommendation 5>"
  ]
}`;
  }

  // ─── Accessibility analysis ─────────────────────────────────────────────

  private async runAccessibilityAnalysis(
    figmaData: FigmaDesignData,
    screenshot?: string
  ): Promise<AccessibilityIssue[]> {
    const issues: AccessibilityIssue[] = [];

    // Check text contrast (basic heuristic from design data)
    for (const comp of figmaData.components) {
      if (comp.type === 'TEXT' && comp.styles.fill) {
        // Flag very light text as potential contrast issue
        const hex = comp.styles.fill.replace('#', '');
        if (hex.length === 6) {
          const r = parseInt(hex.slice(0, 2), 16);
          const g = parseInt(hex.slice(2, 4), 16);
          const b = parseInt(hex.slice(4, 6), 16);
          const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

          if (luminance > 0.85) {
            issues.push({
              rule: 'WCAG 1.4.3 Contrast (Minimum)',
              severity: 'critical',
              element: comp.name,
              message: `Text color appears very light (estimated luminance: ${luminance.toFixed(2)})`,
              wcagCriteria: '1.4.3 AA',
              suggestion: 'Ensure text has at least 4.5:1 contrast ratio against its background',
            });
          }
        }
      }

      // Check for missing alt text on images
      if (comp.type === 'RECTANGLE' && comp.styles.fill === 'image') {
        issues.push({
          rule: 'WCAG 1.1.1 Non-text Content',
          severity: 'major',
          element: comp.name,
          message: 'Image component has no alt text defined in design',
          wcagCriteria: '1.1.1 A',
          suggestion: 'Add an accessibility annotation with alt text to this image in Figma',
        });
      }
    }

    // If we have a screenshot, ask Claude to do a deeper a11y check
    if (screenshot) {
      const aiIssues = await this.aiAccessibilityCheck(figmaData, screenshot);
      issues.push(...aiIssues);
    }

    return issues;
  }

  private async aiAccessibilityCheck(
    figmaData: FigmaDesignData,
    screenshot: string
  ): Promise<AccessibilityIssue[]> {
    try {
      const response = await this.client.messages.create({
        model: 'claude-opus-4-5',
        max_tokens: 2000,
        system: 'You are a WCAG accessibility expert. Analyze UI designs for accessibility issues. Return only JSON.',
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: 'image/png', data: screenshot },
            },
            {
              type: 'text',
              text: `Analyze this UI design from "${figmaData.fileName}" for WCAG 2.1 accessibility issues.
Return ONLY this JSON:
{
  "issues": [
    {
      "rule": "<WCAG rule name>",
      "severity": "critical|major|minor|info",
      "element": "<element description>",
      "message": "<specific issue>",
      "wcagCriteria": "<e.g. 1.4.3 AA>",
      "suggestion": "<fix suggestion>"
    }
  ]
}`,
            },
          ],
        }],
      });

      const text = response.content
        .filter((b) => b.type === 'text')
        .map((b) => (b as Anthropic.TextBlock).text)
        .join('');
      const clean = text.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(clean);
      return parsed.issues || [];
    } catch {
      return [];
    }
  }

  // ─── Design token drift ─────────────────────────────────────────────────

  private analyzeTokenDrift(figmaData: FigmaDesignData): DesignTokenIssue[] {
    const issues: DesignTokenIssue[] = [];

    // Check if components use non-token colors
    const tokenColors = new Set(Object.values(figmaData.designTokens.colors));

    for (const comp of figmaData.components) {
      if (comp.styles.fill && comp.styles.fill !== 'image') {
        if (tokenColors.size > 0 && !tokenColors.has(comp.styles.fill)) {
          issues.push({
            token: 'color',
            expected: `One of: ${Array.from(tokenColors).slice(0, 3).join(', ')}...`,
            actual: comp.styles.fill,
            usedIn: [comp.name],
            severity: 'minor',
          });
        }
      }
    }

    return issues;
  }

  // ─── Helpers ────────────────────────────────────────────────────────────

  private mergeAIIntoComponents(
    components: ComponentAnalysis[],
    insights: Record<string, string[]>
  ): ComponentAnalysis[] {
    return components.map((comp) => {
      const aiInsights = insights[comp.componentId] || [];
      const aiIssues: ComponentIssue[] = aiInsights.map((insight) => ({
        type: 'alignment' as const,
        severity: 'minor' as const,
        message: insight,
        suggestion: insight,
      }));

      return {
        ...comp,
        issues: [...comp.issues, ...aiIssues],
      };
    });
  }

  private buildSummary(
    components: ComponentAnalysis[],
    a11y: AccessibilityIssue[]
  ): AnalysisResult['summary'] {
    return {
      totalComponents: components.length,
      passed: components.filter((c) => c.status === 'pass').length,
      failed: components.filter((c) => c.status === 'fail').length,
      warnings: components.filter((c) => c.status === 'warning').length,
      missing: components.filter((c) => c.status === 'missing').length,
      criticalIssues:
        components.flatMap((c) => c.issues).filter((i) => i.severity === 'critical').length +
        a11y.filter((i) => i.severity === 'critical').length,
      majorIssues:
        components.flatMap((c) => c.issues).filter((i) => i.severity === 'major').length +
        a11y.filter((i) => i.severity === 'major').length,
      minorIssues:
        components.flatMap((c) => c.issues).filter((i) => i.severity === 'minor').length +
        a11y.filter((i) => i.severity === 'minor').length,
    };
  }

  private calculateOverallScore(
    components: ComponentAnalysis[],
    a11y: AccessibilityIssue[]
  ): number {
    if (components.length === 0) return 0;

    const componentScore =
      components.reduce((sum, c) => sum + c.score, 0) / components.length;

    const a11yPenalty = Math.min(
      30,
      a11y.reduce((acc, i) => {
        if (i.severity === 'critical') return acc + 10;
        if (i.severity === 'major') return acc + 5;
        return acc + 1;
      }, 0)
    );

    return Math.max(0, Math.round(componentScore - a11yPenalty));
  }
}
