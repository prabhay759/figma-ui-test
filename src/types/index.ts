// ─── Figma Types ─────────────────────────────────────────────────────────────

export interface FigmaComponent {
  id: string;
  name: string;
  type: string;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  styles: {
    fill?: string;
    stroke?: string;
    fontSize?: number;
    fontFamily?: string;
    fontWeight?: number | string;
    lineHeight?: number | string;
    letterSpacing?: number | string;
    opacity?: number;
    borderRadius?: number;
    padding?: string;
  };
  children?: FigmaComponent[];
  text?: string;
  imageUrl?: string;
}

export interface FigmaDesignData {
  fileKey: string;
  fileName: string;
  frameId: string;
  frameName: string;
  components: FigmaComponent[];
  designTokens: DesignTokens;
  screenshot?: string; // base64
}

export interface DesignTokens {
  colors: Record<string, string>;
  typography: Record<string, TypographyToken>;
  spacing: Record<string, number>;
  borderRadius: Record<string, number>;
}

export interface TypographyToken {
  fontFamily: string;
  fontSize: number;
  fontWeight: number | string;
  lineHeight: number | string;
}

// ─── Analysis Types ───────────────────────────────────────────────────────────

export type IssueSeverity = 'critical' | 'major' | 'minor' | 'info';

export interface ComponentIssue {
  type: 'spacing' | 'color' | 'typography' | 'sizing' | 'alignment' | 'missing' | 'extra' | 'accessibility' | 'contrast';
  severity: IssueSeverity;
  message: string;
  expected?: string;
  actual?: string;
  suggestion?: string;
}

export interface ComponentAnalysis {
  componentId: string;
  componentName: string;
  componentType: string;
  status: 'pass' | 'fail' | 'warning' | 'missing';
  score: number; // 0–100
  issues: ComponentIssue[];
  figmaScreenshot?: string;
  liveScreenshot?: string;
}

export interface AnalysisResult {
  runId: string;
  timestamp: string;
  figmaUrl: string;
  appUrl?: string;
  figmaFileName: string;
  frameName: string;
  overallScore: number;
  summary: {
    totalComponents: number;
    passed: number;
    failed: number;
    warnings: number;
    missing: number;
    criticalIssues: number;
    majorIssues: number;
    minorIssues: number;
  };
  components: ComponentAnalysis[];
  accessibilityIssues: AccessibilityIssue[];
  designTokenIssues: DesignTokenIssue[];
  aiInsights: string;
  recommendations: string[];
}

export interface AccessibilityIssue {
  rule: string;
  severity: IssueSeverity;
  element: string;
  message: string;
  wcagCriteria?: string;
  suggestion: string;
}

export interface DesignTokenIssue {
  token: string;
  expected: string;
  actual: string;
  usedIn: string[];
  severity: IssueSeverity;
}

// ─── CLI Config Types ─────────────────────────────────────────────────────────

export interface CompareOptions {
  figmaUrl: string;
  appUrl?: string;
  output?: string;
  open?: boolean;
  token?: string;
  anthropicKey?: string;
  verbose?: boolean;
}

export interface A11yOptions {
  figmaUrl: string;
  output?: string;
  open?: boolean;
  token?: string;
  anthropicKey?: string;
}

export interface TokensOptions {
  figmaUrl: string;
  css?: string;
  output?: string;
  token?: string;
}

// ─── MCP Types ────────────────────────────────────────────────────────────────

export interface MCPFigmaConfig {
  figmaToken: string;
  serverCommand?: string;
}
