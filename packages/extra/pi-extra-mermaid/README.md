# @adexaja/pi-extra-mermaid

Render Mermaid diagrams as images in Pi's interactive TUI.

## Install

```sh
pi install npm:@adexaja/pi-extra-mermaid
```

## Usage

Ask Pi to create and show a Mermaid diagram; it can use the `render_mermaid` tool. You can also run `/mermaid` to enter Mermaid source, or `/mermaid path/to/diagram.mmd` to render a file.

## Requirements

Mermaid CLI (`@mermaid-js/mermaid-cli`) uses Puppeteer to render diagrams. Install a Puppeteer browser, or set `PUPPETEER_EXECUTABLE_PATH` to a Chrome/Chromium executable. Pi must be running in its interactive TUI to display the image.
