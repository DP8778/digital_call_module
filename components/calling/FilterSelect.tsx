"use client";

import { Children, isValidElement, type ReactNode, type ComponentProps } from "react";
import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";

type Props = {
  value: string;
  onChange: (event: { target: { value: string } }) => void;
  children: ReactNode;
  className?: string;
  "aria-label": string;
  "data-selected"?: boolean;
};

/** Base UI provides focus management, typeahead, keyboard selection and dismissal. */
export default function FilterSelect({ value, onChange, children, className = "", "aria-label": label, "data-selected": selected }: Props) {
  const options = Children.toArray(children).flatMap(child => {
    if (!isValidElement<ComponentProps<"option">>(child) || child.type !== "option") return [];
    return [{ value: String(child.props.value), label: child.props.children, disabled: child.props.disabled }];
  });
  return <Select.Root value={value} items={options} onValueChange={next => { if (next !== null) onChange({ target: { value: next } }); }}>
    <Select.Trigger className={`dc-select-trigger ${className}`} aria-label={label} data-selected={selected}>
      <Select.Value className="dc-select-value" />
      <Select.Icon className="dc-select-icon"><ChevronDown size={16} aria-hidden="true" /></Select.Icon>
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner className="dc-select-positioner" sideOffset={8} align="start" alignItemWithTrigger={false}>
        <Select.Popup className="dc-select-popup">
          <Select.List className="dc-select-list">
            {options.map(option => <Select.Item key={option.value} value={option.value} disabled={option.disabled} className="dc-select-option">
              <Select.ItemText>{option.label}</Select.ItemText>
              <Select.ItemIndicator className="dc-select-check"><Check size={15} strokeWidth={2.25} aria-hidden="true" /></Select.ItemIndicator>
            </Select.Item>)}
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>;
}
