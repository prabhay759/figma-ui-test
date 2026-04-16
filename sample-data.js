// Quick script to generate a preview report
const result = {
  runId: "A3F7B2",
  timestamp: new Date().toISOString(),
  figmaUrl: "https://www.figma.com/file/ABC123/MyDesignSystem",
  appUrl: "https://myapp.com",
  figmaFileName: "MyApp Design System",
  frameName: "Dashboard · Home Screen",
  overallScore: 74,
  summary: {
    totalComponents: 12,
    passed: 6,
    failed: 2,
    warnings: 4,
    missing: 0,
    criticalIssues: 2,
    majorIssues: 5,
    minorIssues: 8,
  },
  components: [
    {
      componentId: "1:23",
      componentName: "NavBar",
      componentType: "FRAME",
      status: "warning",
      score: 72,
      issues: [
        { type: "spacing", severity: "major", message: "NavBar height is 56px in Figma but renders as 48px in live app", expected: "56px", actual: "48px", suggestion: "Set height: 56px on your .navbar class" },
        { type: "color", severity: "minor", message: "Background color is slightly off from design token", expected: "#1A1A2E", actual: "#1A1A30", suggestion: "Use the --color-nav-bg CSS variable from your tokens file" },
      ],
    },
    {
      componentId: "1:45",
      componentName: "PrimaryButton",
      componentType: "COMPONENT",
      status: "fail",
      score: 38,
      issues: [
        { type: "typography", severity: "critical", message: "Button font weight is 400 but Figma specifies 700 (Bold)", expected: "700", actual: "400", suggestion: "Add font-weight: 700 to your .btn-primary class" },
        { type: "sizing", severity: "major", message: "Border radius is 4px but design specifies 8px", expected: "8px", actual: "4px", suggestion: "Update border-radius to 8px" },
        { type: "color", severity: "major", message: "Hover state color missing — no hover effect defined in CSS", expected: "#0056CC", actual: "none", suggestion: "Add :hover { background: #0056CC } to button styles" },
      ],
    },
    {
      componentId: "1:67",
      componentName: "MetricCard",
      componentType: "FRAME",
      status: "pass",
      score: 95,
      issues: [
        { type: "spacing", severity: "minor", message: "Inner padding is 23px vs specified 24px", expected: "24px", actual: "23px", suggestion: "Minor rounding issue — update to exactly 24px" },
      ],
    },
    {
      componentId: "1:89",
      componentName: "DataTable",
      componentType: "FRAME",
      status: "fail",
      score: 42,
      issues: [
        { type: "accessibility", severity: "critical", message: "Table has no header row with proper scope attributes in the live implementation", suggestion: "Add <th scope='col'> to all column headers" },
        { type: "typography", severity: "major", message: "Table body font size is 12px but Figma specifies 14px", expected: "14px", actual: "12px", suggestion: "Update td font-size to 14px" },
      ],
    },
    {
      componentId: "1:102",
      componentName: "SidebarNav",
      componentType: "COMPONENT",
      status: "warning",
      score: 68,
      issues: [
        { type: "alignment", severity: "major", message: "Nav items are left-aligned but design shows 16px left padding", expected: "padding-left: 16px", actual: "padding-left: 8px", suggestion: "Update sidebar item padding" },
        { type: "color", severity: "minor", message: "Active state indicator color differs slightly", expected: "#3B82F6", actual: "#4285F4", suggestion: "Replace Google Blue with your design token blue" },
      ],
    },
    {
      componentId: "1:120",
      componentName: "UserAvatar",
      componentType: "COMPONENT",
      status: "pass",
      score: 100,
      issues: [],
    },
    {
      componentId: "1:135",
      componentName: "SearchInput",
      componentType: "FRAME",
      status: "warning",
      score: 70,
      issues: [
        { type: "sizing", severity: "major", message: "Input height is 36px but Figma specifies 40px", expected: "40px", actual: "36px", suggestion: "Set height: 40px on search input" },
        { type: "typography", severity: "minor", message: "Placeholder text color contrast may be too low", suggestion: "Use #6B7280 or darker for placeholder text" },
      ],
    },
  ],
  accessibilityIssues: [
    { rule: "WCAG 1.4.3 Contrast (Minimum)", severity: "critical", element: "PrimaryButton label text", message: "White text on #5B8CFF button may not meet 4.5:1 ratio at small sizes", wcagCriteria: "1.4.3 AA", suggestion: "Darken button background to #3B6FE8 or use larger font size" },
    { rule: "WCAG 1.1.1 Non-text Content", severity: "major", element: "UserAvatar image", message: "Profile image has no alt text annotation in the design", wcagCriteria: "1.1.1 A", suggestion: "Add alt text annotation to the image component in Figma" },
    { rule: "WCAG 2.4.7 Focus Visible", severity: "major", element: "SidebarNav links", message: "No visible focus ring specified for keyboard navigation", wcagCriteria: "2.4.7 AA", suggestion: "Add focus-visible: outline styles to nav links" },
    { rule: "WCAG 1.4.11 Non-text Contrast", severity: "minor", element: "SearchInput border", message: "Input border color #D1D5DB may not meet 3:1 ratio against white background", wcagCriteria: "1.4.11 AA", suggestion: "Darken border to #9CA3AF or #6B7280" },
  ],
  designTokenIssues: [
    { token: "color", expected: "One of: #1A1A2E, #3B82F6, #F3F4F6...", actual: "#4285F4", usedIn: ["SidebarNav active state"], severity: "minor" },
    { token: "color", expected: "One of: #1A1A2E, #3B82F6, #F3F4F6...", actual: "#5B8CFF", usedIn: ["PrimaryButton background"], severity: "minor" },
  ],
  aiInsights: "The overall design implementation shows solid foundational alignment with the Figma specs, with most structural components correctly translated. However, there are two systemic issues worth addressing as a priority.\n\nFirst, typography inconsistencies appear across multiple components — particularly with font weights. The PrimaryButton and MetricCard both show font-weight drift, suggesting the design token for typography weights may not be consistently consumed in the CSS layer. This is likely a missing CSS variable reference rather than intentional design deviation.\n\nSecond, interactive states (hover, focus, active) are underspecified in the live implementation relative to what the Figma design describes. This is a common issue in design-to-code handoff and can be addressed by running a dedicated interaction states audit pass with the design team.",
  recommendations: [
    "Audit all button components for consistent font-weight application — create a global .btn base class that enforces the design token",
    "Define and implement all interactive states (hover, focus, active, disabled) for every interactive component before production launch",
    "Run a full WCAG contrast audit — focus on PrimaryButton and light text components which are closest to the minimum ratio",
    "Standardize spacing using CSS custom properties — the 1px rounding errors in MetricCard and NavBar suggest manual pixel values are being used instead of tokens",
    "Add accessibility annotations to all image components in Figma to ensure alt text is specified at design time, not as an afterthought in development",
  ],
};

module.exports = result;
