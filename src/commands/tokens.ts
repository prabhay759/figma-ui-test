import ora from 'ora';
import chalk from 'chalk';
import { readFileSync } from 'fs';
import { FigmaMCPClient } from '../mcp/figmaClient.js';
import { generateHTMLReport } from '../report/generator.js';
import type { TokensOptions } from '../types/index.js';

export async function runTokens(options: TokensOptions): Promise<void> {
  const spinner = ora({ text: 'Extracting design tokens...', color: 'yellow' }).start();

  try {
    const figmaToken = options.token || process.env.FIGMA_ACCESS_TOKEN;

    if (!figmaToken) {
      spinner.fail(chalk.red('Figma access token required.'));
      process.exit(1);
    }

    spinner.text = 'Connecting to Figma MCP...';
    const client = new FigmaMCPClient({ figmaToken });
    await client.connect();

    spinner.text = 'Fetching design tokens from Figma...';
    const figmaData = await client.fetchDesignData(options.figmaUrl);
    await client.disconnect();

    const tokens = figmaData.designTokens;

    // If CSS file provided, compare against it
    if (options.css) {
      spinner.text = `Comparing against ${options.css}...`;
      const cssContent = readFileSync(options.css, 'utf-8');
      const driftIssues = compareCSSToTokens(cssContent, tokens);

      spinner.succeed(chalk.yellow(`Found ${driftIssues.length} token drift(s)`));
      driftIssues.forEach(d => {
        console.log(`  ${chalk.yellow('⚠')} ${chalk.bold(d.token)}: expected ${chalk.green(d.expected)}, got ${chalk.red(d.actual)}`);
      });
    } else {
      // Just print extracted tokens
      spinner.succeed(chalk.yellow('Design tokens extracted'));

      console.log('\n' + chalk.bold('Colors:'));
      Object.entries(tokens.colors).forEach(([name, value]) => {
        console.log(`  ${chalk.dim(name.padEnd(30))} ${chalk.hex(value.startsWith('#') ? value : '#888')(value)}`);
      });

      console.log('\n' + chalk.bold('Typography:'));
      Object.entries(tokens.typography).forEach(([name, token]) => {
        console.log(`  ${chalk.dim(name.padEnd(30))} ${token.fontFamily} ${token.fontSize}px`);
      });
    }

  } catch (err: any) {
    spinner.fail(chalk.red(`Error: ${err?.message}`));
    process.exit(1);
  }
}

function compareCSSToTokens(css: string, tokens: any): any[] {
  const issues: any[] = [];

  // Extract CSS custom property values
  const cssVars: Record<string, string> = {};
  const varRegex = /--([\w-]+)\s*:\s*([^;]+);/g;
  let match;
  while ((match = varRegex.exec(css)) !== null) {
    cssVars[match[1]] = match[2].trim();
  }

  // Compare colors
  for (const [name, value] of Object.entries(tokens.colors)) {
    const cssKey = name.toLowerCase().replace(/\s+/g, '-');
    if (cssVars[cssKey] && cssVars[cssKey] !== value) {
      issues.push({
        token: `color/${name}`,
        expected: value,
        actual: cssVars[cssKey],
        usedIn: [`--${cssKey}`],
        severity: 'minor',
      });
    }
  }

  return issues;
}
