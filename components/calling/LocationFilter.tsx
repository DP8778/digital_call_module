"use client";

import MultiSelectFilter from "./MultiSelectFilter";

type Props = { cities: string[]; selected: string[]; onSave: (cities: string[]) => void };

export default function LocationFilter({ cities, selected, onSave }: Props) {
  return <MultiSelectFilter
    options={cities.map(city => ({ value: city, label: city }))}
    selected={selected}
    onSave={onSave}
    label="Lokalita"
    title="Vybrat lokality"
    description="Vyberte jedno nebo více měst z nabídky kontaktů."
    allLabel="Všechny lokality"
    countLabel="Lokality"
    searchPlaceholder="Hledat město…"
    emptyMessage="Žádné město neodpovídá hledání."
  />;
}
