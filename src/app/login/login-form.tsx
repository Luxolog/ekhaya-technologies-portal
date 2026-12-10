"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const supabase = await createClient();
      const result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error) {
        setError("Sign-in failed. Check your credentials or contact the portal owner.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Sign-in is not configured yet. Please try again after portal setup is complete.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{display:"grid",gap:14,marginTop:24}}>
      <label style={{display:"grid",gap:7,fontSize:13,color:"#a8bacb"}}>
        Email address
        <input autoComplete="username" type="email" required value={email} onChange={e=>setEmail(e.target.value)} style={fieldStyle}/>
      </label>
      <label style={{display:"grid",gap:7,fontSize:13,color:"#a8bacb"}}>
        Password
        <input autoComplete="current-password" type="password" required value={password} onChange={e=>setPassword(e.target.value)} style={fieldStyle}/>
      </label>
      {error ? <p role="alert" style={{color:"#ff9d9d",fontSize:13}}>{error}</p> : null}
      <button disabled={busy} type="submit" style={{border:0,borderRadius:10,padding:"13px 16px",background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer",opacity:busy?.65:1}}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <p style={{color:"#71879b",fontSize:12,lineHeight:1.5}}>Access is limited to owner accounts provisioned by Ekhaya Technologies. There is no public registration.</p>
    </form>
  );
}

const fieldStyle = {
  width:"100%",
  boxSizing:"border-box" as const,
  border:"1px solid #294257",
  borderRadius:9,
  padding:"12px 13px",
  background:"#0b1b2a",
  color:"#f5f8fb",
  outline:"none",
};
