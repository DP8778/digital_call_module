"use client";

import { AlertCircle, ArrowRight, CalendarClock, CircleCheck, Inbox, MessageSquareText, PhoneCall, RotateCcw, Search } from "lucide-react";
import { useMemo } from "react";
import FilterSelect from "./FilterSelect";
import ContactSearchInput from "./ContactSearchInput";
import ActiveFilters from "./ActiveFilters";
import { COLUMN_LABEL_CS } from "./allowedMoves";
import { SOURCE_LABEL } from "./labels";
import {
  formatAttemptCount,
  formatCzechCount,
  filterQueueContacts,
  getFirstAttentionContact,
  getQueueGroup,
  getQueueSummary,
  orderWorkQueue,
  type QueueGroupId,
} from "./queueLogic";
import { getLatestBrokerNote, getQueuePresentation } from "./queuePresentation";
import { getAttemptCount } from "./stateLogic";
import StatusPill from "./StatusPill";
import { formatPragueDate, formatPragueTimePrecise } from "./time";
import type { QueueFilters } from "./uiState";
import type { ColumnId, Contact } from "./types";

const GROUP_META: Record<QueueGroupId, { title: string; description: string }> = {
  missed: { title: "Zmeškané", description: "Termín už uplynul — rozhodněte o dalším kroku" },
  ready: { title: "Připraveno k hovoru", description: "Bez domluveného termínu · lze řešit nyní" },
  today: { title: "Dnes naplánováno", description: "Domluvené aktivity na zbytek dne" },
  unscheduled: { title: "Bez termínu", description: "Kontakty bez určené příští aktivity" },
  later: { title: "Později", description: "Aktivity po dnešku; nyní nevyžadují zásah" },
};

type Props = {
  contacts: Contact[];
  now: number;
  filters: QueueFilters;
  selectedId: string | null;
  onFiltersChange: (filters: QueueFilters) => void;
  onOpenContact: (contact: Contact) => void;
  onResetDemo: () => void;
  onGoToNew: () => void;
};

function QueueContactRow({ contact, now, selected, onOpen }: { contact: Contact; now: number; selected: boolean; onOpen: () => void }) {
  const presentation = getQueuePresentation(contact, now);
  const note = getLatestBrokerNote(contact);
  const urgencyInk = presentation.kind === "overdue"
    ? "urgency-overdue-ink"
    : presentation.kind === "ready" || presentation.kind === "missing"
      ? "urgency-ready-ink"
      : "dc-text-muted";

  return (
    <button id={`queue-contact-${contact.id}`} type="button" data-selected={selected} data-has-note={Boolean(note)} data-urgency={presentation.kind} onClick={onOpen} className="queue-timeline-row focus-ring group">
      <span className="queue-timeline-when">
        {presentation.dueAt !== null ? (
          <time dateTime={new Date(presentation.dueAt).toISOString()} className="queue-timeline-date">
            <span>{formatPragueDate(presentation.dueAt)}</span>
            <strong>{formatPragueTimePrecise(presentation.dueAt)}</strong>
          </time>
        ) : <span className="queue-timeline-date queue-timeline-date-empty">{presentation.kind === "ready" ? "Nyní" : "Bez termínu"}</span>}
        {presentation.badge ? <span className={`queue-urgency-label ${urgencyInk}`}>{presentation.kind === "overdue" ? <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" /> : presentation.kind === "ready" ? <PhoneCall className="size-3.5 shrink-0" aria-hidden="true" /> : presentation.kind === "missing" ? <CalendarClock className="size-3.5 shrink-0" aria-hidden="true" /> : null}{presentation.badge}</span> : null}
      </span>
      <span className="queue-timeline-identity">
        <strong className="dc-text-primary dc-wrap-anywhere queue-timeline-name">{contact.name}</strong>
        <span className="dc-text-muted dc-wrap-anywhere queue-timeline-property">{contact.subtype} · {contact.city}</span>
        <span className="dc-text-faint queue-timeline-source">{SOURCE_LABEL[contact.source]} · {formatAttemptCount(getAttemptCount(contact))}</span>
      </span>
      {note ? <span className="queue-timeline-note"><span className="queue-timeline-note-label"><MessageSquareText className="size-3.5 shrink-0" aria-hidden="true" />Poznámka makléře</span><span className="queue-timeline-note-copy">{note}</span></span> : null}
      <span className="queue-timeline-end">
        <span className="queue-timeline-activity">{presentation.activity}</span>
        <StatusPill status={contact.status} />
        <span className="queue-timeline-open">Otevřít detail <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
      </span>
    </button>
  );
}

export default function TodayView({ contacts, now, filters, selectedId, onFiltersChange, onOpenContact, onResetDemo, onGoToNew }: Props) {
  const backlogCount = contacts.filter((contact) => contact.status === "backlog").length;
  const workCount = contacts.filter((contact) => contact.status === "to_call" || contact.status === "call_later" || contact.status === "meeting").length;
  const filtersActive = filters.query.trim() !== "" || filters.source !== "all" || filters.status !== "all";

  const filteredContacts = useMemo(() => {
    return orderWorkQueue(filterQueueContacts(contacts, filters), now);
  }, [contacts, filters, now]);

  const groups = useMemo(() => (Object.keys(GROUP_META) as QueueGroupId[]).map((id) => ({
    id,
    ...GROUP_META[id],
    contacts: filteredContacts.filter((contact) => getQueueGroup(contact, now) === id),
  })), [filteredContacts, now]);

  const summary = getQueueSummary(contacts, filteredContacts, now);
  const firstAttention = getFirstAttentionContact(filteredContacts, now);

  function clearFilters() {
    onFiltersChange({ query: "", source: "all", status: "all" });
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-9 pt-7 sm:px-6 sm:pt-9">
      <div className="mb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Pracovní fronta</p>
            <h1 id="queue-heading" tabIndex={-1} className="dc-text-primary focus-ring mt-1 rounded-lg text-2xl font-bold tracking-[-0.035em] sm:text-[2rem]">K řešení</h1>
            <p className="dc-text-muted mt-1.5 max-w-2xl text-sm leading-relaxed">Nejdřív vyřešte prošlé termíny a kontakty připravené k hovoru.</p>
          </div>
          <button type="button" onClick={onResetDemo} className="button-quiet ml-auto h-9 shrink-0 gap-1.5 px-2 text-xs"><RotateCcw className="size-3.5" aria-hidden="true" />Obnovit demo</button>
        </div>
      </div>

      <section className="queue-control-panel mb-5 grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(210px,1.1fr)_minmax(240px,1.3fr)_auto] lg:items-center" aria-label="Souhrn celé pracovní fronty">
        <div>
          <p className="queue-panel-eyebrow">Vyžaduje pozornost</p>
          <div className="mt-1 flex items-baseline gap-2"><strong className="queue-panel-count">{summary.attentionTotal}</strong><span className="queue-panel-caption">právě teď v celé frontě</span></div>
          {summary.attentionTotal === 0 ? <p className="queue-panel-muted mt-1 text-sm">Nic naléhavého. Naplánované úkoly zůstávají ve frontě.</p> : null}
        </div>
        <div className="queue-panel-breakdown flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {summary.overdueTotal > 0 ? <span className="inline-flex items-center gap-1.5"><AlertCircle className="queue-panel-overdue size-4 shrink-0" aria-hidden="true" /><strong>{formatCzechCount(summary.overdueTotal, ["prošlý termín", "prošlé termíny", "prošlých termínů"])}</strong></span> : null}
          {summary.readyNowTotal > 0 ? <span className="inline-flex items-center gap-1.5"><PhoneCall className="queue-panel-ready size-4 shrink-0" aria-hidden="true" /><strong>{formatCzechCount(summary.readyNowTotal, ["připravený hovor", "připravené hovory", "připravených hovorů"])}</strong></span> : null}
          {summary.todayRemainingTotal > 0 ? <span className="queue-panel-muted inline-flex items-center gap-1.5"><CalendarClock className="size-4 shrink-0" aria-hidden="true" />{formatCzechCount(summary.todayRemainingTotal, ["úkol", "úkoly", "úkolů"])} ještě dnes</span> : null}
          {filtersActive ? <p className="queue-panel-selection w-full">Ve výběru: {formatCzechCount(summary.selectionResults, ["výsledek", "výsledky", "výsledků"])} · {formatCzechCount(summary.selectionAttention, ["naléhavý úkol", "naléhavé úkoly", "naléhavých úkolů"])}</p> : null}
        </div>
        <div className="lg:justify-self-end">
          {firstAttention ? <button type="button" onClick={() => onOpenContact(firstAttention)} className="button-primary queue-panel-action w-full justify-between gap-4 pl-4 pr-1.5 lg:w-auto"><span>Pokračovat ve výběru</span><span className="button-icon-slot" aria-hidden="true"><ArrowRight className="size-4" /></span></button>
            : filtersActive && summary.attentionTotal > 0 ? <button type="button" onClick={clearFilters} className="button-primary queue-panel-action w-full justify-between gap-4 pl-4 pr-1.5 lg:w-auto"><span>Zobrazit celou frontu</span><span className="button-icon-slot" aria-hidden="true"><ArrowRight className="size-4" /></span></button>
              : <button type="button" className="button-primary queue-panel-action w-full lg:w-auto" disabled>Nic naléhavého k otevření</button>}
          {filtersActive && !firstAttention && summary.attentionTotal > 0 ? <p className="queue-panel-muted mt-2 max-w-[250px] text-xs lg:text-right">Ve výběru není naléhavý kontakt.</p> : null}
        </div>
      </section>

      <div className="filter-controls mb-5 grid gap-3 sm:grid-cols-2 md:grid-cols-[minmax(0,1fr)_minmax(0,180px)_minmax(0,180px)]">
        <label className="block min-w-0 sm:col-span-2 md:col-span-1">
          <span className="dc-text-muted mb-1.5 block text-xs font-semibold">Hledat kontakt</span>
          <span className="relative block">
            <Search className="dc-text-faint pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" aria-hidden="true" />
            <ContactSearchInput value={filters.query} data-selected={Boolean(filters.query.trim())} onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })} className="field h-11 w-full pl-9 pr-3 text-sm" />
          </span>
        </label>
        <label className="min-w-0">
          <span className="dc-text-muted mb-1.5 block text-xs font-semibold">Zdroj</span>
          <FilterSelect aria-label="Zdroj" value={filters.source} data-selected={filters.source !== "all"} onChange={(event) => onFiltersChange({ ...filters, source: event.target.value as QueueFilters["source"] })} className="field h-11 w-full px-3 text-sm">
            <option value="all">Všechny zdroje</option>
            {Object.entries(SOURCE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </FilterSelect>
        </label>
        <label className="min-w-0">
          <span className="dc-text-muted mb-1.5 block text-xs font-semibold">Procesní stav</span>
          <FilterSelect aria-label="Procesní stav" value={filters.status} data-selected={filters.status !== "all"} onChange={(event) => onFiltersChange({ ...filters, status: event.target.value as QueueFilters["status"] })} className="field h-11 w-full px-3 text-sm">
            <option value="all">Všechny stavy</option>
            {(["to_call", "call_later", "meeting"] as ColumnId[]).map((value) => <option key={value} value={value}>{COLUMN_LABEL_CS[value]}</option>)}
          </FilterSelect>
        </label>
      </div>

      <ActiveFilters filters={filters} onChange={onFiltersChange} />

      {filteredContacts.length === 0 ? (
        <div className="content-surface border-dashed px-5 py-14 text-center">
          {filtersActive ? <Inbox className="dc-text-faint mx-auto size-8" aria-hidden="true" /> : <CircleCheck className="dc-text-primary mx-auto size-8" aria-hidden="true" />}
          <h2 className="dc-text-primary mt-3 font-semibold">{filtersActive ? "Žádná shoda s aktivním výběrem" : "Ve frontě není žádná otevřená práce"}</h2>
          <p className="dc-text-muted mt-1 text-sm">{filtersActive ? "Zrušte některý filtr nebo se vraťte k celé frontě." : backlogCount > 0 ? `Rozpracovaných kontaktů je ${workCount}; v zásobníku čeká ${backlogCount} nových.` : "Všechny aktivní kontakty jsou zpracované."}</p>
          {!filtersActive && backlogCount > 0 ? <button type="button" onClick={onGoToNew} className="button-secondary mt-5">Zobrazit nové kontakty</button> : null}
          {filtersActive && summary.attentionTotal === 0 ? <button type="button" onClick={clearFilters} className="button-secondary mt-5">Zobrazit celou frontu</button> : null}
        </div>
      ) : (
        <div className="space-y-7">
          {groups.filter((group) => group.contacts.length > 0).map((group) => (
            <section key={group.id} aria-labelledby={`group-${group.id}`}>
              <div className="queue-group-heading" data-group={group.id}>
                {group.id === "missed" ? <AlertCircle className="urgency-overdue-ink size-4 shrink-0" aria-hidden="true" /> : group.id === "ready" ? <PhoneCall className="size-4 shrink-0" aria-hidden="true" /> : group.id === "unscheduled" ? <Inbox className="size-4 shrink-0" aria-hidden="true" /> : <CalendarClock className="size-4 shrink-0" aria-hidden="true" />}
                <h2 id={`group-${group.id}`} className="dc-text-primary font-semibold">{group.title}</h2>
                <span className="queue-group-count">{group.contacts.length}</span>
                <span className="queue-group-description">· {group.description}</span>
              </div>
              <div className="queue-list">
                {group.contacts.map((contact) => (
                  <QueueContactRow key={contact.id} contact={contact} now={now} selected={selectedId === contact.id} onOpen={() => onOpenContact(contact)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
