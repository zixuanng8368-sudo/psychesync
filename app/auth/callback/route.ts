import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // If next is in param, use it as the redirect URL (relative paths only)
  let next = searchParams.get("next") ?? "/";
  if (!next.startsWith("/") || next.startsWith("//")) {
    next = "/";
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("Auth code exchange error:", {
        name: error.name,
        message: error.message,
        status: error.status,
        code: error.code,
      });

      const errorUrl = new URL("/auth/auth-code-error", origin);
      errorUrl.searchParams.set("error", error.name || "auth_exchange_failed");
      errorUrl.searchParams.set("error_description", error.message);
      if (error.code) errorUrl.searchParams.set("error_code", error.code);

      return NextResponse.redirect(errorUrl);
    }

    const forwardedHost = request.headers.get("x-forwarded-host");
    const isLocalEnv = process.env.NODE_ENV === "development";

    if (isLocalEnv) {
      return NextResponse.redirect(`${origin}${next}`);
    } else if (forwardedHost) {
      return NextResponse.redirect(`https://${forwardedHost}${next}`);
    } else {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Pass existing error parameters from OAuth provider if present
  const errorParam = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");
  const errorCode = searchParams.get("error_code");

  const errorUrl = new URL("/auth/auth-code-error", origin);
  if (errorParam) errorUrl.searchParams.set("error", errorParam);
  if (errorDescription) errorUrl.searchParams.set("error_description", errorDescription);
  if (errorCode) errorUrl.searchParams.set("error_code", errorCode);

  return NextResponse.redirect(errorUrl);
}
