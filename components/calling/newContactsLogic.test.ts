import { describe, expect, it } from "vitest";
import { createDemoState } from "./mockContacts";
import { filterNewContacts, getNewContacts } from "./newContactsLogic";
import { filterQueueContacts, getQueueSummary } from "./queueLogic";
import { applyBoardOperation, getAttemptCount } from "./stateLogic";
import { parsePragueDateTime } from "./time";
import { DEFAULT_NEW_CONTACT_FILTERS } from "./uiState";

const NOW = parsePragueDateTime("2026-10-12T12:00")!;

describe("nové kontakty", () => {
  it("kombinuje hledání, lokalitu, nabídku, nemovitost a zdroj; řadí podle data", () => {
    const contacts = createDemoState(NOW).contacts;
    const filters = { ...DEFAULT_NEW_CONTACT_FILTERS, query: "byt", city: "Praha 7", type: "pronajem" as const, subtype: "Byt 2+kk", source: "fb" as const };
    expect(filterNewContacts(contacts, filters).map((contact) => contact.id)).toEqual(["demo-13"]);
    const newest = filterNewContacts(contacts, DEFAULT_NEW_CONTACT_FILTERS);
    const oldest = filterNewContacts(contacts, { ...DEFAULT_NEW_CONTACT_FILTERS, sort: "oldest" });
    expect(newest.map((contact) => contact.createdAt)).toEqual([...oldest].reverse().map((contact) => contact.createdAt));
    expect(newest.map((contact) => contact.id).sort()).toEqual(oldest.map((contact) => contact.id).sort());
    expect(newest[0].createdAt).toBeGreaterThan(newest.at(-1)!.createdAt);
  });

  it("odděluje zásobník od práce, ale ponechává jej v celém procesu", () => {
    const contacts = createDemoState(NOW).contacts;
    const backlog = getNewContacts(contacts);
    const queue = filterQueueContacts(contacts, { query: "", source: "all", status: "all" });
    expect(backlog.length).toBeGreaterThan(2);
    expect(queue.every((contact) => contact.status !== "backlog")).toBe(true);
    expect(contacts.filter((contact) => contact.status === "backlog")).toHaveLength(backlog.length);
    expect(getQueueSummary(contacts, queue, NOW).attentionTotal).toBe(queue.filter((contact) => contact.status === "to_call" && !contact.nextActivity || Boolean(contact.nextActivity && contact.nextActivity.dueAt < NOW)).length);
  });

  it("zahájení se projeví ve všech třech pohledech, bez pokusu a termínu; opakování odmítne", () => {
    const before = createDemoState(NOW);
    const id = "demo-13";
    const original = before.contacts.find((contact) => contact.id === id)!;
    const result = applyBoardOperation(before, { kind: "move", contactId: id, target: "to_call" }, NOW + 1_000);
    expect(result.accepted).toBe(true);
    if (!result.accepted) return;
    expect(getNewContacts(result.state.contacts).some((contact) => contact.id === id)).toBe(false);
    expect(filterQueueContacts(result.state.contacts, { query: "", source: "all", status: "all" }).some((contact) => contact.id === id)).toBe(true);
    expect(result.state.contacts.find((contact) => contact.id === id)?.status).toBe("to_call");
    expect(result.contact.history[0].type).toBe("status_change");
    expect(getAttemptCount(result.contact)).toBe(getAttemptCount(original));
    expect(result.contact.nextActivity).toBeNull();
    expect(applyBoardOperation(result.state, { kind: "move", contactId: id, target: "to_call" }, NOW + 2_000)).toMatchObject({ accepted: false, reason: "stale" });
  });
});

describe("výběr více lokalit", () => {
  it("kombinuje města jako OR a ostatní filtry jako AND", () => {
    const contacts = createDemoState(NOW).contacts;
    const cities = ["Brno", "Plzeň"];
    const matches = filterNewContacts(contacts, { ...DEFAULT_NEW_CONTACT_FILTERS, city: cities });
    const expected = getNewContacts(contacts).filter(contact => cities.includes(contact.city));
    expect(matches.map(c => c.id).sort()).toEqual(expected.map(c => c.id).sort());
    expect(new Set(matches.map(c => c.city)).size).toBe(2);
    expect(filterNewContacts(contacts, { ...DEFAULT_NEW_CONTACT_FILTERS, city: cities, query: "Rodinný dům" }).every(c => c.subtype === "Rodinný dům")).toBe(true);
  });
  it("prázdný výběr znamená všechny lokality; starý jeden výběr funguje dál", () => {
    const contacts = createDemoState(NOW).contacts;
    expect(filterNewContacts(contacts, { ...DEFAULT_NEW_CONTACT_FILTERS, city: [] })).toEqual(filterNewContacts(contacts, DEFAULT_NEW_CONTACT_FILTERS));
    expect(filterNewContacts(contacts, { ...DEFAULT_NEW_CONTACT_FILTERS, city: ["Brno"] })).toEqual(filterNewContacts(contacts, { ...DEFAULT_NEW_CONTACT_FILTERS, city: "Brno" }));
  });
});

describe("více typů nemovitostí a zdrojů", () => {
  const base = createDemoState(NOW).contacts[0];
  const contacts = [
    { ...base, id: "brno-house", status: "backlog" as const, city: "Brno", subtype: "Rodinný dům", source: "inzerce" as const },
    { ...base, id: "brno-flat", status: "backlog" as const, city: "Brno", subtype: "Byt 3+kk", source: "tipar" as const },
    { ...base, id: "plzen-flat", status: "backlog" as const, city: "Plzeň", subtype: "Byt 3+kk", source: "fb" as const },
    { ...base, id: "plzen-land", status: "backlog" as const, city: "Plzeň", subtype: "Pozemek", source: "callcentrum" as const },
  ];

  it("vrátí oba zvolené typy nemovitostí, nikoliv další typy", () => {
    const result = filterNewContacts(contacts, { ...DEFAULT_NEW_CONTACT_FILTERS, subtype: ["Rodinný dům", "Byt 3+kk"] });
    expect(result.map(contact => contact.id).sort()).toEqual(["brno-flat", "brno-house", "plzen-flat"]);
  });

  it("vrátí kontakty z obou zvolených zdrojů", () => {
    const result = filterNewContacts(contacts, { ...DEFAULT_NEW_CONTACT_FILTERS, source: ["tipar", "fb"] });
    expect(result.map(contact => contact.id).sort()).toEqual(["brno-flat", "plzen-flat"]);
  });

  it("kombinuje více lokalit, typů a zdrojů, hledání výběr dál zužuje", () => {
    const filters = { ...DEFAULT_NEW_CONTACT_FILTERS, city: ["Brno", "Plzeň"], subtype: ["Rodinný dům", "Byt 3+kk"], source: ["tipar", "callcentrum"] as const };
    const result = filterNewContacts(contacts, { ...filters, source: [...filters.source] });
    expect(result.map(contact => contact.id)).toEqual(["brno-flat"]);
    expect(filterNewContacts(contacts, { ...filters, source: [...filters.source], query: "Plzeň" })).toEqual([]);
  });

  it("jedna starší hodnota odpovídá jednopoložkovému seznamu", () => {
    const legacy = { ...DEFAULT_NEW_CONTACT_FILTERS, subtype: "Byt 3+kk", source: "tipar" as const };
    expect(filterNewContacts(contacts, legacy)).toEqual(filterNewContacts(contacts, { ...legacy, subtype: ["Byt 3+kk"], source: ["tipar"] }));
  });

  it("vymazání výběrů vrací všechny nabídky a nemění vstupní data", () => {
    const before = JSON.stringify(contacts);
    const empty = { ...DEFAULT_NEW_CONTACT_FILTERS, subtype: [], source: [] };
    expect(filterNewContacts(contacts, empty)).toEqual(filterNewContacts(contacts, DEFAULT_NEW_CONTACT_FILTERS));
    expect(JSON.stringify(contacts)).toBe(before);
  });
});
