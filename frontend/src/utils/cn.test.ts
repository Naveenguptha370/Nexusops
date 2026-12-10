import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn utility", () => {
  it("merges conditional and conflicting Tailwind classes", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
    const hide = false;
    expect(cn("text-sm", hide && "hidden")).toBe("text-sm");
  });
});
