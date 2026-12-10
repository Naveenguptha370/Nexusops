import { describe, expect, it } from "vitest";
import { getErrorMessage } from "./api";

describe("getErrorMessage", () => {
  it("extracts messages from Error instances and fallbacks", () => {
    expect(getErrorMessage(new Error("Network timeout"))).toBe("Network timeout");
    expect(getErrorMessage("unknown", "Fallback msg")).toBe("Fallback msg");
  });
});
