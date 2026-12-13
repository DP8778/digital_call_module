import { describe, expect, it } from "vitest";
import { createDemoState } from "./mockContacts";
import { parsePragueDateTime } from "./time";

const NOW = parsePragueDateTime("2026-12-13T12:00")!;

describe("pestré ukázkové kontakty", () => {
  it("nabízí alespoň 50 různých osob a dostatek kombinací pro filtry i všechny fáze procesu", () => {
    const { contacts } = createDemoState(NOW);
    expect(contacts.length).toBeGreaterThanOrEqual(50);
    expect(new Set(contacts.map((contact) => contact.id)).size).toBe(contacts.length);
    expect(new Set(contacts.map((contact) => contact.name)).size).toBe(contacts.length);
    expect(new Set(contacts.map((contact) => contact.city)).size).toBeGreaterThanOrEqual(25);
    expect(new Set(contacts.map((contact) => contact.subtype)).size).toBeGreaterThanOrEqual(12);
    expect(new Set(contacts.map((contact) => contact.source)).size).toBe(4);
    expect(new Set(contacts.map((contact) => contact.status)).size).toBe(6);
    const backlog = contacts.filter((contact) => contact.status === "backlog");
    expect(backlog.length).toBeGreaterThanOrEqual(20);
    expect(new Set(backlog.map((contact) => contact.type)).size).toBe(2);
  });

  it("udržuje smysluplné termíny a historii i po vytvoření dema v jiném období", () => {
    for (const now of [NOW, parsePragueDateTime("2027-03-29T12:00")!]) {
      for (const contact of createDemoState(now).contacts) {
        const created = contact.history.find((entry) => entry.type === "created")!;
        expect(created.at).toBe(contact.createdAt);
        expect(contact.createdAt).toBeLessThan(now);
        for (const entry of contact.history) {
          expect(entry.at).toBeGreaterThanOrEqual(contact.createdAt);
          expect(entry.at).toBeLessThanOrEqual(now);
        }
        if (contact.status === "backlog" || contact.status === "listed" || contact.status === "disqualified") {
          expect(contact.nextActivity).toBeNull();
        }
        if (contact.nextActivity) {
          expect(contact.nextActivity.dueAt).toBeGreaterThan(contact.createdAt);
          expect(contact.nextActivity.type).toBe(contact.status === "meeting" ? "meeting" : "call");
        }
      }
    }
  });
});
