"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ACTION_COLORS: Record<string, string> = {
  Pending: "text-amber-700 dark:text-amber-400",
  Nego: "text-blue-700 dark:text-blue-400",
  Deal: "text-emerald-700 dark:text-emerald-400",
  Reject: "text-red-700 dark:text-red-400",
  Selesai: "text-violet-700 dark:text-violet-400",
};

interface SelectActionProps {
  value: string;
  label?: string;
  options: readonly string[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

/** Generic status/action dropdown used for the KOL "Action" column and its filter bar. */
export function SelectAction({
  value,
  label = "Status kolaborasi",
  options,
  onChange,
  disabled,
  placeholder = "Pilih...",
}: SelectActionProps) {
  return (
    <Select
      value={value || undefined}
      onValueChange={(next) => onChange(next ?? "")}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label={label}
        size="sm"
        className={cn("w-36 min-h-11 lg:min-h-7 font-medium", ACTION_COLORS[value])}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option} className={ACTION_COLORS[option]}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
