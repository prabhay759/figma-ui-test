#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { runCompare } from './commands/compare.js';
import { runA11y } from './commands/a11y.js';
import { runTokens } from './commands/tokens.js';

// ─── ASCII Banner ─────────────────────────────────────────────────────────────

function printBanner(): void {
  console.log(chalk.green(`
  ███████╗██╗ ██████╗ ███╗   ███╗ █████╗
  ██╔════╝██║██╔════╝ ████╗ ████║██╔══██╗
  █████╗  ██║██║  ███╗██╔████╔██║███████║
  ██╔══╝  ██║██║   ██║██║╚██╔╝██║██╔══██║
  ██║     ██║╚██████╔╝██║ ╚═╝ ██║██║  ██║
  ╚═╝     ╚═╝ ╚═════╝ ╚═╝     ╚═╝╚═╝  ╚═╝`));
  console.log(chalk.dim('  figma-ui-test — UI/UX testing powered by Figma MCP + Claude AI\n'));
}

// ─── CLI Setup ────────────────────────────────────────────────────────────────

const program = new Command();

program
  .name('figma-ui-test')
  .description('UI/UX testing against Figma designs using MCP and Claude AI')
  .version('1.0.0')
  .addHelpText('before', () => {
    printBanner();
    return '';
  });

// ─── compare command ─────────────────────────────────────────────────────────

program
  .command('compare')
  .description('Compare a Figma design to a live frontend application')
  .requiredOption('-f, --figma-url <url>', 'Figma file or frame URL')
  .option('-a, --app-url <url>', 'Live application URL to compare against')
  .option('-o, --output <path>', 'Output HTML report path', 'uitest-report.html')
  .option('--no-open', 'Do not auto-open the report in browser')
  .option('--token <token>', 'Figma access token (overrides FIGMA_ACCESS_TOKEN env)')
  .option('--anthropic-key <key>', 'Anthropic API key (overrides ANTHROPIC_API_KEY env)')
  .option('-v, --verbose', 'Verbose output')
  .action(async (opts) => {
    printBanner();
    await runCompare({
      figmaUrl: opts.figmaUrl,
      appUrl: opts.appUrl,
      output: opts.output,
      open: opts.open,
      token: opts.token,
      anthropicKey: opts.anthropicKey,
      verbose: opts.verbose,
    });
  });

// ─── a11y command ────────────────────────────────────────────────────────────

program
  .command('a11y')
  .description('Run WCAG 2.1 accessibility analysis on a Figma design')
  .requiredOption('-f, --figma-url <url>', 'Figma file or frame URL')
  .option('-o, --output <path>', 'Output HTML report path', 'a11y-report.html')
  .option('--no-open', 'Do not auto-open the report in browser')
  .option('--token <token>', 'Figma access token')
  .option('--anthropic-key <key>', 'Anthropic API key')
  .action(async (opts) => {
    printBanner();
    await runA11y({
      figmaUrl: opts.figmaUrl,
      output: opts.output,
      open: opts.open,
      token: opts.token,
      anthropicKey: opts.anthropicKey,
    });
  });

// ─── tokens command ──────────────────────────────────────────────────────────

program
  .command('tokens')
  .description('Extract and validate design tokens from a Figma file')
  .requiredOption('-f, --figma-url <url>', 'Figma file URL')
  .option('-c, --css <path>', 'CSS file to compare tokens against')
  .option('-o, --output <path>', 'Output report path')
  .option('--token <token>', 'Figma access token')
  .action(async (opts) => {
    printBanner();
    await runTokens({
      figmaUrl: opts.figmaUrl,
      css: opts.css,
      output: opts.output,
      token: opts.token,
    });
  });

// ─── Parse ───────────────────────────────────────────────────────────────────

program.parse(process.argv);

if (!process.argv.slice(2).length) {
  printBanner();
  program.outputHelp();
}
