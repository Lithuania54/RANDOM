import { describe, expect, it } from "vitest";

import {
  moveMobileSheetState,
  resolveMobileSheetDrag,
  toggleMobileSheetState,
} from "@/features/explore/mobile-sheet-state";

describe("mobile sheet state", () => {
  it("moves through bounded peek, partial, and full states", () => {
    expect(moveMobileSheetState("peek", -1)).toBe("peek");
    expect(moveMobileSheetState("peek", 1)).toBe("partial");
    expect(moveMobileSheetState("partial", 1)).toBe("full");
    expect(moveMobileSheetState("full", 1)).toBe("full");
    expect(toggleMobileSheetState("full")).toBe("partial");
  });

  it("snaps drag gestures by distance or velocity without exposing pixel state", () => {
    expect(resolveMobileSheetDrag("partial", -72, -0.12)).toBe("full");
    expect(resolveMobileSheetDrag("partial", 12, 0.5)).toBe("peek");
    expect(resolveMobileSheetDrag("partial", 24, 0.12)).toBe("partial");
  });
});
