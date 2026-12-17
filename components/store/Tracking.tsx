"use client";
/**
 * Meta Pixel + first-party event log.
 * - Loads the Facebook Pixel (ID from Admin > Settings).
 * - Remembers fbclid / utm_* so we know a visitor came from an ad.
 * - Every event is also sent to /api/events (stored for Admin > Ad Visitors, and forwarded to Meta Conversions API).
 */
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";

declare global {
  interface Window { fbq?: (...a: unknown[]) => void; _fbq?: unknown; __gwq?: unknown[][] }
}

const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export function getVisitorId() {
  if (typeof window === "undefined") return "";
  let v = localStorage.getItem("gw_vid");
  if (!v) { v = rid(); localStorage.setItem("gw_vid", v); }
  return v;
}

export function getSource(): Record<string, string | boolean> {
  try { return JSON.parse(localStorage.getItem("gw_src") || "{}"); } catch { return {}; }
}

export function newEventId() { return rid(); }

export function cookie(name: string) {
  return document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.split("=")[1];
}

/** Track an event in the browser pixel + server (CAPI + activity log). Returns the event id. */
export function track(name: string, data: Record<string, unknown> = {}, opts: { user?: Record<string, string>; eventId?: string } = {}) {
  if (typeof window === "undefined") return "";
  const eventId = opts.eventId || rid();
  const standard = ["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Purchase", "Search", "AddToWishlist", "Contact"];
  try {
    const args = [standard.includes(name) ? "track" : "trackCustom", name, data, { eventID: eventId }];
    // events fired on first render (ViewContent…) can come before the pixel script runs: queue them
    if (window.fbq) window.fbq(...args);
    else (window.__gwq ||= []).push(args);
  } catch {}
  const body = JSON.stringify({
    name, data, eventId, path: location.pathname + location.search, url: location.href,
    visitorId: getVisitorId(), source: getSource(), fbp: cookie("_fbp"), fbc: cookie("_fbc"), user: opts.user,
  });
  if (navigator.sendBeacon) navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
  else fetch("/api/events", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
  return eventId;
}

export default function Tracking({ pixelId }: { pixelId?: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const first = useRef(true);

  // capture ad source once
  useEffect(() => {
    const fbclid = params.get("fbclid");
    const utm: Record<string, string> = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach((k) => { const v = params.get(k); if (v) utm[k] = v; });
    if (fbclid || Object.keys(utm).length) {
      const fromAd = !!fbclid || /facebook|instagram|meta|fb|ig/i.test(utm.utm_source || "");
      localStorage.setItem("gw_src", JSON.stringify({ ...getSource(), ...utm, ...(fbclid ? { fbclid } : {}), fromAd }));
      if (fbclid && !cookie("_fbc")) document.cookie = `_fbc=fb.1.${Date.now()}.${fbclid}; path=/; max-age=${60 * 60 * 24 * 90}`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    const t = setTimeout(() => track("PageView"), first.current ? 600 : 50);
    first.current = false;
    return () => clearTimeout(t);
  }, [pathname, params]);

  if (!pixelId) return null;
  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId.replace(/[^0-9]/g, "")}');(window.__gwq||[]).forEach(function(a){fbq.apply(null,a)});window.__gwq=[];`}
    </Script>
  );
}
