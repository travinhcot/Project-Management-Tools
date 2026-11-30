import assert from "node:assert/strict";
import { test } from "node:test";

import { renderKickoff } from "../src/modules/emails/template/kickoff.template.ts";

const base = {
  subject: "Project kick-off: Neo",
  recipientName: "An",
  projectName: "Neo",
  projectUrl: "https://app.example/projects",
  semesterName: "Sem C 2026",
  demoUrl: null,
  meetingUrl: "https://meet.example/neo",
};

test("kick-off email states the first meeting time in GMT+7", () => {
  const email = renderKickoff({ ...base, meetingAt: "2026-12-08T07:00:00Z" });
  assert.match(email.text, /first meeting is on Tuesday 8 December 2026 at 14:00 \(GMT\+7\)/);
  assert.match(email.html, /Join the kick-off meeting \(Tuesday 8 December 2026 at 14:00 \(GMT\+7\)\)/);
});

test("kick-off email without a meeting time keeps the old wording", () => {
  const email = renderKickoff({ ...base, meetingAt: null });
  assert.doesNotMatch(email.text, /first meeting is on/);
  assert.match(email.text, /Join the kick-off meeting: https/);
});
