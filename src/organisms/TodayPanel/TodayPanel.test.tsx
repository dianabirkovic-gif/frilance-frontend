import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import type { TodayItem } from "../../api/dashboard";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { TodayPanel } from "./TodayPanel";

const base: TodayItem = {
  kind: "PUBLICATION",
  when: "TODAY",
  date: "2026-12-18",
  title: "Різдвяна добірка",
  clientId: "c1",
  clientName: "Кав'ярня Ранок",
  detail: "STORIES",
  amount: null,
  currency: null,
  platforms: ["INSTAGRAM", "FACEBOOK"],
};

function renderPanel(items: TodayItem[]) {
  return render(
    <LocaleProvider>
      <MemoryRouter>
        <TodayPanel items={items} />
      </MemoryRouter>
    </LocaleProvider>,
  );
}

describe("TodayPanel", () => {
  it("groups items by overdue, today and tomorrow and links each to its section", () => {
    renderPanel([
      {
        ...base,
        kind: "PAYMENT",
        when: "OVERDUE",
        title: "Оплата за грудень",
        detail: null,
        platforms: [],
        amount: 5000,
        currency: "UAH",
      },
      base,
      {
        ...base,
        kind: "TARGET_TASK",
        when: "TOMORROW",
        title: "Запустити кампанію",
        detail: "LAUNCH",
        platforms: [],
      },
    ]);

    expect(screen.getByText(uk.todayPanel.groups.OVERDUE)).toBeInTheDocument();
    expect(screen.getByText(uk.todayPanel.groups.TODAY)).toBeInTheDocument();
    expect(screen.getByText(uk.todayPanel.groups.TOMORROW)).toBeInTheDocument();
    expect(screen.getByText("Оплата за грудень").closest("a")).toHaveAttribute("href", "/finance");
    expect(screen.getByText("Різдвяна добірка").closest("a")).toHaveAttribute("href", "/content");
    expect(screen.getByText("Запустити кампанію").closest("a")).toHaveAttribute("href", "/target");
    expect(screen.getByText(uk.socialPlatform.FACEBOOK)).toBeInTheDocument();
    expect(screen.getByText(`Кав'ярня Ранок · ${uk.postType.STORIES}`)).toBeInTheDocument();
  });

  it("opens a client's urgent request on that client's requests tab", () => {
    renderPanel([
      {
        ...base,
        kind: "CLIENT_REQUEST",
        when: "TODAY",
        title: "Змінити ціну в пості",
        detail: "URGENT",
        platforms: [],
      },
    ]);

    expect(screen.getByText(uk.todayPanel.kinds.CLIENT_REQUEST)).toBeInTheDocument();
    expect(
      screen.getByText(`Кав'ярня Ранок · ${uk.todayPanel.requestDetail.URGENT}`),
    ).toBeInTheDocument();
    expect(screen.getByText("Змінити ціну в пості").closest("a")).toHaveAttribute(
      "href",
      "/clients?client=c1&tab=requests",
    );
  });

  it("says so when nothing is due", () => {
    renderPanel([]);
    expect(screen.getByText(uk.todayPanel.empty)).toBeInTheDocument();
  });

  it("gives an event its «Приєднатися» link, http(s) only (Diana, Dec 29)", () => {
    renderPanel([
      {
        ...base,
        kind: "EVENT",
        title: "Стратегія",
        detail: "ZOOM",
        platforms: [],
        time: "14:00",
        meetingUrl: "https://zoom.us/j/1",
      },
      {
        ...base,
        kind: "EVENT",
        title: "Підозріле",
        detail: "ZOOM",
        platforms: [],
        time: "15:00",
        meetingUrl: "javascript:alert(1)",
      },
    ]);

    const links = screen.getAllByRole("link", { name: uk.todayPanel.join });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "https://zoom.us/j/1");
  });
});
