import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import { Image, MouseRegion } from "@earendil-works/pi-tui";

export async function showMermaid(png: Buffer, filename: string, ctx: ExtensionContext): Promise<void> {
  await ctx.ui.custom((tui, theme, keybindings, done) => {
    const base64 = png.toString("base64");
    const imageTheme = { fallbackColor: (text: string) => theme.fg("dim", text) };
    const image = new Image(base64, "image/png", imageTheme, {
      filename,
      maxWidthCells: 120,
      maxHeightCells: 40,
    });
    return {
      render(width: number) {
        return [...image.render(width), theme.fg("dim", "Click image to zoom · Esc to close")];
      },
      handleMouse(event) {
        if (event.type === "click" && event.button === "left" && event.y < image.render(event.width).length) {
          const zoomed = new Image(base64, "image/png", imageTheme, {
            filename,
            maxWidthCells: 240,
            maxHeightCells: 120,
          });
          tui.showOverlay(new MouseRegion(zoomed, (overlayEvent) => {
            if (overlayEvent.type === "click" && overlayEvent.button === "left") {
              tui.hideOverlay();
              return { handled: true };
            }
          }), {
            width: "95%",
            maxHeight: "90%",
            margin: 1,
            nonCapturing: true,
          });
          return { handled: true };
        }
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
