import { useEffect, useState } from "react";
import { api } from "./api";
import { isTelegram } from "./telegram";

// Asked once per app session. The backend decides (ADMIN_TELEGRAM_IDS); this only hides/shows the UI.
let asked: Promise<boolean> | null = null;

/** `null` while checking, then true/false. Always false outside Telegram (no login to check). */
export function useIsAdmin(): boolean | null {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(isTelegram() ? null : false);

  useEffect(() => {
    if (!isTelegram()) return;
    asked ??= api.me().then((m) => m.is_admin, () => false);
    let live = true;
    asked.then((v) => live && setIsAdmin(v));
    return () => {
      live = false;
    };
  }, []);

  return isAdmin;
}
