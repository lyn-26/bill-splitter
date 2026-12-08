"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase, useUser } from "@/lib/supabase";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useUser();
  const [theme, setTheme] = useState("light");

  // Pick up the theme the layout script already applied.
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  const logOut = async () => {
    await supabase?.auth.signOut();
    router.push("/login");
  };

  const link = (href, label) => (
    <Link href={href} className={pathname === href ? "active" : ""}>
      {label}
    </Link>
  );

  return (
    <nav className="nav">
      <div className="nav-inner">
        <div className="nav-links">
          {link("/", "Calculator")}
          {link("/history", "History")}
        </div>
        <div className="nav-right">
          {!loading &&
            (user ? (
              <>
                <span className="nav-email" title={user.email}>
                  {user.email}
                </span>
                <button onClick={logOut}>Log out</button>
              </>
            ) : (
              pathname !== "/login" && (
                <Link href="/login" className="button-link">
                  Log in
                </Link>
              )
            ))}
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </div>
    </nav>
  );
}
