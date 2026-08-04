"use client"

import { createClient } from "@/utils/supabase/client"
import { useRouter } from "next/navigation";

export default function SignOutButton() {
    const supabase = createClient();
    const router = useRouter()
    return (
        <button type="button" onClick={() => {supabase.auth.signOut();
            router.push("/");
        }
    }
    className="bg-blue-300 px-3 py-1 mx-auto block border-2 border-black rounded-xl">Sign Out here</button>
    )

}