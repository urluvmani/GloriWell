import crypto from "crypto";
import { getSettingsDoc } from "./settings";

const sha = (v?: string) => (v ? crypto.createHash("sha256").update(v.trim().toLowerCase()).digest("hex") : undefined);

/** Normalise a Pakistani phone to 92XXXXXXXXXX for Meta matching. */
function normPhone(p?: string) {
  if (!p) return undefined;
  let d = p.replace(/\D/g, "");
  if (d.startsWith("0")) d = "92" + d.slice(1);
  return d;
}

/**
 * Sends a server-side event to Meta Conversions API (only if Pixel ID + CAPI token are set in Admin > Settings).
 * eventId must match the browser pixel event id so Meta de-duplicates them.
 */
export async function sendCapiEvent(opts: {
  eventName: string;
  eventId: string;
  url?: string;
  ip?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
  user?: { email?: string; phone?: string; name?: string; city?: string };
  custom?: Record<string, unknown>;
}) {
  try {
    const s = await getSettingsDoc();
    if (!s.metaPixelId || !s.metaCapiToken) return;
    const [fn, ...ln] = (opts.user?.name || "").split(" ");
    const body: Record<string, unknown> = {
      data: [
        {
          event_name: opts.eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: opts.eventId,
          action_source: "website",
          event_source_url: opts.url,
          user_data: {
            client_ip_address: opts.ip,
            client_user_agent: opts.userAgent,
            fbp: opts.fbp,
            fbc: opts.fbc,
            em: opts.user?.email ? [sha(opts.user.email)] : undefined,
            ph: opts.user?.phone ? [sha(normPhone(opts.user.phone))] : undefined,
            fn: fn ? [sha(fn)] : undefined,
            ln: ln.length ? [sha(ln.join(" "))] : undefined,
            ct: opts.user?.city ? [sha(opts.user.city.replace(/\s/g, ""))] : undefined,
            country: [sha("pk")],
          },
          custom_data: opts.custom,
        },
      ],
    };
    if (s.metaTestEventCode) body.test_event_code = s.metaTestEventCode;
    await fetch(`https://graph.facebook.com/v21.0/${s.metaPixelId}/events?access_token=${encodeURIComponent(s.metaCapiToken)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (e) {
    console.error("CAPI error", e);
  }
}
