import ora from 'ora';
import chalk from 'chalk';
import open from 'open';
import { FigmaMCPClient } from '../mcp/figmaClient.js';
import { DesignAnalyzer } from '../ai/analyzer.js';
import { generateHTMLReport } from '../report/generator.js';
import type { CompareOptions } from '../types/index.js';

// ─── Screenshot helper (optional Puppeteer capture) ──────────────────────────

async function captureScreenshot(url: string): Promise<string | undefined> {
  try {
    const puppeteer = await import('puppeteer');
    const browser = await puppeteer.default.launch({ headless: true });
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    const screenshot = await page.screenshot({ encoding: 'base64', type: 'png' });
    await browser.close();
    return screenshot as string;
  } catch {
    return undefined;
  }
}

// ─── Compare command ──────────────────────────────────────────────────────────

export async function runCompare(options: CompareOptions): Promise<void> {
  const spinner = ora({ text: 'Initializing...', color: 'green' }).start();

  try {
    // 1. Validate inputs
    const figmaToken = options.token || process.env.FIGMA_ACCESS_TOKEN;
    const anthropicKey = options.anthropicKey || process.env.ANTHROPIC_API_KEY;

    if (!figmaToken) {
      spinner.fail(chalk.red('Figma access token required. Set FIGMA_ACCESS_TOKEN env or use --token'));
      process.exit(1);
    }

    if (!anthropicKey) {
      spinner.fail(chalk.red('Anthropic API key required. Set ANTHROPIC_API_KEY env or use --anthropic-key'));
      process.exit(1);
    }

    // 2. Connect to Figma MCP
    spinner.text = 'Connecting to Figma MCP server...';
    const figmaClient = new FigmaMCPClient({ figmaToken });
    await figmaClient.connect();

    // 3. Fetch design data
    spinner.text = 'Fetching Figma design data...';
    const figmaData = await figmaClient.fetchDesignData(options.figmaUrl);
    await figmaClient.disconnect();

    if (options.verbose) {
      spinner.info(chalk.dim(`  → Found ${figmaData.components.length} components in "${figmaData.frameName}"`));
    }

    // 4. Capture live screenshot (if URL provided)
    let liveScreenshot: string | undefined;
    if (options.appUrl) {
      spinner.text = `Capturing live app screenshot from ${options.appUrl}...`;
      liveScreenshot = await captureScreenshot(options.appUrl);
      if (liveScreenshot && options.verbose) {
        spinner.info(chalk.dim('  → Live screenshot captured'));
      }
    }

    // 5. Run AI analysis
    spinner.text = 'Running Claude AI analysis...';
    const analyzer = new DesignAnalyzer(anthropicKey);
    const result = await analyzer.analyzeDesign(figmaData, liveScreenshot);

    // 6. Generate HTML report
    spinner.text = 'Generating HTML report...';
    const reportPath = generateHTMLReport(result, options.output);

    spinner.succeed(chalk.green('Analysis complete!'));

    // 7. Print summary to terminal
    printSummary(result);

    console.log('\n' + chalk.bold('Report saved to:'), chalk.cyan(reportPath));

    // 8. Auto-open report
    if (options.open !== false) {
      await open(reportPath);
    }

  } catch (err: any) {
    spinner.fail(chalk.red(`Error: ${err?.message || err}`));
    if (options.verbose) {
      console.error(err);
    }
    process.exit(1);
  }
}

// ─── Terminal summary printer ─────────────────────────────────────────────────

function printSummary(result: any): void {
  const scoreColor = result.overallScore >= 80 ? chalk.green
    : result.overallScore >= 60 ? chalk.yellow
    : chalk.red;

  console.log('\n' + chalk.bold.white('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
  console.log(chalk.bold.white(' figma-uitest · Analysis Summary'));
  console.log(chalk.bold.white('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
  console.log(chalk.dim(` Run ID: ${result.runId} · ${result.figmaFileName}`));
  console.log('');
  console.log(` Overall Score  ${scoreColor.bold(result.overallScore + '/100')}`);
  console.log('');
  console.log(` ${chalk.green('✓')} Passed       ${chalk.green.bold(result.summary.passed)}`);
  console.log(` ${chalk.red('✗')} Failed       ${chalk.red.bold(result.summary.failed)}`);
  console.log(` ${chalk.yellow('⚠')} Warnings     ${chalk.yellow.bold(result.summary.warnings)}`);
  console.log('');
  console.log(` ${chalk.red('●')} Critical     ${chalk.red.bold(result.summary.criticalIssues)}`);
  console.log(` ${chalk.yellow('●')} Major        ${chalk.yellow.bold(result.summary.majorIssues)}`);
  console.log(` ${chalk.dim('●')} Minor        ${chalk.dim(result.summary.minorIssues)}`);
  console.log('');

  if (result.accessibilityIssues.length > 0) {
    console.log(` ${chalk.cyan('⊕')} A11y Issues  ${chalk.cyan.bold(result.accessibilityIssues.length)}`);
  }
  console.log(chalk.bold.white('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
}
