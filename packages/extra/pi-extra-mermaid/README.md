# @adexaja/pi-extra-mermaid

Render Mermaid diagrams as images in Pi's TUI. The extension registers `render_mermaid`, which Pi can call after creating a diagram, and keeps `/mermaid` for manual rendering.

## Install

```sh
pi install npm:@adexaja/pi-extra-mermaid
```

After the package is published, reload Pi and ask it to create and show a Mermaid diagram, for example: “Create a login sequence diagram and render it here.”

If you already load a standalone copy from `~/.pi/agent/extensions/mermaid.ts`, remove that copy before installing this package to avoid duplicate tool registration.

## Requirements

- Pi's interactive TUI and a terminal with Kitty or iTerm2 inline-image support (other terminals show Pi's fallback).
- Mermaid CLI is installed as a package dependency. It uses Puppeteer/Chrome to render images. Puppeteer's browser must be installed, or set `PUPPETEER_EXECUTABLE_PATH` to an available Chrome/Chromium executable.

The renderer uses temporary source and PNG files and removes them after the image is loaded into Pi. Diagrams use a white background for visibility in dark terminals.

## Manual command

- `/mermaid` opens an editor for Mermaid source.
- `/mermaid path/to/diagram.mmd` renders an existing file.

## Publish

From this directory, run `npm pack --dry-run` to inspect the package, then `npm publish --access public` (requires npm publish permissions for the `@arhen` scope).
