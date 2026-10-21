import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SupabaseClient } from "@supabase/supabase-js";

async function getAuthData() {
  await requireRole(['PRACTITIONER'])
  const supabase = await createClient();

  // ----------------------------------------
  // User
  // ----------------------------------------
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  // ----------------------------------------
  // MFA / AAL
  // ----------------------------------------
  const {
    data: aal,
    error: aalError,
  } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  // ----------------------------------------
  // MFA factors
  // ----------------------------------------
  const {
    data: factors,
    error: factorError,
  } = await supabase.auth.mfa.listFactors();

  return {
    user,
    userError,

    aal,
    aalError,

    factors,
    factorError,
  };
}

export default async function PortalPage() {
const supabase = await createClient()
  const user = await supabase.auth.getUser()

  return (
    <main className="p-8">
      <h1 className="mb-6 text-2xl font-bold">
        Dashboard Page
      </h1>

      <pre className="overflow-auto rounded-lg border bg-muted p-4 text-sm">
        {/* {JSON.stringify(authInfo, null, 2)} */}
        {JSON.stringify(user, null, 2)}
      </pre>    
    </main>
  );
}