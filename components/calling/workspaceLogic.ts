import type { Contact, DemoState } from "./types";

export type MeetingResult = "listed" | "follow_up" | "rescheduled" | "not_held" | "closed";
export type WorkspaceInput = { kind: "note"; note: string } | { kind: "reopen"; note: string } | { kind: "meeting"; expectedUpdatedAt?: number; result: MeetingResult; note: string; dueAt?: number };
const labels: Record<MeetingResult, string> = {
  listed: "Schůzka proběhla · nemovitost nabrána",
  follow_up: "Schůzka proběhla · jednání pokračuje",
  rescheduled: "Schůzka přesunuta",
  not_held: "Schůzka neproběhla · domluvit další postup",
  closed: "Jednání ukončeno",
};
export function applyWorkspaceInput(state: DemoState, contactId: string, input: WorkspaceInput, now: number): DemoState {
  const contact = state.contacts.find(c => c.id === contactId);
  if (!contact) return state;
  if (input.kind === "reopen") {
    if (!["listed", "disqualified"].includes(contact.status) || !input.note.trim()) return state;
    return { ...state, updatedAt: now, contacts: state.contacts.map(c => c.id !== contactId ? c : { ...c, status: "to_call", statusUpdatedAt: now, nextActivity: null, history: [{ id: `${c.id}-${now}-reopen`, at: now, type: "status_change", label: "Jednání znovu otevřeno", note: input.note.trim() }, ...c.history] }) };
  }
  if (input.kind === "note") {
    if (!input.note.trim()) return state;
    return { ...state, updatedAt: now, contacts: state.contacts.map(c => c.id !== contactId ? c : { ...c, history: [{ id: `${c.id}-${now}-note`, at: now, type: "note", label: "Poznámka uložena", note: input.note.trim() }, ...c.history] }) };
  }
  if (contact.status !== "meeting" || (input.expectedUpdatedAt !== undefined && contact.statusUpdatedAt !== input.expectedUpdatedAt)) return state;
  const terminal = input.result === "listed" || input.result === "closed";
  if (!terminal && (!input.dueAt || !Number.isFinite(input.dueAt) || input.dueAt <= now)) return state;
  if (input.result === "closed" && !input.note.trim()) return state;
  const status: Contact["status"] = input.result === "listed" ? "listed" : input.result === "closed" ? "disqualified" : input.result === "rescheduled" ? "meeting" : "call_later";
  const next: Contact = { ...contact, status, statusUpdatedAt: now,
    nextActivity: terminal ? null : { id: `${contactId}-${now}-next`, type: input.result === "rescheduled" ? "meeting" : "call", dueAt: input.dueAt! },
    history: [{ id: `${contactId}-${now}-meeting`, at: now, type: input.result === "closed" ? "status_change" : input.result === "rescheduled" || input.result === "not_held" ? "activity_cancelled" : "activity_completed", label: labels[input.result], note: input.note.trim() || undefined }, ...contact.history],
  };
  return { ...state, updatedAt: now, contacts: state.contacts.map(c => c.id === contactId ? next : c) };
}

/** A work session follows the visible order captured on opening, never circles back. */
export function nextInSession(ids: string[], currentId: string, contacts: Contact[], visited: string[]): Contact | null {
  return ids.slice(ids.indexOf(currentId) + 1).map(id => contacts.find(c => c.id === id))
    .find(c => c && !visited.includes(c.id) && !["listed", "disqualified"].includes(c.status)) ?? null;
}
