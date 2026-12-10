import { beforeEach, describe, expect, it } from "vitest";
import { useUIStore } from "./uiStore";

describe("uiStore", () => {
  beforeEach(() => {
    useUIStore.setState({ sidebarCollapsed: false, mobileNavOpen: false, toasts: [] });
  });

  it("toggles sidebar and manages toast notifications", () => {
    useUIStore.getState().toggleSidebar();
    expect(useUIStore.getState().sidebarCollapsed).toBe(true);

    useUIStore.getState().addToast({ title: "Saved", variant: "success" });
    expect(useUIStore.getState().toasts).toHaveLength(1);

    const id = useUIStore.getState().toasts[0].id;
    useUIStore.getState().removeToast(id);
    expect(useUIStore.getState().toasts).toHaveLength(0);
  });
});
