import { describe, it, expect } from "vitest";
import { createDemoState } from "./mockContacts";
import { getAttemptCount, applyBoardOperation } from "./stateLogic";
import { applyWorkspaceInput, nextInSession } from "./workspaceLogic";
import { getQueueGroup, orderWorkQueue } from "./queueLogic";
const now = Date.UTC(2026, 11, 11, 12);
function setup() {
  const state = createDemoState(now);
  const contact = { ...state.contacts[0], status: "meeting" as const, statusUpdatedAt: now - 1000 };
  return { ...state, contacts: [contact, ...state.contacts.slice(1)] };
}
describe("pracovní detail", () => {
  it("poznámka zachová stav, aktivitu a počet pokusů", () => {
    const state = setup(); const before = state.contacts[0];
    const after = applyWorkspaceInput(state, before.id, { kind: "note", note: "  Volat po dovolené  " }, now).contacts[0];
    expect(after.status).toBe(before.status); expect(after.nextActivity).toBe(before.nextActivity);
    expect(getAttemptCount(after)).toBe(getAttemptCount(before)); expect(after.history[0].note).toBe("Volat po dovolené");
  });
  it.each(["follow_up", "not_held"] as const)("%s vytvoří další hovor bez falešného nabrání a bez pokusu", result => {
    const state = setup(); const before = state.contacts[0];
    const after = applyWorkspaceInput(state, before.id, { kind: "meeting", result, note: "Ještě se rozhoduje", dueAt: now + 86400000 }, now).contacts[0];
    expect(after.status).toBe("call_later"); expect(after.nextActivity?.type).toBe("call");
    expect(getAttemptCount(after)).toBe(getAttemptCount(before)); expect(after.history[0].type).toBe(result === "not_held" ? "activity_cancelled" : "activity_completed");
  });
  it("přesunutí schůzky odmítne při opakovaném odeslání staré revize", () => {
    const state = setup(); const before = state.contacts[0];
    const input = { kind: "meeting" as const, result: "rescheduled" as const, note: "", dueAt: now + 86400000, expectedUpdatedAt: before.statusUpdatedAt };
    const next = applyWorkspaceInput(state, before.id, input, now);
    expect(next.contacts[0].nextActivity?.type).toBe("meeting");
    expect(applyWorkspaceInput(next, before.id, input, now + 1000)).toBe(next);
  });
  it("neplatný termín nepřijme a zachová historii", () => {
    const state = setup();
    const result = applyBoardOperation(state, { kind: "workspace", contactId: state.contacts[0].id, input: { kind: "meeting", result: "follow_up", note: "Zápis", dueAt: now - 1 } }, now);
    expect(result).toMatchObject({ accepted: false, state, reason: "expired" });
  });
  it("znovuotevření potřebuje důvod a nepřepisuje historii", () => {
    const state = setup(); state.contacts[0].status = "disqualified";
    const before = state.contacts[0];
    expect(applyWorkspaceInput(state, before.id, { kind: "reopen", note: " " }, now)).toBe(state);
    const after = applyWorkspaceInput(state, before.id, { kind: "reopen", note: "Majitel obnovil zájem" }, now).contacts[0];
    expect(after.status).toBe("to_call"); expect(after.history.slice(1)).toEqual(before.history); expect(getAttemptCount(after)).toBe(getAttemptCount(before));
  });
  it("další kontakt respektuje zachycené pořadí, vynechá uzavřené a nevrací se", () => {
    const contacts = setup().contacts.slice(0,4); const ids = contacts.slice(0,3).map(c => c.id);
    contacts[1].status = "listed"; contacts[2].status = "to_call";
    expect(nextInSession(ids, ids[0], contacts, [])?.id).toBe(ids[2]);
    expect(nextInSession(ids, ids[2], contacts, [])).toBeNull();
    expect(nextInSession(ids, ids[0], contacts, [ids[2]])).toBeNull();
  });
  it("oddělí připravený hovor od budoucí dnešní schůzky", () => {
    const base = setup().contacts[0];
    const ready = { ...base, id: "ready", status: "to_call" as const, nextActivity: null };
    const future = { ...base, id: "future", nextActivity: { id: "activity", type: "meeting" as const, dueAt: now + 3600000 } };
    expect(getQueueGroup(ready, now)).toBe("ready"); expect(getQueueGroup(future, now)).toBe("today");
    expect(orderWorkQueue([future, ready], now).map(c => c.id)).toEqual(["ready", "future"]);
  });
});
