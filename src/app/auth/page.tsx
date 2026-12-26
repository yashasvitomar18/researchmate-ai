"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/nav";
import { isMock, signIn } from "@/lib/api";
import { Button } from "@/components/ui/button";
export default function Auth() {
  const [signup, setSignup] = useState(false), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const router = useRouter();
  return <main className="grid min-h-screen md:grid-cols-2">
    <div className="flex flex-col justify-between gap-10 bg-gradient-to-br from-mocha to-espresso p-8 md:p-14"><Logo /><p className="max-w-md font-serif text-3xl md:text-5xl">Read closely. Cite confidently.</p><p className="text-mist">{isMock ? "Demo sign-in: nothing you type is sent or stored." : "Your library is private to your account."}</p></div>
    <div className="grid place-items-center p-6"><form className="glass w-full max-w-sm space-y-4 rounded-xl p-7" onSubmit={async (e) => {
      e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setNote("");
      try { await signIn(String(f.get("email")), String(f.get("password")), signup); router.push("/dashboard"); }
      catch (err) { setNote((err as Error).message); setBusy(false); }
    }}>
      <h1 className="text-3xl">{signup ? "Create account" : "Sign in"}</h1>
      <label className="block text-sm">Email<input name="email" required type="email" autoComplete="email" className="field mt-1" /></label>
      <label className="block text-sm">Password<input name="password" required type="password" minLength={8} maxLength={72} autoComplete={signup ? "new-password" : "current-password"} className="field mt-1" /></label>
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</Button>
      <Button variant="ghost" className="w-full" onClick={() => setNote("Google sign-in is not connected in this demo.")}>Continue with Google</Button>
      <p role="status" className="text-sm text-silver">{note}</p>
      <button type="button" className="text-sm underline" onClick={() => setSignup(!signup)}>{signup ? "I already have an account" : "New here? Sign up"}</button>
    </form></div>
  </main>;
}
