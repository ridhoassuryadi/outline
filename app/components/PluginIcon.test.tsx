import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PluginIcon from "./PluginIcon";

describe("PluginIcon", () => {
  it("renders the local Google icon for Google authentication", () => {
    const markup = renderToStaticMarkup(
      <PluginIcon id="google" color="#123456" size={32} />
    );

    expect(markup).toContain('width="32"');
    expect(markup).toContain('fill="#123456"');
    expect(markup).toContain("M32.6162791,13.9090909");
    expect(markup).not.toContain("Petso");
  });

  it("renders the local Petso icon for other authentication providers", () => {
    const markup = renderToStaticMarkup(
      <PluginIcon id="oidc" color="#654321" size={20} />
    );

    expect(markup).toContain('width="20"');
    expect(markup).toContain('fill="#654321"');
    expect(markup).toContain("<title>Petso</title>");
  });
});
