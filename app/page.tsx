import Link from "next/link";


export default function Home() {
  const items = {
    navigationLinks: [
      { 
        title: "Login", 
        url: "/auth/login" },
      {
        title: "Sign Up",
        url: "/auth/sign-up",
      },
      {
        title: "Portal Page",
        url: "/portal",
      },
      {
        title: "Admin Page",
        url: "/admin",
      },
      {
        title: "Dashboard Page",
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
              <Link href={item.url}>
              {item.title}</Link>
            </li>
            
          ))

          }
        </ul>
      </main>
    </div>
  );
}
