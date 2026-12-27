// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WithIntl } from "@/components/prayer/test-utils";
import { AnnouncementsPage } from "./announcements-page";

afterEach(cleanup);

it("a failed load can be tried again; an empty list has nothing to retry", () => {
  const onRetry = vi.fn();
  const { rerender } = render(<WithIntl><AnnouncementsPage items={null} onRetry={onRetry} /></WithIntl>);
  expect(screen.getByRole("alert")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "আবার চেষ্টা করুন" }));
  expect(onRetry).toHaveBeenCalledOnce();
  rerender(<WithIntl><AnnouncementsPage items={[]} onRetry={onRetry} /></WithIntl>);
  expect(screen.queryByRole("button")).toBeNull();
});
