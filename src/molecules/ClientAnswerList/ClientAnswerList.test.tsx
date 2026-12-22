import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { ClientAnswerList } from "./ClientAnswerList";

describe("ClientAnswerList", () => {
  it("shows who approved and who asked for changes, with the comment", () => {
    render(
      <LocaleProvider>
        <ClientAnswerList
          answers={[
            { decision: "CHANGES_REQUESTED", comment: "Додайте ціну", by: "Ігор, менеджер", at: "2026-12-22T10:00:00Z" },
            { decision: "APPROVED", comment: null, by: null, at: "2026-12-22T12:00:00Z" },
          ]}
        />
      </LocaleProvider>,
    );

    expect(screen.getByText(uk.clientAnswers.title)).toBeInTheDocument();
    expect(screen.getByText(/Ігор, менеджер/)).toBeInTheDocument();
    expect(screen.getByText("«Додайте ціну»")).toBeInTheDocument();
    expect(screen.getByText(uk.clientAnswers.decision.APPROVED)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(uk.clientAnswers.unnamed))).toBeInTheDocument();
  });

  it("shows nothing without answers", () => {
    const { container } = render(
      <LocaleProvider>
        <ClientAnswerList answers={[]} />
      </LocaleProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
