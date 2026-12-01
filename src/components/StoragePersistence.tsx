"use client";

import { useEffect } from "react";
import { requestPersistentStorage } from "@/features/settings/storagePersistence";

export function StoragePersistence() {
  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  return null;
}
