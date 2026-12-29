// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { WithIntl } from "@/components/prayer/test-utils";
import { AmalDemo } from "./amal-demo";

afterEach(cleanup);

describe("AmalDemo", () => {
  it("ticks and unticks sample amal, counts them, and saves nothing", () => {
    localStorage.clear();
    render(
      <WithIntl>
        <AmalDemo />
      </WithIntl>,
    );
    const demo = document.body;
    expect(screen.getAllByRole("checkbox")).toHaveLength(4);
    expect(demo).toHaveTextContent("১/৪");
    const taraweeh = screen.getByRole("checkbox", { name: "তারাবি" });
    fireEvent.click(taraweeh);
    expect(taraweeh).toBeChecked();
    expect(demo).toHaveTextContent("২/৪");
    fireEvent.click(taraweeh);
    expect(demo).toHaveTextContent("১/৪");
    // A sample: no link into the app from inside the picture, nothing stored.
    expect(screen.queryByRole("link")).toBeNull();
    expect(localStorage).toHaveLength(0);
  });
});
