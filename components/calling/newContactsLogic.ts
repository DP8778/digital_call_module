import type { Contact } from "./types";
import type { NewContactFilters } from "./uiState";

export function selectedValues<T extends string>(selection: T | T[] | "all"): T[] {
  return Array.isArray(selection) ? [...new Set(selection)] : selection === "all" ? [] : [selection];
}

export function selectedCities(city: NewContactFilters["city"]): string[] {
  return selectedValues(city);
}

export function getNewContacts(contacts: Contact[]): Contact[] {
  return contacts.filter((contact) => contact.status === "backlog");
}

export function filterNewContacts(contacts: Contact[], filters: NewContactFilters): Contact[] {
  const query = filters.query.trim().toLocaleLowerCase("cs");
  const cities = selectedCities(filters.city);
  const subtypes = selectedValues(filters.subtype);
  const sources = selectedValues(filters.source);
  return getNewContacts(contacts)
    .filter((contact) => cities.length === 0 || cities.includes(contact.city))
    .filter((contact) => filters.type === "all" || contact.type === filters.type)
    .filter((contact) => subtypes.length === 0 || subtypes.includes(contact.subtype))
    .filter((contact) => sources.length === 0 || sources.includes(contact.source))
    .filter((contact) => !query || [contact.name, contact.city, contact.subtype].join(" ").toLocaleLowerCase("cs").includes(query))
    .sort((a, b) => (filters.sort === "newest" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt) || a.name.localeCompare(b.name, "cs"));
}
