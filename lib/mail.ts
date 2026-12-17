/**
 * Transactional email through Brevo (https://www.brevo.com). Configure in .env:
 *   BREVO_API_KEY, MAIL_FROM_EMAIL (a sender verified in Brevo), MAIL_FROM_NAME, ADMIN_NOTIFY_EMAIL
 * Without BREVO_API_KEY nothing is sent (the store keeps working).
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** What is missing in .env for email, or "" when ready. */
export function mailProblem() {
  if (!process.env.BREVO_API_KEY) return "BREVO_API_KEY is empty.";
  if (!process.env.MAIL_FROM_EMAIL) return "MAIL_FROM_EMAIL is empty.";
  if (!EMAIL_RE.test(process.env.MAIL_FROM_EMAIL)) return `MAIL_FROM_EMAIL must be a full email address (like name@gmail.com) that is verified as a sender in Brevo.`;
  return "";
}
export function mailConfigured() {
  return !mailProblem();
}

export async function sendMail(m: { to: string; toName?: string; subject: string; html: string; replyTo?: string }) {
  if (!mailConfigured()) { console.info(`[mail] not configured, skipped: "${m.subject}" → ${m.to}`); return false; }
  if (!m.to || !EMAIL_RE.test(m.to)) return false;
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY!, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: process.env.MAIL_FROM_EMAIL, name: process.env.MAIL_FROM_NAME || "GloriWell" },
        to: [{ email: m.to, ...(m.toName ? { name: m.toName } : {}) }],
        subject: m.subject,
        htmlContent: m.html,
        ...(m.replyTo ? { replyTo: { email: m.replyTo } } : {}),
      }),
    });
    if (!r.ok) { console.error("[mail] Brevo error", r.status, await r.text().catch(() => "")); return false; }
    return true;
  } catch (e) {
    console.error("[mail] send failed", e);
    return false;
  }
}

/** Where "new order" alerts go: ADMIN_NOTIFY_EMAIL (comma separated) or, if empty, every admin account. */
export async function adminRecipients(): Promise<string[]> {
  const env = (process.env.ADMIN_NOTIFY_EMAIL || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (env.length) return env;
  const { User } = await import("./models");
  const admins = await User.find({ role: "admin", blocked: false }).select("email").lean<{ email: string }[]>();
  return admins.map((a) => a.email);
}
