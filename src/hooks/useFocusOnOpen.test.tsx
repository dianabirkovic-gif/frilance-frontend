import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useFocusOnOpen } from "./useFocusOnOpen";

function Drawer({ open }: { open: boolean }) {
  const ref = useFocusOnOpen<HTMLInputElement>(open);
  return <input aria-label="Назва" ref={ref} />;
}

describe("useFocusOnOpen", () => {
  it("leaves a closed drawer's field alone, so nothing opens the keyboard on page load", () => {
    render(<Drawer open={false} />);
    expect(document.activeElement).toBe(document.body);
  });

  it("focuses the field when the drawer opens", () => {
    const { rerender, getByLabelText } = render(<Drawer open={false} />);
    rerender(<Drawer open />);
    expect(document.activeElement).toBe(getByLabelText("Назва"));
  });
});
