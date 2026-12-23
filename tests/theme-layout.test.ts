import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  resolveTheme,
} from "../app/lib/theme";

function stubThemeEnvironment(saved: string | null, prefersLight: boolean) {
  vi.stubGlobal("localStorage", {
    getItem: vi.fn(() => saved),
    setItem: vi.fn(),
  });
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    matches: prefersLight,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("initial theme resolution", () => {
  it("uses the OS light preference when the visitor has no saved choice", () => {
    stubThemeEnvironment(null, true);
    expect(resolveTheme()).toBe("light");
  });

  it("lets an explicit saved choice outrank the OS", () => {
    stubThemeEnvironment("dark", true);
    expect(resolveTheme()).toBe("dark");
  });

  it("uses the shared harsh.bet key in the pre-paint resolver", () => {
    const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
    expect(THEME_STORAGE_KEY).toBe("harsh-theme");
    expect(THEME_INIT_SCRIPT).toContain("prefers-color-scheme: light");
    expect(THEME_INIT_SCRIPT).toContain('s==="light"||s==="dark"');
    expect(layout).toContain("<script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />");
  });
});

describe("narrow hero containment", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  const tabletStart = css.indexOf("@media (max-width: 900px)");
  const mobileStart = css.indexOf("@media (max-width: 680px)");
  const mobileEnd = css.indexOf("@media (max-width: 390px)", mobileStart);
  const tablet = css.slice(tabletStart, mobileStart);
  const mobile = css.slice(mobileStart, mobileEnd);

  function rule(block: string, selector: string): string {
    const start = block.indexOf(selector);
    const end = block.indexOf("}", start);
    expect(start, `${selector} must have a narrow-screen override`).toBeGreaterThanOrEqual(0);
    return block.slice(start, end + 1);
  }

  function dimension(block: string, property: string, unit: "px" | "%"): number {
    const match = new RegExp(`${property}:\\s*(-?\\d+(?:\\.\\d+)?)(${unit.replace("%", "\\%")});`).exec(block);
    expect(match, `${property} must be expressed in ${unit}`).not.toBeNull();
    return Number(match?.[1]);
  }

  function horizontalContentPadding(): number {
    const content = rule(tablet, ".screen-content {");
    const match = /padding:\s*(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px/.exec(content);
    expect(match, "mobile screen content must declare horizontal padding").not.toBeNull();
    return Number(match?.[2]);
  }

  it("keeps the pose figure in flow and inside narrow viewports", () => {
    expect(css).toMatch(/\*\s*{\s*box-sizing:\s*border-box;/);

    const padding = horizontalContentPadding();
    const figure = rule(mobile, ".hero-figure {");
    expect(figure).not.toMatch(/position:\s*absolute/);
    expect(figure).toMatch(/max-width:\s*100%/);
    const width = dimension(figure, "width", "px");
    expect(width).toBeGreaterThan(0);

    for (const viewport of [320, 390, 680]) {
      expect(width, `pose figure width at ${viewport}px`).toBeLessThanOrEqual(viewport - 2 * padding);
    }
  });
});
