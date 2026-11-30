import type { RenderedEmail, TemplateContext } from "./render.ts";

import { renderEmailBody } from "./render.ts";

const MEETING_TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** "Tuesday 8 December 2026 at 14:00 (GMT+7)"; null when unset or unreadable. */
export function formatMeetingTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const part = Object.fromEntries(
    MEETING_TIME.formatToParts(date).map((p) => [p.type, p.value]),
  );
  return `${part.weekday} ${part.day} ${part.month} ${part.year} at ${part.hour}:${part.minute} (GMT+7)`;
}

export function renderKickoff(context: TemplateContext): RenderedEmail {
  const project = context.projectName ?? "your project";
  const when = formatMeetingTime(context.meetingAt);
  return renderEmailBody(context.subject, {
    intro:
      `Hi ${context.recipientName}, the kick-off for "${project}" (${context.semesterName}) is here.` +
      (when ? ` The first meeting is on ${when}.` : ""),
    action: "Open the project page to find your resources:",
    link: context.projectUrl ?? "",
    extra: context.meetingUrl
      ? {
          label: when
            ? `Join the kick-off meeting (${when}):`
            : "Join the kick-off meeting:",
          link: context.meetingUrl,
        }
      : undefined,
  });
}
