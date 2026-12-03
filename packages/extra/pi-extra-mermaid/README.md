# @adexaja/pi-extra-mermaid

Render Mermaid diagrams as inline images in the conversation.

## Install

```sh
pi install npm:@adexaja/pi-extra-mermaid
```

## Usage

Ask Pi to create and show a Mermaid diagram; the `render_mermaid` tool returns the image inline in the conversation. You can also run `/mermaid` in the interactive TUI to enter Mermaid source, or `/mermaid path/to/diagram.mmd` to open a rendered file.

## Requirements

Mermaid CLI (`@mermaid-js/mermaid-cli`) uses Puppeteer to render diagrams. Install a Puppeteer browser, or set `PUPPETEER_EXECUTABLE_PATH` to a Chrome/Chromium executable. The `/mermaid` command requires Pi's interactive TUI.
