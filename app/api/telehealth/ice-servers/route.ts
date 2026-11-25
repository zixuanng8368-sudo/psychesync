import { NextResponse } from "next/server";
import { getOptionalUser } from "@/lib/auth";

const DEFAULT_STUN_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
];

/**
 * Returns ICE (STUN/TURN) server configuration for WebRTC peer connections.
 * Supports:
 * 1. Explicit TURN_URLS + TURN_USERNAME + TURN_CREDENTIAL env vars
 * 2. Metered.ca API (METERED_APP_NAME + METERED_API_KEY)
 * 3. Cloudflare Calls TURN (CLOUDFLARE_TURN_TOKEN_ID + CLOUDFLARE_TURN_API_TOKEN)
 * Falls back to reliable public STUN servers when no TURN provider is configured.
 */
export async function GET() {
  try {
    const authUser = await getOptionalUser();
    if (!authUser?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const iceServers: RTCIceServer[] = [...DEFAULT_STUN_SERVERS];

    // 1. Static / self-hosted TURN (e.g. coturn, Twilio, Xirsys, Metered static)
    const turnUrls = process.env.TURN_URLS || process.env.NEXT_PUBLIC_TURN_URLS;
    const turnUsername = process.env.TURN_USERNAME || process.env.NEXT_PUBLIC_TURN_USERNAME;
    const turnCredential = process.env.TURN_CREDENTIAL || process.env.NEXT_PUBLIC_TURN_CREDENTIAL;

    if (turnUrls) {
      const urls = turnUrls
        .split(",")
        .map((u) => u.trim())
        .filter(Boolean);
      if (urls.length > 0) {
        iceServers.push({
          urls,
          ...(turnUsername ? { username: turnUsername } : {}),
          ...(turnCredential ? { credential: turnCredential } : {}),
        });
      }
    }

    // 2. Metered.ca dynamic TURN credentials
    const meteredApp = process.env.METERED_APP_NAME;
    const meteredKey = process.env.METERED_API_KEY;
    if (meteredApp && meteredKey) {
      try {
        const res = await fetch(
          `https://${meteredApp}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(meteredKey)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const meteredServers = (await res.json()) as RTCIceServer[];
          if (Array.isArray(meteredServers)) {
            iceServers.push(...meteredServers);
          }
        }
      } catch (err) {
        console.warn("Failed to fetch Metered TURN credentials:", err);
      }
    }

    // 3. Cloudflare Calls TURN ephemeral credentials
    const cfTokenId = process.env.CLOUDFLARE_TURN_TOKEN_ID;
    const cfApiToken = process.env.CLOUDFLARE_TURN_API_TOKEN;
    if (cfTokenId && cfApiToken) {
      try {
        const res = await fetch(
          `https://rtc.live.cloudflare.com/v1/turn/keys/${cfTokenId}/credentials/generate-ice-servers`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${cfApiToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ ttl: 86400 }),
            cache: "no-store",
          },
        );
        if (res.ok) {
          const data = (await res.json()) as { iceServers?: RTCIceServer | RTCIceServer[] };
          if (Array.isArray(data.iceServers)) {
            iceServers.push(...data.iceServers);
          } else if (data.iceServers) {
            iceServers.push(data.iceServers);
          }
        }
      } catch (err) {
        console.warn("Failed to fetch Cloudflare TURN credentials:", err);
      }
    }

    return NextResponse.json({
      iceServers,
      hasTurn: iceServers.length > DEFAULT_STUN_SERVERS.length,
    });
  } catch (err) {
    console.error("Error resolving ICE servers:", err);
    return NextResponse.json({
      iceServers: DEFAULT_STUN_SERVERS,
      hasTurn: false,
    });
  }
}
