"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { ChevronDown, Search, X } from "lucide-react";

type Props = { cities: string[]; selected: string[]; onSave: (cities: string[]) => void };
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("cs");

function LocationChoices({ cities, selected, onSave }: Props) {
  const [draft, setDraft] = useState(selected);
  const [query, setQuery] = useState("");
  const visible = cities.filter(city => normalize(city).includes(normalize(query.trim())));
  return <>
    <header className="dc-location-header">
      <div className="flex items-center justify-between gap-3"><Popover.Title className="text-sm font-semibold">Vybrat lokality</Popover.Title><Popover.Close className="button-quiet size-9 px-0" aria-label="Zavřít bez uložení"><X size={16} /></Popover.Close></div>
      <Popover.Description className="dc-text-muted mb-3 text-xs">Vyberte jedno nebo více měst z nabídky kontaktů.</Popover.Description>
      <div className="relative"><Search size={16} aria-hidden="true" className="dc-text-faint pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" /><input type="search" className="field h-11 w-full pl-9 pr-3 text-sm" value={query} onChange={event => setQuery(event.target.value)} placeholder="Hledat město…" aria-label="Hledat město v nabídce" /></div>
    </header>
    <fieldset className="dc-location-list"><legend className="sr-only">Města</legend>
      {visible.map(city => <label key={city} className="dc-location-option" data-checked={draft.includes(city)}><span>{city}</span><input type="checkbox" checked={draft.includes(city)} onChange={event => setDraft(current => event.target.checked ? [...current, city] : current.filter(value => value !== city))} className="dc-location-checkbox" /></label>)}
      {!visible.length && <p className="dc-text-muted p-4 text-sm" role="status">Žádné město neodpovídá hledání.</p>}
    </fieldset>
    <footer className="dc-location-footer"><p className="dc-text-muted mb-3 text-xs" role="status">{draft.length ? `Vybrané lokality: ${draft.length}` : "Bez omezení lokality"}</p><div className="grid grid-cols-2 gap-2"><button type="button" className="button-secondary min-h-11" onClick={() => setDraft([])} disabled={!draft.length}>Vymazat</button><button type="button" className="button-primary min-h-11" onClick={() => onSave(draft)}>Uložit{draft.length ? ` (${draft.length})` : ""}</button></div></footer>
  </>;
}

export default function LocationFilter({ cities, selected, onSave }: Props) {
  const [open, setOpen] = useState(false);
  const label = !selected.length ? "Všechny lokality" : selected.length === 1 ? selected[0] : `Lokality (${selected.length})`;
  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger className="field new-filter-field dc-select-trigger h-11 w-full px-3 text-sm" aria-label={`Lokalita: ${label}`} data-selected={selected.length > 0}><span className="dc-select-value">{label}</span><ChevronDown size={16} aria-hidden="true" className="dc-select-icon" /></Popover.Trigger>
    <Popover.Portal><Popover.Positioner sideOffset={8} align="start" className="dc-select-positioner"><Popover.Popup className="dc-location-popup">
      {open && <LocationChoices cities={cities} selected={selected} onSave={values => { onSave(values); setOpen(false); }} />}
    </Popover.Popup></Popover.Positioner></Popover.Portal>
  </Popover.Root>;
}
