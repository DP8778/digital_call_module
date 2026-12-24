"use client";

import { useEffect, useId, useRef, useState } from "react";
import { addPragueCalendarDays, parsePragueDateTime, toPragueDateTimeInput, formatPragueDateTime } from "./time";
import type { CallOutcome, Contact, OutcomeInput, SubmitResult } from "./types";
import type { MeetingResult, WorkspaceInput } from "./workspaceLogic";

const calls = [
  ["no_answer", "Nedovoláno"], ["call_later", "Další hovor"],
  ["meeting_booked", "Domluvena schůzka"], ["disqualified", "Ukončit jednání"],
] as const;
const meetings = [
  ["listed", "Nemovitost nabrána"], ["follow_up", "Jednání pokračuje"],
  ["rescheduled", "Přesunout schůzku"], ["not_held", "Schůzka neproběhla"], ["closed", "Ukončit jednání"],
] as const;
type Draft = { note: string; result: string; date: string; mode: string };
function readDraft(id: string): Draft | null {
  try { const d = JSON.parse(sessionStorage.getItem(`dc-work-${id}`) || "null"); return d && [d.note,d.result,d.date,d.mode].every(v => typeof v === "string") ? d : null; } catch { return null; }
}
export default function WorkComposer({ contact, nextName, onOutcome, onWorkspace, onAdvance }: {
  contact: Contact; nextName?: string;
  onOutcome: (input: OutcomeInput) => SubmitResult;
  onWorkspace: (input: WorkspaceInput) => SubmitResult;
  onAdvance: () => void;
}) {
  const [restored] = useState(() => readDraft(contact.id));
  const [note, setNote] = useState(restored?.note ?? "");
  const [result, setResult] = useState(restored?.result ?? "");
  const [date, setDate] = useState(restored?.date ?? "");
  const [mode, setMode] = useState(restored?.mode ?? (["to_call", "meeting"].includes(contact.status) ? "result" : "note"));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [storageFailed, setStorageFailed] = useState(false);
  const saving = useRef(false);
  const id = useId();
  const meeting = contact.status === "meeting";
  const canRecord = ["to_call", "meeting"].includes(contact.status);
  const options = meeting ? meetings : calls;
  const terminal = ["listed", "closed", "disqualified"].includes(result);
  const needsDate = mode === "result" && !!result && !terminal;
  const parsedDate = parsePragueDateTime(date);
  useEffect(() => {
    try {
      if (!note && !result && !date) sessionStorage.removeItem(`dc-work-${contact.id}`);
      else sessionStorage.setItem(`dc-work-${contact.id}`, JSON.stringify({ note, result, date, mode }));
    } catch { window.queueMicrotask(() => setStorageFailed(true)); }
  }, [contact.id, note, result, date, mode]);
  function clear() { setNote(""); setResult(""); setDate(""); setError(""); }
  function handleSave(advance: boolean, submittedAt: number) {
    if (saving.current) return;
    setError("");
    if (mode === "result" && !options.some(o => o[0] === result)) { setError("Vyberte výsledek aktivity."); return; }
    if (mode === "note" && !note.trim()) { setError("Nejprve napište poznámku."); return; }
    if (["closed", "disqualified"].includes(result) && !note.trim()) { setError("Doplňte důvod ukončení jednání."); return; }
    if (needsDate && (!parsedDate || parsedDate <= submittedAt)) { setError("Zvolte budoucí termín další aktivity."); return; }
    saving.current = true;
    const response = mode === "note" ? onWorkspace({ kind: "note", note })
      : meeting ? onWorkspace({ kind: "meeting", result: result as MeetingResult, note, dueAt: parsedDate ?? undefined })
      : onOutcome({ outcome: result as CallOutcome, note, scheduledAt: parsedDate ?? undefined });
    if (!response.accepted) { saving.current = false; setError(response.message); return; }
    try { sessionStorage.removeItem(`dc-work-${contact.id}`); } catch { /* Memory-only draft. */ }
    clear(); setMode("note"); setMessage(mode === "note" ? "Poznámka uložena. Počet pokusů se nezměnil." : "Výsledek a další krok jsou uložené.");
    if (advance) onAdvance();
    // Prevent repeated activation before React commits the cleared form.
    window.setTimeout(() => { saving.current = false; }, 350);
  }
  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    // This runs only on a form submission; the compiler misclassifies the handler.
    // eslint-disable-next-line react-hooks/purity
    const submittedAt = Date.now();
    handleSave(false, submittedAt);
  }
  return <section className="work-composer" aria-labelledby="work-composer-heading">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id="work-composer-heading" tabIndex={-1} className="dc-text-primary text-base font-semibold">Zápis a další krok</h3>
      {(note || result) && <span className="dc-text-muted text-xs">{storageFailed ? "Rozepsáno · pouze do zavření detailu" : "Rozepsáno · zachováno v této kartě"}</span>}
    </div>
    <div className="work-mode mt-3 flex gap-1" role="group" aria-label="Druh zápisu">
      <button type="button" aria-pressed={mode === "note"} onClick={() => { setMode("note"); setError(""); }} className="button-quiet">Poznámka</button>
      {canRecord && <button type="button" aria-pressed={mode === "result"} onClick={() => { setMode("result"); setMessage(""); setError(""); }} className="button-quiet">{meeting ? "Výsledek schůzky" : "Výsledek hovoru"}</button>}
    </div>
    {message && <p role="status" className="tone-success mt-3 rounded-lg p-3 text-sm">{message}</p>}
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      {mode === "result" && canRecord && <fieldset><legend className="dc-text-primary mb-2 text-sm font-semibold">1. Co se stalo?</legend>
        <div className="grid gap-2 sm:grid-cols-2">{options.map(([value, label]) => <label key={value} data-selected={result === value} className="choice-card flex cursor-pointer items-center gap-2 px-3 py-3 text-sm"><input className="choice-radio" type="radio" name={`${id}-result`} checked={result === value} onChange={() => { setResult(value); setError(""); }} />{label}</label>)}</div>
      </fieldset>}
      <div><label htmlFor={`${id}-note`} className="dc-text-primary text-sm font-semibold">{mode === "result" ? "Dohoda a důležité souvislosti" : "Co potřebujete zachovat?"}</label>
        <textarea id={`${id}-note`} className="field mt-2 w-full resize-y px-3 py-3 text-sm" value={note} onChange={e => setNote(e.target.value)} rows={4} maxLength={1000} placeholder="Např. majitel zvažuje prodej na jaře. Zavolat po návratu z dovolené." />
        <p className="dc-text-faint mt-1 text-xs">{mode === "note" ? "Samostatná poznámka nevytvoří pokus o hovor ani nezmění termín." : "Poznámka zůstane zachovaná i při změně výsledku."}</p>
      </div>
      {needsDate && <fieldset><legend className="dc-text-primary text-sm font-semibold">2. {result === "meeting_booked" || result === "rescheduled" ? "Termín schůzky" : "Termín dalšího hovoru"}</legend>
        <div className="my-2 flex flex-wrap gap-2">{[[1, "Zítra v 9:00"], [2, "Pozítří v 9:00"]].map(([days, label]) => <button type="button" key={days} className="button-secondary min-h-9 px-3 text-xs" onClick={() => setDate(toPragueDateTimeInput(addPragueCalendarDays(Date.now(), Number(days), 9)))}>{label}</button>)}</div>
        <input aria-label="Vlastní termín v pražském čase" type="datetime-local" className="field h-11 w-full px-3 text-sm" value={date} onChange={e => setDate(e.target.value)} />
        <p className="dc-text-faint mt-1 text-xs">Pražský čas · vyberte termín podle dohody.</p>
      </fieldset>}
      {mode === "result" && result && <p className="surface-subtle dc-text-muted rounded-xl p-3 text-sm">{meeting ? "Uloží se výsledek schůzky, bez pokusu o hovor." : "Zapíše se jeden pokus o hovor."} {terminal ? "Kontakt opustí aktivní frontu." : parsedDate ? `Další aktivita: ${formatPragueDateTime(parsedDate)}.` : "Doplňte další termín."}</p>}
      {error && <p role="alert" className="tone-danger rounded-xl p-3 text-sm">{error}</p>}
      <div className="work-save-bar flex flex-wrap gap-2 border-t pt-4">
        <button type="submit" className="button-primary">{mode === "note" ? "Uložit poznámku" : "Uložit výsledek"}</button>
        {mode === "result" && <button type="button" onClick={() => handleSave(true, Date.now())} className="button-secondary">{nextName ? "Uložit a další" : "Uložit a zpět do fronty"}</button>}
        {(note || result) && <button type="button" onClick={() => { clear(); setMessage("Rozepsaný zápis zahozen."); }} className="button-quiet text-xs">Zahodit rozepsané</button>}
      </div>
      {mode === "result" && nextName && <p className="dc-text-faint text-xs">Následuje ve vašem výběru: {nextName}</p>}
    </form>
  </section>;
}
