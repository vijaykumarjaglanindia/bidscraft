import nodemailer from "nodemailer";

// Report delivery: after a role run, optionally email and/or Slack a summary.
// Everything is env-gated and best-effort — if nothing is configured, these are
// no-ops, and any delivery failure is logged but never breaks a run.

export interface ReportNotice {
  clientName: string;
  clientWebsite: string;
  role: string;
  reportId: number;
  actionsQueued: number;
  reportUrl?: string; // optional deep link (APP_URL based)
  excerpt?: string; // short text preview (e.g. the TL;DR)
  recipientEmail?: string; // the account owner's email, if known
}

function emailEnabled(): boolean {
  return Boolean(process.env.SMTP_URL || (process.env.SMTP_HOST && process.env.SMTP_PORT));
}

function slackEnabled(): boolean {
  return Boolean(process.env.SLACK_WEBHOOK_URL);
}

export function notificationsConfigured(): boolean {
  return emailEnabled() || slackEnabled();
}

let transporter: nodemailer.Transporter | null = null;
function mailer(): nodemailer.Transporter {
  if (!transporter) {
    transporter = process.env.SMTP_URL
      ? nodemailer.createTransport(process.env.SMTP_URL)
      : nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT ?? 587),
          secure: process.env.SMTP_SECURE === "true",
          auth:
            process.env.SMTP_USER && process.env.SMTP_PASS
              ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
              : undefined,
        });
  }
  return transporter;
}

async function sendEmail(n: ReportNotice): Promise<void> {
  const to = [n.recipientEmail, process.env.NOTIFY_EMAIL_TO].filter(Boolean).join(",");
  if (!to) return;
  const from = process.env.NOTIFY_EMAIL_FROM || process.env.SMTP_USER || "autopilot@localhost";
  const subject = `[${n.clientName}] ${n.role} report ready${n.actionsQueued ? ` — ${n.actionsQueued} action(s) to review` : ""}`;
  const link = n.reportUrl ? `\n\nOpen it: ${n.reportUrl}` : "";
  const body = `${n.role} finished for ${n.clientName} (${n.clientWebsite}).\n\n${n.excerpt ?? ""}\n\n${n.actionsQueued} action(s) queued for your approval.${link}`;
  await mailer().sendMail({ from, to, subject, text: body });
}

async function sendSlack(n: ReportNotice): Promise<void> {
  const url = process.env.SLACK_WEBHOOK_URL!;
  const text =
    `*${n.clientName}* — ${n.role} report ready` +
    (n.actionsQueued ? ` · *${n.actionsQueued}* action(s) to review` : "") +
    (n.reportUrl ? `\n<${n.reportUrl}|Open report>` : "") +
    (n.excerpt ? `\n>${n.excerpt.replace(/\n+/g, " ").slice(0, 300)}` : "");
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}

// Fire configured notifications. Never throws.
export async function notifyReport(n: ReportNotice): Promise<void> {
  const jobs: Promise<void>[] = [];
  if (emailEnabled()) jobs.push(sendEmail(n));
  if (slackEnabled()) jobs.push(sendSlack(n));
  if (!jobs.length) return;
  const results = await Promise.allSettled(jobs);
  for (const r of results) {
    if (r.status === "rejected") {
      console.error("[notify] delivery failed:", r.reason instanceof Error ? r.reason.message : r.reason);
    }
  }
}
