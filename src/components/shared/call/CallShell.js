"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isAuthError } from "@/lib/api";
import { getMe } from "@/services/auth";
import styles from "./call.module.css";

const CallUser = createContext(null);
export const useCallUser = () => useContext(CallUser);

/** Signed-in, full-screen frame for a call. The role comes from the URL (/patient|/doctor|/admin). */
export default function CallShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const role = pathname.split("/")[1];
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;
    getMe(role)
      .then((res) => active && setUser(res.data.user))
      .catch((e) => active && isAuthError(e) && router.replace(`/${role}/login?next=${encodeURIComponent(pathname)}`));
    return () => {
      active = false;
    };
  }, [role, pathname, router]);

  return (
    <div className={`${styles.shell} ${role === "patient" ? styles.shellPatient : ""}`}>
      {user ? <CallUser.Provider value={{ user, role }}>{children}</CallUser.Provider> : <p className={styles.loading}>Loading…</p>}
    </div>
  );
}
