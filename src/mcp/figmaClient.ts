import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type { FigmaDesignData, FigmaComponent, DesignTokens, MCPFigmaConfig } from '../types/index.js';

// ─── Figma URL Parser ─────────────────────────────────────────────────────────

export function parseFigmaUrl(url: string): { fileKey: string; nodeId?: string } {
  // Handles formats:
  // https://www.figma.com/file/KEY/Name?node-id=X
  // https://www.figma.com/design/KEY/Name?node-id=X
  const match = url.match(/figma\.com\/(?:file|design)\/([a-zA-Z0-9]+)/);
  if (!match) throw new Error(`Invalid Figma URL: ${url}`);

  const fileKey = match[1];
  const nodeMatch = url.match(/node-id=([^&]+)/);
  const nodeId = nodeMatch ? decodeURIComponent(nodeMatch[1]) : undefined;

  return { fileKey, nodeId };
}

// ─── MCP Figma Client ─────────────────────────────────────────────────────────

export class FigmaMCPClient {
  private client: Client;
  private transport: StdioClientTransport | null = null;
  private config: MCPFigmaConfig;

  constructor(config: MCPFigmaConfig) {
    this.config = config;
    this.client = new Client(
      { name: 'figma-uitest', version: '1.0.0' },
      { capabilities: {} }
    );
  }

  async connect(): Promise<void> {
    // Use the official Figma MCP server or community figma-mcp server
    const serverCommand = this.config.serverCommand || 'npx';
    const serverArgs = this.config.serverCommand
      ? []
      : ['-y', '@figma/mcp-server-figma'];

    this.transport = new StdioClientTransport({
      command: serverCommand,
      args: serverArgs,
      env: {
        ...process.env,
        FIGMA_ACCESS_TOKEN: this.config.figmaToken,
      },
    });

    await this.client.connect(this.transport);
  }

  async disconnect(): Promise<void> {
    await this.client.close();
  }

  // ─── Fetch file metadata ─────────────────────────────────────────────────

  async getFileData(fileKey: string): Promise<{ name: string; frames: any[] }> {
    const result = await this.client.callTool({
      name: 'get_file',
      arguments: { file_key: fileKey },
    });

    const content = result.content as Array<{ type: string; text: string }>;
    const data = JSON.parse(content[0].text);
    return data;
  }

  // ─── Fetch a specific frame/node ─────────────────────────────────────────

  async getNode(fileKey: string, nodeId: string): Promise<any> {
    const result = await this.client.callTool({
      name: 'get_node',
      arguments: { file_key: fileKey, node_id: nodeId },
    });

    const content = result.content as Array<{ type: string; text: string }>;
    return JSON.parse(content[0].text);
  }

  // ─── Fetch design components ─────────────────────────────────────────────

  async getComponents(fileKey: string): Promise<any[]> {
    const result = await this.client.callTool({
      name: 'get_components',
      arguments: { file_key: fileKey },
    });

    const content = result.content as Array<{ type: string; text: string }>;
    const data = JSON.parse(content[0].text);
    return data.components || [];
  }

  // ─── Fetch styles/tokens ─────────────────────────────────────────────────

  async getStyles(fileKey: string): Promise<any> {
    const result = await this.client.callTool({
      name: 'get_styles',
      arguments: { file_key: fileKey },
    });

    const content = result.content as Array<{ type: string; text: string }>;
    return JSON.parse(content[0].text);
  }

  // ─── Full design data assembly ────────────────────────────────────────────

  async fetchDesignData(figmaUrl: string): Promise<FigmaDesignData> {
    const { fileKey, nodeId } = parseFigmaUrl(figmaUrl);

    // Get file metadata
    const fileData = await this.getFileData(fileKey);

    // Get components
    const rawComponents = await this.getComponents(fileKey);

    // Get styles
    const rawStyles = await this.getStyles(fileKey);

    // Get specific frame if nodeId given
    let frameData: any = null;
    let frameName = 'Main Frame';
    if (nodeId) {
      frameData = await this.getNode(fileKey, nodeId);
      frameName = frameData?.name || 'Frame';
    }

    // Parse and normalize
    const components = this.normalizeComponents(
      frameData?.children || rawComponents
    );
    const designTokens = this.extractDesignTokens(rawStyles);

    return {
      fileKey,
      fileName: fileData.name,
      frameId: nodeId || 'root',
      frameName,
      components,
      designTokens,
    };
  }

  // ─── Normalizers ─────────────────────────────────────────────────────────

  private normalizeComponents(raw: any[]): FigmaComponent[] {
    if (!Array.isArray(raw)) return [];

    return raw.map((node: any) => ({
      id: node.id || '',
      name: node.name || 'Unnamed',
      type: node.type || 'UNKNOWN',
      boundingBox: {
        x: node.absoluteBoundingBox?.x ?? 0,
        y: node.absoluteBoundingBox?.y ?? 0,
        width: node.absoluteBoundingBox?.width ?? 0,
        height: node.absoluteBoundingBox?.height ?? 0,
      },
      styles: this.extractNodeStyles(node),
      children: node.children ? this.normalizeComponents(node.children) : undefined,
      text: node.type === 'TEXT' ? node.characters : undefined,
    }));
  }

  private extractNodeStyles(node: any): FigmaComponent['styles'] {
    const fills = node.fills?.[0];
    const strokes = node.strokes?.[0];
    const style = node.style || {};

    return {
      fill: fills?.color
        ? this.rgbaToHex(fills.color)
        : fills?.type === 'IMAGE'
        ? 'image'
        : undefined,
      stroke: strokes?.color ? this.rgbaToHex(strokes.color) : undefined,
      fontSize: style.fontSize,
      fontFamily: style.fontFamily,
      fontWeight: style.fontWeight,
      lineHeight:
        style.lineHeightPx || style.lineHeightPercent
          ? `${style.lineHeightPx || style.lineHeightPercent}${style.lineHeightPx ? 'px' : '%'}`
          : undefined,
      letterSpacing: style.letterSpacing,
      opacity: node.opacity,
      borderRadius: node.cornerRadius,
    };
  }

  private extractDesignTokens(rawStyles: any): DesignTokens {
    const tokens: DesignTokens = {
      colors: {},
      typography: {},
      spacing: {},
      borderRadius: {},
    };

    if (!rawStyles?.meta?.styles) return tokens;

    for (const [, style] of Object.entries<any>(rawStyles.meta.styles)) {
      if (style.style_type === 'FILL' && style.description) {
        tokens.colors[style.name] = style.description;
      }
      if (style.style_type === 'TEXT') {
        tokens.typography[style.name] = {
          fontFamily: style.description || 'Unknown',
          fontSize: 16,
          fontWeight: 400,
          lineHeight: '1.5',
        };
      }
    }

    return tokens;
  }

  private rgbaToHex(color: { r: number; g: number; b: number; a?: number }): string {
    const toHex = (v: number) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0');
    const alpha =
      color.a !== undefined && color.a < 1 ? toHex(color.a) : '';
    return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}${alpha}`;
  }
}
