import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { DemoProjectContent } from "../pages/DemoDetail";
import { localPdfPreviewUrl, projectAssetUrl } from "./projectMedia";
import { resolveApiOrigin } from "../utils/auth";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("portfolio content and credential boundaries", () => {
  it("selects a local PDF by its actual pathname and retains page navigation", () => {
    expect(localPdfPreviewUrl("/docs/sample.pdf?revision=2")).toContain("/docs/sample.pdf?revision=2#toolbar=");
    expect(localPdfPreviewUrl("/docs/sample.html?label=file.pdf")).toBe("");
    expect(localPdfPreviewUrl("//example.test/sample.pdf")).toBe("");
    expect(projectAssetUrl("/%2e%2e/sample.pdf")).toBe("");
    expect(projectAssetUrl("file:///sample.pdf")).toBe("");
  });

  it("renders markup-like input as text and omits an unsupported related link", () => {
    const html = renderToStaticMarkup(createElement(Router,
      { hook: useHashLocation, ssrPath: "/demos/test" },
      createElement(DemoProjectContent, { demo: {
        id: "test", title: "<sample-title>", description: "Text & details",
        relatedLink: { label: "Unsupported protocol", href: "file:///sample" }
      } })));
    expect(html).toContain("&lt;sample-title&gt;");
    expect(html).toContain("Text &amp; details");
    expect(html).not.toContain("Unsupported protocol");
  });

  it("keeps static pages offline even when an API variable is present", async () => {
    vi.stubEnv("VITE_STATIC_SITE", "true");
    vi.stubEnv("VITE_API_URL", "https://example.test");
    vi.resetModules();
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const auth = await import("../utils/auth");
    expect(auth.authEnabled).toBe(false);
    expect(await auth.login("example", "fixture")).toBeNull();
    expect(await auth.verifyAuth()).toEqual({ valid: false });
    await auth.logout();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("uses the serving origin by default and rejects unsafe credential destinations", () => {
    expect(resolveApiOrigin(undefined, false)).toBe("");
    expect(resolveApiOrigin("https://example.test/", false)).toBe("https://example.test");
    expect(resolveApiOrigin("http://127.0.0.1:3000", false)).toBe("http://127.0.0.1:3000");
    expect(resolveApiOrigin("http://example.test", false)).toBeNull();
    expect(resolveApiOrigin("//example.test", false)).toBeNull();
    expect(resolveApiOrigin("https://example.test/next", false)).toBeNull();
  });
});
