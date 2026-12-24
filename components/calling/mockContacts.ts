import { DEMO_SCHEMA_VERSION } from "./demoConstants";
import { addPragueCalendarDays, pragueDayStart } from "./time";
import type { Contact, ContactSource, DemoState, TimelineEntry } from "./types";

type Seed = Pick<
  Contact,
  "id" | "name" | "type" | "subtype" | "city" | "source" | "status"
> & {
  activity?: { type: "call" | "meeting"; day: number; hour: number };
  previousAttempt?: { daysAgo: number; label: string; note: string };
  addedDaysAgo?: number;
};

const SEEDS: Seed[] = [
  { id: "demo-1", name: "Anna Novotná", type: "prodej", subtype: "Byt 3+kk", city: "Praha 7", source: "fb", status: "to_call", activity: { type: "call", day: -1, hour: 16 }, previousAttempt: { daysAgo: 3, label: "Nedovoláno", note: "Preferuje kontakt po 15. hodině." } },
  { id: "demo-2", name: "Petr Dvořák", type: "prodej", subtype: "Rodinný dům", city: "Beroun", source: "inzerce", status: "call_later", activity: { type: "call", day: 0, hour: 14 }, previousAttempt: { daysAgo: 2, label: "Ozvat se později", note: "Potřebuje nejdřív doplnit podklady." } },
  { id: "demo-3", name: "Lucie Jelínková", type: "pronajem", subtype: "Byt 2+kk", city: "Praha 10", source: "callcentrum", status: "meeting", activity: { type: "meeting", day: 0, hour: 17 }, previousAttempt: { daysAgo: 4, label: "Domluvena schůzka", note: "Schůzka na místě u nemovitosti." } },
  { id: "demo-4", name: "Marek Černý", type: "prodej", subtype: "Pozemek", city: "Kladno", source: "tipar", status: "to_call", activity: { type: "call", day: 0, hour: 10 } },
  { id: "demo-5", name: "Eva Králová", type: "prodej", subtype: "Byt 4+kk", city: "Plzeň", source: "inzerce", status: "meeting", activity: { type: "meeting", day: -1, hour: 11 }, previousAttempt: { daysAgo: 5, label: "Domluvena schůzka", note: "Po schůzce potvrdit další postup." } },
  { id: "demo-6", name: "Tomáš Urban", type: "pronajem", subtype: "Komerční prostor", city: "Brno", source: "fb", status: "call_later", activity: { type: "call", day: 1, hour: 9 }, previousAttempt: { daysAgo: 1, label: "Ozvat se později", note: "Dopoledne má více času." } },
  { id: "demo-7", name: "Jana Benešová", type: "prodej", subtype: "Rodinný dům", city: "Pardubice", source: "callcentrum", status: "backlog" },
  { id: "demo-8", name: "Michal Horák", type: "prodej", subtype: "Byt 1+1", city: "Olomouc", source: "inzerce", status: "backlog" },
  { id: "demo-9", name: "Klára Veselá", type: "pronajem", subtype: "Ateliér", city: "Praha 3", source: "tipar", status: "listed", previousAttempt: { daysAgo: 8, label: "Domluvena schůzka", note: "Ukázkový dokončený případ." } },
  { id: "demo-10", name: "Radek Kučera", type: "prodej", subtype: "Rekreační chata", city: "Jihlava", source: "fb", status: "disqualified", previousAttempt: { daysAgo: 6, label: "Kontakt vyřazen", note: "O službu nyní nemá zájem." } },
  { id: "demo-11", name: "Alena Fialová", type: "prodej", subtype: "Byt 2+1", city: "Liberec", source: "tipar", status: "call_later", activity: { type: "call", day: -1, hour: 9 }, previousAttempt: { daysAgo: 2, label: "Nedovoláno", note: "Druhý pokus naplánován na ráno." } },
  { id: "demo-12", name: "David Soukup", type: "pronajem", subtype: "Byt 3+kk", city: "Hradec Králové", source: "callcentrum", status: "meeting", activity: { type: "meeting", day: 3, hour: 13 }, previousAttempt: { daysAgo: 1, label: "Domluvena schůzka", note: "Online konzultace." } },
  { id: "demo-13", name: "Karolína Šimková", type: "pronajem", subtype: "Byt 2+kk", city: "Praha 7", source: "fb", status: "backlog", addedDaysAgo: 1 },
  { id: "demo-14", name: "Ondřej Malý", type: "prodej", subtype: "Rodinný dům", city: "Brno", source: "tipar", status: "backlog", addedDaysAgo: 3 },
  { id: "demo-15", name: "Tereza Pokorná", type: "prodej", subtype: "Byt 3+kk", city: "Plzeň", source: "inzerce", status: "backlog", addedDaysAgo: 6 },
  { id: "demo-16", name: "Filip Němec", type: "pronajem", subtype: "Komerční prostor", city: "Praha 10", source: "callcentrum", status: "backlog", addedDaysAgo: 9 },
  { id: "demo-17", name: "Barbora Procházková", type: "prodej", subtype: "Pozemek", city: "Olomouc", source: "fb", status: "backlog", addedDaysAgo: 12 },
  { id: "demo-18", name: "Jakub Svoboda", type: "pronajem", subtype: "Byt 1+kk", city: "České Budějovice", source: "inzerce", status: "backlog", addedDaysAgo: 2 },
  { id: "demo-19", name: "Veronika Hájková", type: "prodej", subtype: "Řadový dům", city: "Kolín", source: "tipar", status: "to_call", previousAttempt: { daysAgo: 2, label: "Nedovoláno", note: "Prosí o zavolání po návratu z práce." } },
  { id: "demo-20", name: "Martin Kříž", type: "pronajem", subtype: "Kancelář", city: "Ostrava", source: "callcentrum", status: "meeting", activity: { type: "meeting", day: 0, hour: 15 }, previousAttempt: { daysAgo: 3, label: "Domluvena schůzka", note: "Připravit půdorys a přehled provozních nákladů." } },
  { id: "demo-21", name: "Kateřina Růžičková", type: "prodej", subtype: "Chalupa", city: "Trutnov", source: "fb", status: "backlog", addedDaysAgo: 5 },
  { id: "demo-22", name: "Jan Pospíšil", type: "prodej", subtype: "Byt 2+1", city: "Zlín", source: "inzerce", status: "call_later", activity: { type: "call", day: -2, hour: 14 }, previousAttempt: { daysAgo: 5, label: "Ozvat se později", note: "Rozhoduje se se spoluvlastníkem, zavolat oběma společně." } },
  { id: "demo-23", name: "Monika Doležalová", type: "pronajem", subtype: "Garáž", city: "Pardubice", source: "tipar", status: "backlog", addedDaysAgo: 1 },
  { id: "demo-24", name: "Lukáš Mareš", type: "prodej", subtype: "Rodinný dům", city: "Tábor", source: "callcentrum", status: "listed", previousAttempt: { daysAgo: 7, label: "Domluvena schůzka", note: "Podklady převzaty, nemovitost zařazena do nabídky." } },
  { id: "demo-25", name: "Petra Sedláčková", type: "pronajem", subtype: "Byt 3+1", city: "Karlovy Vary", source: "fb", status: "backlog", addedDaysAgo: 8 },
  { id: "demo-26", name: "Adam Tichý", type: "prodej", subtype: "Pozemek", city: "Benešov", source: "tipar", status: "meeting", activity: { type: "meeting", day: 2, hour: 10 }, previousAttempt: { daysAgo: 2, label: "Domluvena schůzka", note: "Na místě projít hranice parcely a příjezdovou cestu." } },
  { id: "demo-27", name: "Simona Bartošová", type: "pronajem", subtype: "Ateliér", city: "Brno", source: "inzerce", status: "backlog", addedDaysAgo: 4 },
  { id: "demo-28", name: "Daniel Vávra", type: "prodej", subtype: "Byt 4+1", city: "Ústí nad Labem", source: "callcentrum", status: "to_call" },
  { id: "demo-29", name: "Lenka Urbanová", type: "prodej", subtype: "Rekreační chata", city: "Česká Lípa", source: "fb", status: "backlog", addedDaysAgo: 11 },
  { id: "demo-30", name: "Jiří Šťastný", type: "pronajem", subtype: "Sklad", city: "Mladá Boleslav", source: "inzerce", status: "call_later", activity: { type: "call", day: 0, hour: 18 }, previousAttempt: { daysAgo: 1, label: "Ozvat se později", note: "Upřesnit možnost příjezdu dodávky a délku nájmu." } },
  { id: "demo-31", name: "Nikola Matoušková", type: "prodej", subtype: "Mezonet", city: "Praha 6", source: "tipar", status: "backlog", addedDaysAgo: 3 },
  { id: "demo-32", name: "Vojtěch Čermák", type: "prodej", subtype: "Rodinný dům", city: "Jablonec nad Nisou", source: "fb", status: "meeting", activity: { type: "meeting", day: -1, hour: 13 }, previousAttempt: { daysAgo: 4, label: "Domluvena schůzka", note: "Po prohlídce připravit návrh prodejní ceny." } },
  { id: "demo-33", name: "Zuzana Hrušková", type: "pronajem", subtype: "Byt 1+1", city: "Jihlava", source: "callcentrum", status: "backlog", addedDaysAgo: 6 },
  { id: "demo-34", name: "Roman Beneš", type: "prodej", subtype: "Komerční prostor", city: "Opava", source: "inzerce", status: "disqualified", previousAttempt: { daysAgo: 3, label: "Kontakt vyřazen", note: "Majitel prodej odložil, další kontakt si nyní nepřeje." } },
  { id: "demo-35", name: "Eliška Vaňková", type: "pronajem", subtype: "Byt 2+kk", city: "Hradec Králové", source: "tipar", status: "backlog", addedDaysAgo: 2 },
  { id: "demo-36", name: "Milan Krejčí", type: "prodej", subtype: "Chalupa", city: "Jičín", source: "callcentrum", status: "call_later", activity: { type: "call", day: 3, hour: 16 }, previousAttempt: { daysAgo: 1, label: "Ozvat se později", note: "Čeká na výpis z katastru a fotografie interiéru." } },
  { id: "demo-37", name: "Andrea Němcová", type: "prodej", subtype: "Byt 3+kk", city: "Olomouc", source: "fb", status: "backlog", addedDaysAgo: 9 },
  { id: "demo-38", name: "Pavel Navrátil", type: "pronajem", subtype: "Komerční prostor", city: "Plzeň", source: "tipar", status: "to_call", activity: { type: "call", day: -3, hour: 11 }, previousAttempt: { daysAgo: 6, label: "Nedovoláno", note: "Jde o přízemní provozovnu, ověřit účel využití." } },
  { id: "demo-39", name: "Kristýna Sýkorová", type: "prodej", subtype: "Řadový dům", city: "Chrudim", source: "inzerce", status: "backlog", addedDaysAgo: 1 },
  { id: "demo-40", name: "David Blažek", type: "pronajem", subtype: "Byt 2+1", city: "Teplice", source: "callcentrum", status: "listed", previousAttempt: { daysAgo: 5, label: "Domluvena schůzka", note: "Nájemní podmínky potvrzeny, nabídka zveřejněna." } },
  { id: "demo-41", name: "Ivana Marková", type: "prodej", subtype: "Pozemek", city: "Nymburk", source: "fb", status: "backlog", addedDaysAgo: 7 },
  { id: "demo-42", name: "Matěj Duda", type: "prodej", subtype: "Byt 1+kk", city: "Praha 4", source: "inzerce", status: "to_call" },
  { id: "demo-43", name: "Michaela Vlčková", type: "pronajem", subtype: "Rodinný dům", city: "České Budějovice", source: "tipar", status: "backlog", addedDaysAgo: 4 },
  { id: "demo-44", name: "Štěpán Holub", type: "prodej", subtype: "Garáž", city: "Most", source: "callcentrum", status: "meeting", activity: { type: "meeting", day: 0, hour: 19 }, previousAttempt: { daysAgo: 2, label: "Domluvena schůzka", note: "Předání klíčů a zaměření garáže." } },
  { id: "demo-45", name: "Gabriela Konečná", type: "pronajem", subtype: "Kancelář", city: "Zlín", source: "fb", status: "backlog", addedDaysAgo: 10 },
  { id: "demo-46", name: "Karel Fiala", type: "prodej", subtype: "Rodinný dům", city: "Písek", source: "tipar", status: "call_later", activity: { type: "call", day: 1, hour: 12 }, previousAttempt: { daysAgo: 3, label: "Ozvat se později", note: "Projednat termín focení, dům je zatím obývaný." } },
  { id: "demo-47", name: "Denisa Jandová", type: "prodej", subtype: "Byt 4+kk", city: "Ostrava", source: "inzerce", status: "backlog", addedDaysAgo: 5 },
  { id: "demo-48", name: "Patrik Šimek", type: "pronajem", subtype: "Sklad", city: "Havlíčkův Brod", source: "callcentrum", status: "disqualified", previousAttempt: { daysAgo: 4, label: "Kontakt vyřazen", note: "Prostor již pronajat jiným zájemcem." } },
  { id: "demo-49", name: "Vendula Ševčíková", type: "prodej", subtype: "Chalupa", city: "Děčín", source: "fb", status: "backlog", addedDaysAgo: 3 },
  { id: "demo-50", name: "Richard Bednář", type: "pronajem", subtype: "Byt 3+1", city: "Kroměříž", source: "inzerce", status: "to_call", previousAttempt: { daysAgo: 1, label: "Nedovoláno", note: "Zavolat odpoledne, dopoledne je na směně." } },
  { id: "demo-51", name: "Pavlína Kadlecová", type: "prodej", subtype: "Pozemek", city: "Kutná Hora", source: "tipar", status: "backlog", addedDaysAgo: 8 },
  { id: "demo-52", name: "Aleš Musil", type: "prodej", subtype: "Mezonet", city: "Praha 5", source: "fb", status: "meeting", activity: { type: "meeting", day: 5, hour: 14 }, previousAttempt: { daysAgo: 2, label: "Domluvena schůzka", note: "Probrat stav rekonstrukce a právní dokumentaci." } },
  { id: "demo-53", name: "Irena Špačková", type: "pronajem", subtype: "Byt 2+kk", city: "Liberec", source: "callcentrum", status: "backlog", addedDaysAgo: 2 },
  { id: "demo-54", name: "Stanislav Němeček", type: "prodej", subtype: "Rekreační chata", city: "Břeclav", source: "inzerce", status: "call_later", activity: { type: "call", day: -1, hour: 17 }, previousAttempt: { daysAgo: 4, label: "Ozvat se později", note: "Ověřit sezónní přístup k chatě a dostupnost vody." } },
  { id: "demo-55", name: "Adéla Beranová", type: "pronajem", subtype: "Ateliér", city: "Praha 2", source: "tipar", status: "backlog", addedDaysAgo: 6 },
  { id: "demo-56", name: "Dušan Rybář", type: "prodej", subtype: "Řadový dům", city: "Český Krumlov", source: "fb", status: "listed", previousAttempt: { daysAgo: 9, label: "Domluvena schůzka", note: "Zprostředkování potvrzeno, inzerát je v nabídce." } },
  { id: "demo-57", name: "Renata Hrubá", type: "prodej", subtype: "Byt 2+1", city: "Cheb", source: "callcentrum", status: "backlog", addedDaysAgo: 1 },
  { id: "demo-58", name: "Bohumil Zeman", type: "pronajem", subtype: "Komerční prostor", city: "Třebíč", source: "tipar", status: "call_later", previousAttempt: { daysAgo: 2, label: "Ozvat se později", note: "Čeká na podklady od správce; domluvit další termín." } },
  { id: "demo-59", name: "Natálie Havelková", type: "prodej", subtype: "Rodinný dům", city: "Frýdek-Místek", source: "inzerce", status: "backlog", addedDaysAgo: 4 },
  { id: "demo-60", name: "Erik Šustr", type: "pronajem", subtype: "Byt 1+kk", city: "Jablonec nad Nisou", source: "fb", status: "backlog", addedDaysAgo: 13 },
];

const SOURCE_INDEX: Record<ContactSource, number> = {
  inzerce: 1,
  tipar: 2,
  fb: 3,
  callcentrum: 4,
};

export function createDemoState(now: number): DemoState {
  const today = pragueDayStart(now);
  const contacts = SEEDS.map((seed, index): Contact => {
    const createdAt = addPragueCalendarDays(today, -(seed.addedDaysAgo ?? (14 + index)), 9 + (index % 7));
    const history: TimelineEntry[] = [];
    if (seed.previousAttempt) {
      const at = addPragueCalendarDays(today, -seed.previousAttempt.daysAgo, 15);
      history.push({
        id: `${seed.id}-seed-attempt`,
        at,
        type: "call_attempt",
        label: seed.previousAttempt.label,
        note: seed.previousAttempt.note,
      });
    }
    history.push({
      id: `${seed.id}-created`,
      at: createdAt,
      type: "created",
      label: "Kontakt přidán do dema",
    });
    const dueAt = seed.activity
      ? addPragueCalendarDays(today, seed.activity.day, seed.activity.hour)
      : null;
    return {
      id: seed.id,
      name: seed.name,
      phone: `+420 ••• ••• ${String(100 + index).slice(-3)}`,
      email: `demo.${index + 1}@example.invalid`,
      type: seed.type,
      subtype: seed.subtype,
      city: seed.city,
      source: seed.source,
      status: seed.status,
      createdAt,
      statusUpdatedAt: history[0].at,
      nextActivity: dueAt
        ? { id: `${seed.id}-activity-${SOURCE_INDEX[seed.source]}`, type: seed.activity!.type, dueAt }
        : null,
      history,
    };
  });
  return { schemaVersion: DEMO_SCHEMA_VERSION, updatedAt: now, contacts };
}
