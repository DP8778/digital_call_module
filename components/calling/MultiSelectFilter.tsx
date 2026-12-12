"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { ChevronDown, Search, X } from "lucide-react";

type Option<Value extends string> = { value: Value; label: string };
type Props<Value extends string> = {
  options: Option<Value>[];
  selected: Value[];
  onSave: (values: Value[]) => void;
  label: string;
  title: string;
  description: string;
  allLabel: string;
  countLabel: string;
  searchPlaceholder: string;
  emptyMessage: string;
};

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("cs");

function FilterChoices<Value extends string>({ options, selected, onSave, label, title, description, searchPlaceholder, emptyMessage }: Props<Value>) {
  const [draft, setDraft] = useState(() => [...new Set(selected)]);
  const [query, setQuery] = useState("");
  const visible = options.filter(option => normalize(option.label).includes(normalize(query.trim())));

  return <>
    <header className="dc-location-header">
      <div className="flex items-center justify-between gap-3">
        <Popover.Title className="text-sm font-semibold">{title}</Popover.Title>
        <Popover.Close className="button-quiet size-9 px-0" aria-label="Zavřít bez uložení"><X size={16} aria-hidden="true" /></Popover.Close>
      </div>
      <Popover.Description className="dc-text-muted mb-3 text-xs">{description}</Popover.Description>
      <div className="relative">
        <Search size={16} aria-hidden="true" className="dc-text-faint pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
        <input type="search" className="field h-11 w-full pl-9 pr-3 text-sm" value={query} onChange={event => setQuery(event.target.value)} placeholder={searchPlaceholder} aria-label={`${label}: hledat v nabídce`} />
      </div>
    </header>
    <fieldset className="dc-location-list">
      <legend className="sr-only">{label}</legend>
      {visible.map(option => <label key={option.value} className="dc-location-option" data-checked={draft.includes(option.value)}>
        <span>{option.label}</span>
        <input type="checkbox" checked={draft.includes(option.value)} onChange={event => setDraft(current => event.target.checked ? [...current, option.value] : current.filter(value => value !== option.value))} className="dc-location-checkbox" />
      </label>)}
      {!visible.length && <p className="dc-text-muted p-4 text-sm" role="status">{emptyMessage}</p>}
    </fieldset>
    <footer className="dc-location-footer">
      <p className="dc-text-muted mb-3 text-xs" role="status">{draft.length ? `Vybráno: ${draft.length}` : "Bez omezení filtru"}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="button-secondary min-h-11" onClick={() => setDraft([])} disabled={!draft.length}>Vymazat</button>
        <button type="button" className="button-primary min-h-11" onClick={() => onSave(draft)}>Uložit{draft.length ? ` (${draft.length})` : ""}</button>
      </div>
    </footer>
  </>;
}

/** Draft choices belong to the open popup. Only Uložit applies them. */
export default function MultiSelectFilter<Value extends string>(props: Props<Value>) {
  const { options, selected, onSave, label, allLabel, countLabel } = props;
  const [open, setOpen] = useState(false);
  const selectedLabel = !selected.length ? allLabel
    : selected.length === 1 ? options.find(option => option.value === selected[0])?.label ?? selected[0]
    : `${countLabel} (${selected.length})`;

  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger className="field new-filter-field dc-select-trigger h-11 w-full px-3 text-sm" aria-label={`${label}: ${selectedLabel}`} data-selected={selected.length > 0}>
      <span className="dc-select-value">{selectedLabel}</span>
      <ChevronDown size={16} aria-hidden="true" className="dc-select-icon" />
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner sideOffset={8} align="start" className="dc-select-positioner">
        <Popover.Popup className="dc-location-popup">
          {open && <FilterChoices {...props} onSave={values => { onSave(values); setOpen(false); }} />}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>;
}
