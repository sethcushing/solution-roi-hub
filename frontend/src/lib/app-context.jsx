import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, setUnauthorizedHandler } from "./api";

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const [authed, setAuthed] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem("svh-theme") || "dark");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("svh-theme", theme);
  }, [theme]);

  useEffect(() => {
    setUnauthorizedHandler(() => setAuthed(false));
    api.get("/auth/me").then(() => setAuthed(true)).catch(() => setAuthed(false));
  }, []);

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => {});
    setAuthed(false);
  }, []);

  return (
    <Ctx.Provider value={{ authed, setAuthed, logout, theme, toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")) }}>
      {children}
    </Ctx.Provider>
  );
}

export const useApp = () => useContext(Ctx);
