"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/shared/components/Button";
import { Drawer } from "@/shared/components/Drawer";
import type { SemesterSummary } from "@/features/projects/models/project";

const GMT7_MS = 7 * 60 * 60 * 1000;

/** ISO timestamp -> ["yyyy-mm-dd", "hh:mm"] in GMT+7 (Asia/Ho_Chi_Minh has no DST). */
function splitGmt7(iso: string | null): [string, string] {
  if (!iso) return ["", "09:00"];
  const local = new Date(new Date(iso).getTime() + GMT7_MS).toISOString();
  return [local.slice(0, 10), local.slice(11, 16)];
}

/** The first (kick-start) meeting's date and time, entered in GMT+7. */
export function MeetingTimeDrawer({
  projectName,
  semester,
  current,
  note,
  busy,
  error,
  onClose,
  onSave,
  onClear,
}: {
  projectName: string;
  semester: SemesterSummary;
  current: string | null;
  note: string;
  busy: boolean;
  error?: string;
  onClose: () => void;
  /** Receives an ISO timestamp with the +07:00 offset. */
  onSave: (iso: string) => void;
  /** Shown only when there is a time to clear. */
  onClear?: () => void;
}) {
  const [initialDate, initialTime] = splitGmt7(current);
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState(initialTime);
  const [invalid, setInvalid] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!date || !time) return setInvalid("Choose a date and a time.");
    const iso = `${date}T${time}:00+07:00`;
    if (Date.parse(iso) <= Date.now()) return setInvalid("Choose a time in the future.");
    setInvalid(null);
    onSave(iso);
  }

  return (
    <Drawer title="First meeting time" subtitle={`${projectName}  ·  ${semester.label}`} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink">
            Date
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink">
            Time (GMT+7)
            <input
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink"
            />
          </label>
        </div>
        <p className="rounded-[10px] bg-accent-soft p-3 text-xs text-info-text">{note}</p>
        {(invalid ?? error) && (
          <p role="alert" className="text-xs font-medium text-danger">
            {invalid ?? error}
          </p>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          {current && onClear && (
            <Button variant="outline" onClick={onClear} disabled={busy}>
              Clear time
            </Button>
          )}
          <Button type="submit" disabled={busy}>
            Save
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
