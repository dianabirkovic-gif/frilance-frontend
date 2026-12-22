import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrandMark } from "./BrandMark";

describe("BrandMark", () => {
  it("draws the logo at the requested size, hidden from screen readers", () => {
    render(<BrandMark size={40} />);
    const mark = screen.getByTestId("brand-mark");
    expect(mark.getAttribute("width")).toBe("40");
    expect(mark.getAttribute("aria-hidden")).toBe("true");
  });

  it("gives each copy its own gradient id so two marks on one page both render", () => {
    render(
      <>
        <BrandMark />
        <BrandMark />
      </>,
    );
    const ids = screen
      .getAllByTestId("brand-mark")
      .map((m) => m.querySelector("linearGradient")?.id);
    expect(ids[0]).toBeTruthy();
    expect(ids[0]).not.toBe(ids[1]);
  });
});
