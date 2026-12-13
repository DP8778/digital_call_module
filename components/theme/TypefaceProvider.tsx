"use client";

import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";

export type Typeface = "geist" | "poppins";

type TypefaceContextValue = {
  typeface: Typeface;
  setTypeface: (typeface: Typeface) => void;
};

const TypefaceContext = createContext<TypefaceContextValue | null>(null);
const TYPEFACE_EVENT = "digital-call-typeface-change";

function subscribe(onStoreChange: () => void) {
  window.addEventListener(TYPEFACE_EVENT, onStoreChange);
  return () => window.removeEventListener(TYPEFACE_EVENT, onStoreChange);
}

function getTypefaceSnapshot(): Typeface {
  return document.documentElement.dataset.typeface === "poppins" ? "poppins" : "geist";
}

export function TypefaceProvider({ children }: { children: ReactNode }) {
  const typeface = useSyncExternalStore<Typeface>(subscribe, getTypefaceSnapshot, () => "geist");

  const setTypeface = useCallback((next: Typeface) => {
    document.documentElement.dataset.typeface = next;
    try {
      window.localStorage.setItem("digital-call-typeface", next);
    } catch {
      // Přepnutí písma funguje i při zablokovaném localStorage.
    }
    window.dispatchEvent(new Event(TYPEFACE_EVENT));
  }, []);

  return <TypefaceContext.Provider value={{ typeface, setTypeface }}>{children}</TypefaceContext.Provider>;
}

export function useTypeface() {
  const context = useContext(TypefaceContext);
  if (!context) throw new Error("useTypeface must be used within TypefaceProvider");
  return context;
}
