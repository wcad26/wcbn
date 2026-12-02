import { beforeEach, describe, expect, it, vi } from "vitest";
import { ensureWcbnMember, type Identity } from "@/lib/wcbn";

const { insert, from } = vi.hoisted(() => {
  const insert = vi.fn();
  return { insert, from: vi.fn(() => ({ insert })) };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));

describe("registration eligibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    insert.mockReturnValue({
      select: () => ({ single: async () => ({ data: { id: "wcbn-member" }, error: null }) }),
    });
  });

  it.each(["active", "new", "inactive", "transferred", null])(
    "allows an existing WCA member with status %s to register",
    async (status) => {
      const identity: Identity = {
        userId: "own-profile", email: null, fullName: "WCA Member", profile: null,
        member: { id: "own-wca-member", member_id: "WCA-1", status, join_date: null, region_id: "region" },
        regionId: "region", regionCode: null, regionName: null, regionCurrency: "XAF",
        dcgName: null, dcgActive: false, wcaActive: true, wcbnMember: null,
        permissions: [], isStaff: false,
      };
      await expect(ensureWcbnMember(identity)).resolves.toBe("wcbn-member");
      expect(from).toHaveBeenCalledWith("wcbn_members");
      expect(insert).toHaveBeenCalledWith({
        profile_id: "own-profile", member_id: "own-wca-member",
        category: "Associate", status: "prospect", member_type: "business",
      });
      expect(from).toHaveBeenCalledTimes(1);
    },
  );
});