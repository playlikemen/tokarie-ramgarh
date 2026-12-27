import "server-only";
import { Resend } from "resend";
import { env } from "@/env";
import { features } from "@/server/config";
import { log } from "@/server/log";

export interface EmailSendResult {
  status: "sent" | "skipped" | "failed";
  providerMessageId?: string;
  error?: string;
}

export interface EmailProvider {
  send(params: {
    to: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<EmailSendResult>;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderBrandedEmailHtml(params: {
  title: string;
  greeting?: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const safeTitle = escapeHtml(params.title);
  const safeGreeting = params.greeting ? escapeHtml(params.greeting) : null;
  const safeBody = escapeHtml(params.body).replaceAll("\n", "<br />");
  const safeFooter = escapeHtml(
    params.footerNote ??
      "Ramgarh की Tokrie · Ramgarh ka apna local bazaar · Ramgarh district, Jharkhand",
  );

  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<p style="margin:24px 0 0;"><a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#174C37;color:#FDFBF6;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;font-size:14px;">${escapeHtml(params.ctaLabel)}</a></p>`
      : "";

  return `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#FAF7EF;color:#252923;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FDFBF6;border:1px solid #E2D8C3;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background:#174C37;padding:20px 24px;color:#FDFBF6;">
        <p style="margin:0;font-size:20px;font-weight:700;letter-spacing:-0.01em;">Ramgarh की Tokrie</p>
        <p style="margin:4px 0 0;font-size:12px;color:#E3EEE7;">Ramgarh ka apna local bazaar</p>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <h1 style="margin:0 0 12px;font-size:20px;color:#252923;">${safeTitle}</h1>
        ${safeGreeting ? `<p style="margin:0 0 12px;font-size:14px;color:#464A42;">${safeGreeting}</p>` : ""}
        <p style="margin:0;font-size:14px;line-height:1.6;color:#464A42;">${safeBody}</p>
        ${ctaHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 24px;background:#EFE8D9;font-size:12px;color:#5C6057;">
        ${safeFooter}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export class ResendEmailProvider implements EmailProvider {
  async send(params: {
    to: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<EmailSendResult> {
    if (!features.email || !env.RESEND_API_KEY || !env.EMAIL_FROM) {
      return {
        status: "skipped",
        error: "Email provider not configured (RESEND_API_KEY / EMAIL_FROM missing).",
      };
    }

    try {
      const resend = new Resend(env.RESEND_API_KEY);
      const res = await resend.emails.send({
        from: env.EMAIL_FROM,
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text,
      });

      if (res.error) {
        log.error("email.resend_error", { error: res.error.message });
        return { status: "failed", error: res.error.message };
      }

      return { status: "sent", providerMessageId: res.data?.id };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log.error("email.resend_exception", { error: message });
      return { status: "failed", error: message };
    }
  }
}

export const defaultEmailProvider: EmailProvider = new ResendEmailProvider();
