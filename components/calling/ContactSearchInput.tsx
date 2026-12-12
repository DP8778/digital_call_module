"use client";

import { useEffect, useState, type ComponentProps } from "react";

const EXAMPLES = ["Eva Králová", "Praha 7", "Byt 3+kk", "Rodinný dům"];
const HINT = "Hledej jméno, město, nemovitost…";

type Props = Omit<ComponentProps<"input">, "type" | "placeholder">;

/** Examples are placeholders only: they never enter the query or run a search. */
export default function ContactSearchInput({ value, onFocus, onBlur, onMouseEnter, onMouseLeave, ...props }: Props) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [frame, setFrame] = useState({ example: 0, length: 0, deleting: false });
  const paused = hovered || focused || Boolean(value) || reducedMotion || !pageVisible;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(preference.matches);
    const syncVisibility = () => setPageVisible(!document.hidden);
    syncMotion(); syncVisibility();
    preference.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      preference.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (paused) return;
    const word = EXAMPLES[frame.example];
    const delay = frame.deleting ? 45 : frame.length === word.length ? 2200 : frame.length === 0 ? 650 : 100;
    const timer = window.setTimeout(() => setFrame(current => {
      const word = EXAMPLES[current.example];
      if (!current.deleting && current.length === word.length) return { ...current, deleting: true };
      if (current.deleting && current.length === 0) return { example: (current.example + 1) % EXAMPLES.length, length: 0, deleting: false };
      return { ...current, length: current.length + (current.deleting ? -1 : 1) };
    }), delay);
    return () => window.clearTimeout(timer);
  }, [frame, paused]);

  return <input {...props} type="search" value={value}
    placeholder={paused ? HINT : EXAMPLES[frame.example].slice(0, frame.length) || " "}
    onMouseEnter={event => { setHovered(true); onMouseEnter?.(event); }}
    onMouseLeave={event => { setHovered(false); onMouseLeave?.(event); }}
    onFocus={event => { setFocused(true); onFocus?.(event); }}
    onBlur={event => { setFocused(false); onBlur?.(event); }}
  />;
}
