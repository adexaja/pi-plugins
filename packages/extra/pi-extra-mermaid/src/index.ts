import { execFile } from "node:child_process";
import { access, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { createRequire } from "node:module";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { Image } from "@earendil-works/pi-tui";
import { Type } from "typebox";

const execFileAsync = promisify(execFile);
const extensionRequire = createRequire(import.meta.url);
const MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

function mermaidCli(): { command: string; args: string[] } {
  try {
    const entry = extensionRequire.resolve("@mermaid-js/mermaid-cli");
    return { command: process.execPath, args: [join(dirname(entry), "cli.js")] };
  } catch {
    return { command: "mmdc", args: [] };
  }
}

async function renderMermaid(
  sourceText: string | undefined,
  sourcePath: string | undefined,
  filename: string,
  cwd: string,
  signal?: AbortSignal,
): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), "pi-mermaid-"));
  const input = sourcePath ?? join(dir, filename);
  const output = join(dir, "diagram.png");
  try {
    if (sourceText !== undefined) await writeFile(input, sourceText);
    const browser = process.env.PUPPETEER_EXECUTABLE_PATH ?? (process.platform === "darwin"
      ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
      : undefined);
    const puppeteerArgs: string[] = [];
    if (browser) {
      try {
        await access(browser);
        const config = join(dir, "puppeteer.json");
        await writeFile(config, JSON.stringify({ executablePath: browser, args: [] }));
        puppeteerArgs.push("-p", config);
      } catch {
        // Fall back to Puppeteer's bundled browser.
      }
    }
    const cli = mermaidCli();
    await execFileAsync(cli.command, [...cli.args, ...puppeteerArgs, "-i", input, "-o", output, "-b", "white"], {
      cwd,
      timeout: 60_000,
      maxBuffer: 1024 * 1024,
      signal,
    });
    if ((await stat(output)).size > MAX_OUTPUT_BYTES) throw new Error("Rendered image exceeds 20 MB");
    return await readFile(output);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function showMermaid(png: Buffer, filename: string, ctx: ExtensionContext): Promise<void> {
  await ctx.ui.custom((_tui, theme, keybindings, done) => {
    const image = new Image(png.toString("base64"), "image/png", {
      fallbackColor: (text) => theme.fg("dim", text),
    }, {
      filename,
      maxWidthCells: 120,
      maxHeightCells: 40,
    });
    return {
      render(width: number) {
        return [...image.render(width), theme.fg("dim", "Esc to close")];
      },
      handleInput(data: string) {
        if (keybindings.matches(data, "tui.select.cancel")) done(undefined);
      },
      invalidate() {
        image.invalidate();
      },
    };
  });
}

function renderError(error: unknown): string {
  if (error instanceof Error && "code" in error && error.code === "ENOENT") {
    return "Mermaid CLI not found; install @mermaid-js/mermaid-cli or add mmdc to PATH";
  }
  return error instanceof Error ? error.message : String(error);
}

export default function (pi: ExtensionAPI) {
  pi.registerTool({
    name: "render_mermaid",
    label: "Render Mermaid",
    description: "Render Mermaid source as an image in Pi's TUI. Use when the user asks you to create and show a Mermaid diagram.",
    promptSnippet: "Render Mermaid source as an image in the Pi TUI",
    promptGuidelines: [
      "Use render_mermaid after creating Mermaid source when the user asks to see or render the diagram.",
    ],
    parameters: Type.Object({
      source: Type.String({ description: "Complete Mermaid diagram source code" }),
    }),
    async execute(_toolCallId, params, signal, _onUpdate, ctx) {
      if (ctx.mode !== "tui") {
        return { content: [{ type: "text", text: "Rendering Mermaid images requires Pi's interactive TUI." }], details: {}, isError: true };
      }
      try {
        const png = await renderMermaid(params.source, undefined, "diagram.mmd", ctx.cwd, signal);
        await showMermaid(png, "diagram.mmd", ctx);
        return { content: [{ type: "text", text: "Rendered and displayed the Mermaid diagram in Pi." }], details: {} };
      } catch (error) {
        return { content: [{ type: "text", text: `Could not render Mermaid: ${renderError(error)}` }], details: {}, isError: true };
      }
    },
  });

  pi.registerCommand("mermaid", {
    description: "Render Mermaid in Pi; pass a file or enter source",
    handler: async (args, ctx) => {
      if (ctx.mode !== "tui") {
        ctx.ui.notify("/mermaid requires Pi's interactive TUI", "error");
        return;
      }

      let sourceText: string | undefined;
      const sourcePath = args.trim() ? resolve(ctx.cwd, args.trim()) : undefined;
      const filename = sourcePath ? basename(sourcePath) : "diagram.mmd";
      if (!sourcePath) {
        sourceText = await ctx.ui.editor("Mermaid source", "sequenceDiagram\n  Alice->>Bob: Hello");
        if (!sourceText?.trim()) return;
      }

      try {
        const png = await renderMermaid(sourceText, sourcePath, filename, ctx.cwd, ctx.signal);
        await showMermaid(png, filename, ctx);
      } catch (error) {
        ctx.ui.notify(`Could not render ${filename}: ${renderError(error)}`, "error");
      }
    },
  });
}
