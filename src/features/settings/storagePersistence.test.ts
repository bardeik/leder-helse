import { afterEach, describe, expect, it, vi } from "vitest";
import { isStoragePersisted, requestPersistentStorage } from "@/features/settings/storagePersistence";

afterEach(() => vi.unstubAllGlobals());

describe("storagePersistence", () => {
  it("returns null when the Storage API is unavailable", async () => {
    vi.stubGlobal("navigator", {});
    expect(await requestPersistentStorage()).toBeNull();
    expect(await isStoragePersisted()).toBeNull();
  });

  it("requests persistence when not yet persisted", async () => {
    const persist = vi.fn().mockResolvedValue(true);
    vi.stubGlobal("navigator", { storage: { persist, persisted: vi.fn().mockResolvedValue(false) } });
    expect(await requestPersistentStorage()).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("does not re-request when already persisted", async () => {
    const persist = vi.fn();
    vi.stubGlobal("navigator", { storage: { persist, persisted: vi.fn().mockResolvedValue(true) } });
    expect(await requestPersistentStorage()).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });
});
