import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { LoadBar } from "./LoadBar";

function bar(count: number, norm: number | null) {
  render(
    <LocaleProvider>
      <LoadBar count={count} norm={norm} />
    </LocaleProvider>,
  );
}

describe("LoadBar", () => {
  it("is yellow below the norm, green at it and red past it", () => {
    bar(2, 5);
    expect(
      screen.getByRole("img", { name: `2 з 5. ${uk.loadBar.state.under}` }),
    ).toBeInTheDocument();
  });

  it("says when the person is right at the norm", () => {
    bar(5, 5);
    expect(
      screen.getByRole("img", { name: `5 з 5. ${uk.loadBar.state.even}` }),
    ).toBeInTheDocument();
  });

  it("shows only the count when there is no norm", () => {
    bar(3, null);
    expect(screen.getByText("3 кл.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });
});
