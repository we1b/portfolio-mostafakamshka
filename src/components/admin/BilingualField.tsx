"use client";

import type { BilingualPair } from "@/types/cms";

interface BilingualFieldProps {
  label: string;
  value: BilingualPair;
  onChange: (next: BilingualPair) => void;
  multiline?: boolean;
  rows?: number;
}

export function BilingualField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 2,
}: BilingualFieldProps) {
  const cls =
    "mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white focus:border-brand-electric focus:outline-none";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="block text-[11px] font-semibold text-brand-sky">
          {label} (EN)
        </label>
        {multiline ? (
          <textarea
            rows={rows}
            value={value?.en ?? ""}
            onChange={(e) => onChange({ ...value, en: e.target.value })}
            className={cls}
          />
        ) : (
          <input
            type="text"
            value={value?.en ?? ""}
            onChange={(e) => onChange({ ...value, en: e.target.value })}
            className={cls}
          />
        )}
      </div>
      <div>
        <label className="block text-[11px] font-semibold text-brand-sky">
          {label} (AR — RTL)
        </label>
        {multiline ? (
          <textarea
            rows={rows}
            dir="rtl"
            value={value?.ar ?? ""}
            onChange={(e) => onChange({ ...value, ar: e.target.value })}
            className={cls}
          />
        ) : (
          <input
            type="text"
            dir="rtl"
            value={value?.ar ?? ""}
            onChange={(e) => onChange({ ...value, ar: e.target.value })}
            className={cls}
          />
        )}
      </div>
    </div>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  dir,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  dir?: "rtl" | "ltr";
}) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-brand-sky">
        {label}
      </label>
      <input
        type="text"
        dir={dir}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white focus:border-brand-electric focus:outline-none"
      />
    </div>
  );
}
