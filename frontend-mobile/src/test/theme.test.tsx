import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "@/App";

afterEach(() => {
  window.localStorage.removeItem("gabriel:theme");
  document.documentElement.classList.remove("dark");
});

describe("Version noire", () => {
  it("bascule le thème depuis le dock, le pose sur <html> et s’en souvient", () => {
    const { unmount } = render(<App />);
    expect(document.documentElement).not.toHaveClass("dark");

    fireEvent.click(screen.getByRole("button", { name: "Changer le thème" }));
    expect(document.documentElement).toHaveClass("dark");
    expect(window.localStorage.getItem("gabriel:theme")).toBe("dark");

    unmount();
    render(<App />);
    expect(document.documentElement).toHaveClass("dark");
    expect(screen.getByRole("button", { name: "Changer le thème" })).toHaveAttribute("aria-pressed", "true");
  });
});
