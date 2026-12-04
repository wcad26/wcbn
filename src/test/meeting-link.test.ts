import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { meetingLink } from "@/lib/wcbn-content";

describe("webinar link behind Connect to Meeting", () => {
  it("keeps a full meeting link", () => {
    expect(meetingLink("https://zoom.us/j/8492039102")).toBe("https://zoom.us/j/8492039102");
  });

  it("adds https when leadership pastes a link without it", () => {
    expect(meetingLink(" meet.google.com/abc-defg-hij ")).toBe("https://meet.google.com/abc-defg-hij");
  });

  it("offers no button without a usable web link", () => {
    expect(meetingLink("")).toBeNull();
    expect(meetingLink(null)).toBeNull();
    expect(meetingLink("javascript:alert(1)")).toBeNull();
    expect(meetingLink("not a link")).toBeNull();
  });
});
