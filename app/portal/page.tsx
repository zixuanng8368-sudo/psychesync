import { createClient } from "@/utils/supabase/server";

async function getSession() {
  const supabase = await createClient();
  const { data: session } = await supabase.auth.getSession();
  return session;
}

export default async function PortalPage() {
  const session = await getSession();
  return (
    <>
      <h1>Portal Page</h1>
      <h2>Session: </h2>
      <pre>{JSON.stringify(session, null, 2)}</pre>
    </>
  );
}
