import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PetsoIcon } from "./PetsoIcon";

describe("PetsoIcon", () => {
  it("renders the Petso identity accessibly at the requested size", () => {
    const markup = renderToStaticMarkup(<PetsoIcon size={48} />);

    expect(markup).toContain('width="48"');
    expect(markup).toContain('height="48"');
    expect(markup).toContain("<title>Petso</title>");
    expect(markup).toContain('aria-label="Petso"');
    expect(markup).toContain("M80 100H28");
    expect(markup).not.toContain("M14.6667 20.2155");
    expect(markup.toLowerCase()).not.toContain("outline");
  });
});
