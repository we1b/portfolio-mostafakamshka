"use client";

import { FieldHelp, useAdminLang } from "./AdminLangContext";
import type { BilingualPair } from "@/types/cms";

interface BilingualFieldProps {
  label: string;
  labelAr?: string;
  helpEn?: string;
  helpAr?: string;
  value: BilingualPair;
  onChange: (next: BilingualPair) => void;
  multiline?: boolean;
  rows?: number;
}

export function BilingualField({
  label,
  labelAr,
  helpEn,
  helpAr,
  value,
  onChange,
  multiline = false,
  rows = 2,
}: BilingualFieldProps) {
  const { t } = useAdminLang();
  const displayLabel = labelAr ? t(label, labelAr) : label;
  const cls =
    "mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white focus:border-brand-electric focus:outline-none";

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-semibold text-brand-sky">
            {displayLabel} {t("(English)", "(إنجليزي)")}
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
            {displayLabel} {t("(Arabic — RTL)", "(عربي)")}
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
      {helpEn && helpAr && <FieldHelp en={helpEn} ar={helpAr} />}
    </div>
  );
}

export function TextInput({
  label,
  labelAr,
  helpEn,
  helpAr,
  value,
  onChange,
  placeholder,
  dir,
}: {
  label: string;
  labelAr?: string;
  helpEn?: string;
  helpAr?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  dir?: "rtl" | "ltr";
}) {
  const { t } = useAdminLang();
  const displayLabel = labelAr ? t(label, labelAr) : label;
  return (
    <div>
      <label className="block text-[11px] font-semibold text-brand-sky">
        {displayLabel}
      </label>
      <input
        type="text"
        dir={dir}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white focus:border-brand-electric focus:outline-none"
      />
      {helpEn && helpAr && <FieldHelp en={helpEn} ar={helpAr} />}
    </div>
  );
}
