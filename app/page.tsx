import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import SignOutButton from "../components/signout-button";
import FeedbackForm from "@/components/feedback-form";
import { Suspense } from "react";

interface Feedback {
  id: string;
  title: string;
  description: string;
  createdAt: string;
}

async function LoginStatus() {
  const supabase = await createClient();
  const { data: {user} } = await supabase.auth.getUser();
  const { data: session } = await supabase.auth.getSession();
  const { data: claims } = await supabase.auth.getClaims();

  return (
    <div className="border-2 border-black p-4 bg-muted rounded outline-none ring-1 mt-5 mx-auto max-w-dvw text-ellipsis">
      <h1>Login Status</h1>
      {user ? (
        <>
          <div>User Already Login</div>
          <div>
            <h2>Return from supabase.auth.getUser()</h2>
            <pre>{JSON.stringify(user, null, 2)}</pre>
          </div>
          {/* <div>
            <h2>Return from supabase.auth.getSession()</h2>
            <pre>{JSON.stringify(session, null, 2)}</pre>
          </div>
          <div>
            <h2>Return from supabase.auth.getClaims()</h2>
            <pre>{JSON.stringify(claims, null, 2)}</pre>
          </div> */}
          <SignOutButton />
        </>
      ) : (
        <div>User not Login</div>
      )}
    </div>
  );
}

async function FeedbackPost() {
const supabase = await createClient();
  const { data: feedback } = await supabase.from("feedback").select("*");
  return (<div>
            <h1 className="mb-3">Feedback Post</h1>
            <div className="flex gap-3">
              {feedback?.map((item: Feedback) => (
                <div
                  key={item.id}
                  className="h-40 w-50 p-4 rounded-2xl shadow-xl overflow-hidden bg-amber-400 hover:bg-amber-300"
                >
                  <h2 className="text-2xl text-primary truncate">
                    {item.title}
                  </h2>
                  <div className="border-b border-black" />
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {item.description}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {item.createdAt}
                  </p>
                </div>
              ))}
            </div>
          </div>)
}

export default function Home() {
  const items = {
    navigationLinks: [
      {
        title: "Login",
        url: "/auth/login",
      },
      {
        title: "Sign Up",
        url: "/auth/sign-up",
      },
      {
        title: "Client Portal Page",
        url: "/portal",
      },
      {
        title: "Admin Dashboard Page",
        url: "/admin/dashboard",
      },
      {
        title: "Practitioner Dashboard Page",
        url: "/dashboard",
      },
    ],
  };

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        <ul>
          {items.navigationLinks.map((item) => (
            <li key={item.title}>
              <Link href={item.url}>{item.title}</Link>
            </li>
          ))}
        </ul>
        <Suspense fallback={<>Loading User Information</>}>
          <LoginStatus />
        </Suspense>
        {/* <Suspense fallback={<>Loading Feedback Form</>}>
          <FeedbackForm />
        </Suspense>
        <Suspense fallback={<>Loading Feedback Post</>}>
          <FeedbackPost/>
        </Suspense> */}
      </main>
    </div>
  );
}
