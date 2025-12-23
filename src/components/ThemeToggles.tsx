"use client";

import { useEffect } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";

export default function ThemeToggle() {
  const [theme, setTheme] = useLocalStorage("theme", "light");

  // Apply theme immediately on page load
  useEffect(() => {
    const root = document.documentElement;

    // Immediately set class on initial render
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  return (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="p-2 rounded-lg border border-border hover:bg-secondary transition"
    >
      {theme === "dark" ? "🌞" : "🌙"}
    </button>
  );
}
