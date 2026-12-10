"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default function LogoutButton() {
  const router = useRouter();
  async function signOut() {
    const supabase = await createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }
  return <button onClick={signOut} style={{border:"1px solid #294257",borderRadius:9,padding:"9px 13px",background:"transparent",color:"#b8c8d7",cursor:"pointer"}}>Sign out</button>;
}
