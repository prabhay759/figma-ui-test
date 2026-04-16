import ora from 'ora';
import chalk from 'chalk';
import open from 'open';
import { FigmaMCPClient } from '../mcp/figmaClient.js';
import { DesignAnalyzer } from '../ai/analyzer.js';
import { generateHTMLReport } from '../report/generator.js';
import type { A11yOptions } from '../types/index.js';

export async function runA11y(options: A11yOptions): Promise<void> {
  const spinner = ora({ text: 'Starting accessibility check...', color: 'cyan' }).start();

  try {
    const figmaToken = options.token || process.env.FIGMA_ACCESS_TOKEN;
    const anthropicKey = options.anthropicKey || process.env.ANTHROPIC_API_KEY;

    if (!figmaToken) {
      spinner.fail(chalk.red('Figma access token required.'));
      process.exit(1);
    }

    spinner.text = 'Connecting to Figma MCP...';
    const client = new FigmaMCPClient({ figmaToken });
    await client.connect();

    spinner.text = 'Fetching design data...';
    const figmaData = await client.fetchDesignData(options.figmaUrl);
    await client.disconnect();

    spinner.text = 'Running Claude WCAG analysis...';
    const analyzer = new DesignAnalyzer(anthropicKey);

    // Run focused accessibility-only analysis
    const result = await analyzer.analyzeDesign(figmaData);

    // Filter to only a11y issues
    const a11yResult = {
      ...result,
      components: result.components.map(c => ({
        ...c,
        issues: c.issues.filter(i => i.type === 'accessibility' || i.type === 'contrast'),
      })),
    };

    spinner.text = 'Generating accessibility report...';
    const reportPath = generateHTMLReport(a11yResult, options.output || `a11y-report-${result.runId}.html`);

    spinner.succeed(chalk.cyan('Accessibility check complete!'));

    const critCount = result.accessibilityIssues.filter(i => i.severity === 'critical').length;
    const majorCount = result.accessibilityIssues.filter(i => i.severity === 'major').length;

    console.log(`\n ${chalk.red.bold(critCount)} critical  ${chalk.yellow.bold(majorCount)} major  ${chalk.dim(result.accessibilityIssues.length)} total a11y issues`);
    console.log('\n' + chalk.bold('Report:'), chalk.cyan(reportPath));

    if (options.open !== false) await open(reportPath);

  } catch (err: any) {
    spinner.fail(chalk.red(`Error: ${err?.message}`));
    process.exit(1);
  }
}
