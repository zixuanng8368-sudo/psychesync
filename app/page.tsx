import Link from "next/link";
import { Suspense } from "react";
import { requireRole, } from "@/lib/auth";

async function LoginStatus() {
  const {user} = await requireRole(["CLIENT","ADMIN", "PRACTITIONER"])


  return (
    <div className="border-2 border-black p-4 bg-muted rounded outline-none ring-1 mt-5 mx-auto max-w-dvw text-ellipsis">
      <h1>Login Status</h1>
      {user ? (
        <>
          <div>User Already Login</div>
          <pre>{JSON.stringify(user, null, 2)}</pre>
        </>
      ) : (
        <div>User not Login</div>
      )}
    </div>
  );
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
      </main>
    </div>
  );
}
