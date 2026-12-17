import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { getSession } from "@/lib/auth";
import { mailProblem, sendMail } from "@/lib/mail";
import { testEmail } from "@/lib/emails";

/** Sends a test email to the admin who clicked the button. */
export const POST = adminRoute(async (req: NextRequest) => {
  const problem = mailProblem();
  if (problem) return NextResponse.json({ error: "Email isn't ready: " + problem }, { status: 400 });
  const s = await getSession();
  const to = String((await req.json().catch(() => ({}))).to || "").trim().slice(0, 120) || s!.email;
  const ok = await sendMail({ to, ...testEmail() });
  return ok ? NextResponse.json({ ok: true, to }) : NextResponse.json({ error: "Brevo refused the email. Check the API key and that MAIL_FROM_EMAIL is a verified sender in Brevo." }, { status: 502 });
});
