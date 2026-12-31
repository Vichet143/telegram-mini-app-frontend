import { useEffect, useState } from "react";
import { api } from "./api";
import { isTelegram } from "./telegram";

// Asked once per app session. The backend decides (ADMIN_TELEGRAM_IDS); this only hides/shows the UI.
let asked: Promise<boolean> | null = null;

// Design preview: VITE_ADMIN_PREVIEW=true shows the admin screens in a normal browser under `npm run dev`.
// It gives no backend access. The DEV check keeps it out of production builds.
const preview = import.meta.env.DEV && import.meta.env.VITE_ADMIN_PREVIEW === "true";

/** `null` while checking, then true/false. Outside Telegram (no login to check) it is false unless previewing. */
export function useIsAdmin(): boolean | null {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(isTelegram() ? null : preview);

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
