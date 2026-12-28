import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { ThemeProvider } from "../../theme/ThemeProvider";
import { AppearanceCard } from "./SettingsPage";

describe("AppearanceCard", () => {
  it("switches between light and dark in settings", () => {
    render(
      <ThemeProvider>
        <LocaleProvider>
          <AppearanceCard />
        </LocaleProvider>
      </ThemeProvider>,
    );
    const copy = uk.settingsPage.appearance;
    const light = screen.getByRole("radio", { name: copy.light });
    const dark = screen.getByRole("radio", { name: copy.dark });
    fireEvent.click(light);
    expect(light).toHaveAttribute("aria-checked", "true");
    fireEvent.click(dark);
    expect(dark).toHaveAttribute("aria-checked", "true");
    expect(light).toHaveAttribute("aria-checked", "false");
  });
});
