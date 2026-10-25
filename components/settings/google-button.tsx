// components/manage-google-button.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { UserIdentity } from "@supabase/supabase-js";

interface Props {
  googleIdentity?: UserIdentity;
  canUnlink: boolean;
}

export function ManageGoogleButton({ googleIdentity, canUnlink }: Readonly<Props>) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const handleLink = async () => {
    setLoading(true);
    setErrorMsg(null);

    const redirectPath = encodeURIComponent(window.location.pathname);
    const { error } = await supabase.auth.linkIdentity({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${redirectPath}`,
      },
    });

    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
    }
  };

  const handleUnlink = async () => {
    if (!googleIdentity) return;
    setLoading(true);
    setErrorMsg(null);

    const { error } = await supabase.auth.unlinkIdentity(googleIdentity);

    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
      return;
    }

    router.refresh();
  };

  if (googleIdentity) {
    return (
      <div className="flex flex-col items-end gap-2">
        <button
          onClick={handleUnlink}
          disabled={loading || !canUnlink}
          title={!canUnlink ? "You must have another login method to unlink Google" : ""}
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Disconnecting..." : "Disconnect Google"}
        </button>
        {errorMsg && <p className="text-xs text-red-500">{errorMsg}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        onClick={handleLink}
        disabled={loading}
        className="flex items-center gap-2 rounded-lg border bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
      >
        <GoogleIcon className="h-4 w-4" />
        {loading ? "Connecting..." : "Connect Google"}
      </button>
      {errorMsg && <p className="text-xs text-red-500">{errorMsg}</p>}
    </div>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27a7.18 7.18 0 0 1 0-4.54V6.58H1.25a11.98 11.98 0 0 0 0 10.84l4.03-3.15Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"
      />
    </svg>
  );
}
