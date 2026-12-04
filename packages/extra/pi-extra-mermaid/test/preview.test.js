import assert from "node:assert/strict";
import test from "node:test";
import { showMermaid } from "../src/preview.ts";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC", "base64");

async function createPreview() {
  let preview;
  const overlays = [];
  let hidden = 0;
  const tui = {
    showOverlay(component, options) {
      overlays.push({ component, options });
    },
    hideOverlay() {
      hidden++;
    },
  };
  const context = {
    ui: {
      async custom(factory) {
        preview = factory(tui, { fg: (_color, text) => text }, { matches: () => false }, () => {});
      },
    },
  };

  await showMermaid(png, "test.mmd", context);
  return { preview, overlays, getHidden: () => hidden };
}

test("clicking the diagram opens a larger overlay, and clicking it closes it", async () => {
  const { preview, overlays, getHidden } = await createPreview();

  assert.deepEqual(preview.handleMouse({ type: "click", button: "left", y: 0, width: 80 }), { handled: true });
  assert.equal(overlays.length, 1);
  assert.deepEqual(overlays[0].options, {
    width: "95%",
    maxHeight: "90%",
    margin: 1,
    nonCapturing: true,
  });

  assert.deepEqual(overlays[0].component.handleMouse({ type: "click", button: "left" }), { handled: true });
  assert.equal(getHidden(), 1);
});

test("non-left clicks and clicks below the image do not open the overlay", async () => {
  const { preview, overlays } = await createPreview();

  assert.equal(preview.handleMouse({ type: "click", button: "right", y: 0, width: 80 }), undefined);
  assert.equal(preview.handleMouse({ type: "click", button: "left", y: 999, width: 80 }), undefined);
  assert.equal(overlays.length, 0);
});
