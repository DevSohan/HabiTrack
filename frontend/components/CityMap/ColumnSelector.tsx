"use client";

import { ColumnInfo } from "@/types";

export type DisplayMode = "label" | "color" | "both";

interface ColumnSelectorProps {
  columns: ColumnInfo[];
  selectedColumn: string | null;
  displayMode: DisplayMode;
  onChange: (payload: { column: string | null; mode: DisplayMode }) => void;
}

export default function ColumnSelector({
  columns,
  selectedColumn,
  displayMode,
  onChange,
}: ColumnSelectorProps) {
  return (
    <section>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Display</p>
      <div className="mt-3 space-y-4">
        <select
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400"
          value={selectedColumn ?? ""}
          onChange={(event) =>
            onChange({ column: event.target.value || null, mode: displayMode })
          }
        >
          <option value="">Select a data column</option>
          {columns.map((column) => (
            <option key={column.name} value={column.name}>
              {column.label}
            </option>
          ))}
        </select>

        <div className="space-y-2">
          {[
            { value: "label", label: "Label" },
            { value: "color", label: "Color scale" },
            { value: "both", label: "Both" },
          ].map((option) => (
            <label key={option.value} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="displayMode"
                value={option.value}
                checked={displayMode === option.value}
                onChange={() =>
                  onChange({ column: selectedColumn, mode: option.value as DisplayMode })
                }
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </div>
    </section>
  );
}
