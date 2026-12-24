"use client";

import { useEffect, useRef, useState } from "react";
import { Phone, CalendarClock, ArrowRight } from "lucide-react";
import AccessibleModal from "./AccessibleModal";
import { allowedMoves, COLUMN_LABEL_CS } from "./allowedMoves";
import { SOURCE_LABEL, TYPE_LABEL } from "./labels";
import { getQueuePresentation } from "./queuePresentation";
import { getAttemptCount } from "./stateLogic";
import StatusPill from "./StatusPill";
import WorkComposer from "./WorkComposer";
import { formatPragueDateTime } from "./time";
import type { ActionFeedback, ColumnId, Contact, OutcomeInput, SubmitResult } from "./types";
import type { WorkspaceInput } from "./workspaceLogic";

export default function ContactDetail({ contact, now, active, feedback, onClose, onMove, onSchedule, onOutcome, onWorkspace, onAdvance, nextName, position }: {
  contact: Contact; now: number; active: boolean; feedback: ActionFeedback | null;
  onClose: () => void; onMove: (target: ColumnId) => void; onSchedule: () => void;
  onOutcome: (input: OutcomeInput) => SubmitResult;
  onWorkspace: (input: WorkspaceInput) => SubmitResult;
  onAdvance: () => void; nextName?: string; position: string;
}) {
  const previousStatus = useRef(contact.status);
  useEffect(() => {
    if (previousStatus.current !== contact.status) {
      document.getElementById("work-composer-heading")?.focus();
      previousStatus.current = contact.status;
    }
  }, [contact.status]);
  const [reopenReason, setReopenReason] = useState("");
  const [reopenError, setReopenError] = useState("");
  const [allHistory, setAllHistory] = useState(false);
  const attention = getQueuePresentation(contact, now);
  const history = [...contact.history].sort((a,b) => b.at-a.at);
  const relevant = history.filter(e => ["call_attempt", "note", "activity_completed"].includes(e.type) || (e.type === "status_change" && e.label === "Jednání znovu otevřeno"));
  const latestNote = relevant.find(e => e.note);
  const terminal = ["listed", "disqualified"].includes(contact.status);
  const isNew = contact.status === "backlog";
  return <AccessibleModal title={contact.name} description={`${contact.subtype} · ${contact.city}`} onClose={onClose} size="lg" active={active}>
    <div className="work-identity flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 sm:px-6">
      <div className="flex items-center gap-2"><Phone className="size-4" aria-hidden="true" /><strong className="dc-text-primary text-base font-semibold">{contact.phone}</strong><span className="dc-text-faint text-xs">Demo · bez vytáčení</span></div>
      <span className="dc-text-muted text-xs">{position}</span>
    </div>
    {feedback && <div role="status" className={`${feedback.tone === "error" ? "tone-danger" : "tone-success"} mx-5 mt-4 rounded-xl px-4 py-3 text-sm`}><strong>{feedback.title}</strong><p className="mt-1">{feedback.nextStep || feedback.description}</p></div>}
    <div className="work-detail-grid">
      <aside className="work-context">
        <div className="flex items-center justify-between gap-2"><h3 className="dc-text-primary text-sm font-semibold">Před kontaktem</h3><StatusPill status={contact.status} /></div>
        <section className="work-context-section">
          <div className="dc-text-muted flex items-center gap-2 text-xs"><CalendarClock className="size-4" />{isNew ? "Nový kontakt" : terminal ? "Uzavřený kontakt" : "Aktuální úkol"}</div>
          <p className={`mt-2 text-sm font-medium ${attention.kind === "overdue" ? "urgency-overdue-ink" : "dc-text-primary"}`}>{isNew ? "Prohlédněte si kontext a převezměte kontakt do své fronty." : attention.reason}</p>
          {contact.nextActivity && <time className="dc-text-muted mt-1 block text-sm" dateTime={new Date(contact.nextActivity.dueAt).toISOString()}>{formatPragueDateTime(contact.nextActivity.dueAt)}</time>}
          {!isNew && !terminal && <button type="button" className="button-quiet mt-2 min-h-9 px-0 text-xs underline underline-offset-4" onClick={onSchedule}>{contact.nextActivity ? "Změnit domluvený termín" : "Naplánovat aktivitu"}</button>}
        </section>
        <section className="work-context-section"><h4 className="dc-text-muted text-xs">Poslední dohoda / poznámka</h4><p className="dc-text-primary mt-2 whitespace-pre-wrap text-sm leading-relaxed">{latestNote?.note || "Zatím bez poznámky. Při prvním kontaktu doplňte důležité souvislosti."}</p>{latestNote && <p className="dc-text-faint mt-2 text-xs">{formatPragueDateTime(latestNote.at)}</p>}</section>
        <details className="work-context-section"><summary className="focus-ring dc-text-primary cursor-pointer text-sm font-medium">Údaje a další možnosti</summary><dl className="dc-text-muted mt-3 space-y-3 text-sm"><div><dt>Nemovitost</dt><dd className="dc-text-primary">{TYPE_LABEL[contact.type]} · {contact.subtype} · {contact.city}</dd></div><div><dt>Zdroj</dt><dd className="dc-text-primary">{SOURCE_LABEL[contact.source]}</dd></div><div><dt>E-mail</dt><dd className="dc-text-primary break-all">{contact.email}</dd></div><div><dt>Pokusy o hovor</dt><dd className="dc-text-primary">{getAttemptCount(contact)}</dd></div></dl>
          {!isNew && allowedMoves[contact.status].filter(t => !["listed", "meeting", "call_later"].includes(t)).map(target => <button key={target} type="button" onClick={() => onMove(target)} className="button-quiet mt-3 w-full justify-start text-xs">Přesunout: {COLUMN_LABEL_CS[target]}</button>)}
          {terminal && <form className="mt-4 border-t pt-4" onSubmit={event => { event.preventDefault(); if (!reopenReason.trim()) { setReopenError("Doplňte důvod znovuotevření."); return; } const response = onWorkspace({ kind: "reopen", note: reopenReason }); if (!response.accepted) setReopenError(response.message); }}><label className="dc-text-primary text-sm" htmlFor="reopen-reason">Důvod znovuotevření</label><textarea id="reopen-reason" className="field mt-2 w-full p-2 text-sm" value={reopenReason} onChange={event => setReopenReason(event.target.value)} rows={2} maxLength={500} /><p className="dc-text-muted mt-1 text-xs">Historie zůstane zachovaná. Kontakt se vrátí do K řešení.</p>{reopenError && <p role="alert" className="urgency-overdue-ink text-sm">{reopenError}</p>}<button type="submit" className="button-secondary mt-2 text-xs">Znovu otevřít jednání</button></form>}
        </details>
      </aside>
      <div className="work-main">
        {isNew && <section className="surface-subtle mb-5 rounded-xl p-4"><h3 className="dc-text-primary font-semibold">Převzít kontakt</h3><p className="dc-text-muted mt-1 text-sm">Přidá se do K řešení. Potom zde rovnou zaznamenáte první hovor.</p><button type="button" className="button-primary mt-3" onClick={() => onMove("to_call")}>Začít zpracovávat <ArrowRight className="size-4" /></button></section>}
        {contact.status === "call_later" && <section className="surface-subtle mb-5 rounded-xl p-4"><h3 className="dc-text-primary text-sm font-semibold">Hovor je naplánovaný na později</h3><p className="dc-text-muted mt-1 text-sm">Pokud jste s kontaktem mluvili dříve, můžete výsledek zapsat už nyní.</p><button type="button" className="button-secondary mt-3" onClick={() => onMove("to_call")}>Přejít k zápisu hovoru</button></section>}
        <WorkComposer key={`${contact.id}-${contact.status}`} contact={contact} nextName={nextName} onOutcome={onOutcome} onWorkspace={onWorkspace} onAdvance={onAdvance} />
        <section className="work-history mt-6 border-t pt-5" aria-label="Historie kontaktu">
          <div className="flex items-center justify-between gap-3"><h3 className="dc-text-primary text-sm font-semibold">{allHistory ? "Celá historie" : "Poslední zápisy"}</h3><button className="button-quiet min-h-9 text-xs" type="button" onClick={() => setAllHistory(!allHistory)} aria-expanded={allHistory}>{allHistory ? "Jen poslední zápisy" : `Celá historie (${history.length})`}</button></div>
          <ol className="mt-2 space-y-3">{(allHistory ? history : relevant.filter(e => e.id !== latestNote?.id).slice(0,3)).map(entry => <li key={entry.id} className="work-history-entry border-l-2 pl-3"><p className="dc-text-primary text-sm font-medium">{entry.label}</p><time className="dc-text-faint text-xs">{formatPragueDateTime(entry.at)}</time>{entry.note && <p className="dc-text-muted mt-1 whitespace-pre-wrap text-sm leading-relaxed">{entry.note}</p>}</li>)}</ol>
          {!allHistory && relevant.filter(e => e.id !== latestNote?.id).length === 0 && <p className="dc-text-muted mt-2 text-sm">Žádné starší zápisy. Systémové změny najdete v celé historii.</p>}
        </section>
      </div>
    </div>
  </AccessibleModal>;
}
