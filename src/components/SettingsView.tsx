"use client";
import { useEffect, useState } from "react";
import { CircleCheck, CircleDashed, Download, LogOut, Trash2 } from "lucide-react";
import { Segmented, Slider, Switch } from "@/components/ui";
import { supabase } from "@/lib/supabase/client";
import { useUser } from "@/lib/supabase/sync";
import { useStore } from "@/lib/store";

const S = ({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) => <section id={id} className="grid scroll-mt-20 gap-x-10 gap-y-4 border-t border-line py-8 md:grid-cols-[13rem_1fr]"><h2 className="text-xl">{title}</h2><div className="max-w-xl space-y-5">{children}</div></section>;
function Account() {
  const user = useUser(), name = useStore((s) => s.settings.name), toast = useStore((s) => s.toast);
  const [mode, setMode] = useState<"in" | "up">("in"), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ bad: boolean; t: string } | null>(null);
  if (!supabase) return <p className="text-muted">Accounts are off because Supabase isn&apos;t configured. Everything works without one: your progress is kept in this browser. To turn on sign-in and sync, follow the Supabase steps in the README.</p>;
  if (user) return <div className="flex flex-wrap items-center justify-between gap-3"><p>Signed in as <strong>{user.email}</strong>. Progress syncs automatically.</p><button className="btn btn-ghost" onClick={() => void supabase!.auth.signOut().then(({ error }) => toast(error ? "Couldn't sign out" : "Signed out", error ? error.message : "Your progress stays in this browser."))}><LogOut className="size-4.5" />Sign out</button></div>;
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = mode === "in" ? await supabase!.auth.signInWithPassword({ email, password: pw }) : await supabase!.auth.signUp({ email, password: pw, options: { data: { name } } });
    setBusy(false); setPw("");
    if (r.error) setMsg({ bad: true, t: r.error.message }); else if (mode === "up" && !r.data.session) setMsg({ bad: false, t: "Check your email to confirm the account, then sign in." });
  };
  return (
    <form onSubmit={go} className="space-y-4"><p className="text-muted">Sign in to keep your progress on every device. Conversations with Medi AI are never uploaded.</p>
      <div><label className="mb-1 block font-medium" htmlFor="em">Email</label><input id="em" className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div><label className="mb-1 block font-medium" htmlFor="pw">Password</label><input id="pw" className="field" type="password" minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
      {msg && <p role="alert" className={msg.bad ? "text-bad" : "text-good"}>{msg.t}</p>}
      <div className="flex flex-wrap items-center gap-4"><button className="btn btn-primary" disabled={busy}>{mode === "in" ? "Sign in" : "Create account"}</button><button type="button" className="link" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>{mode === "in" ? "Create an account" : "I already have an account"}</button></div></form>
  );
}
export function SettingsView() {
  const { settings: s, setSettings, hydrated, reset, toast } = useStore(), [st, setSt] = useState<{ ai: boolean; supabase: boolean } | null>(null), [sure, setSure] = useState(false), user = useUser();
  useEffect(() => { fetch("/api/status").then((r) => r.json()).then(setSt).catch(() => setSt({ ai: false, supabase: false })); }, []);
  if (!hydrated) return <div className="skeleton h-96" />;
  const save = () => { const { organs, lessons, quizzes, simulations, favouriteOrgans, favouriteLessons, days, activity, challengeBest, dailyDone, path, conversations, settings } = useStore.getState(); const a = document.createElement("a"), u = URL.createObjectURL(new Blob([JSON.stringify({ organs, lessons, quizzes, simulations, favouriteOrgans, favouriteLessons, days, activity, challengeBest, dailyDone, path, conversations, settings }, null, 2)], { type: "application/json" })); a.href = u; a.download = "meditwin-data.json"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  return (
    <div>
      <S title="Profile"><div><label htmlFor="nm" className="mb-1 block font-medium">What should we call you?</label><input id="nm" className="field" maxLength={60} value={s.name} onChange={(e) => setSettings({ name: e.target.value })} placeholder="First name" /></div></S>
      <S title="Account and sync"><Account /></S>
      <S title="Display"><Segmented label="3D quality" value={s.quality} options={[{ value: "auto", label: "Automatic" }, { value: "high", label: "High" }, { value: "low", label: "Battery saver" }]} onChange={(quality) => setSettings({ quality })} /><Switch label="Reduce motion" hint="Stops automatic rotation, scans and page effects." checked={s.reduceMotion} onChange={(reduceMotion) => setSettings({ reduceMotion })} /><Switch label="Organ labels" hint="Show names beside organs on the 3D body." checked={s.labels} onChange={(labels) => setSettings({ labels })} /></S>
      <S title="Voice"><Slider label="Reading speed" min={0.6} max={1.6} step={0.1} value={s.voiceRate} format={(n) => `${n.toFixed(1)}×`} onChange={(voiceRate) => setSettings({ voiceRate })} hint="Uses the voices built into your browser." /></S>
      <S title="Services"><ul className="space-y-4">{([["Medi AI", st?.ai, "Connected. Questions are answered by Claude and grounded in the MediTwin library.", "Not configured. Medi AI answers from its curated library. Add ANTHROPIC_API_KEY on the server to connect Claude."], ["Supabase", st?.supabase, "Connected. Sign in above to sync.", "Not configured. Progress is stored in this browser."]] as const).map(([n, on, y, no]) => <li key={n} className="flex gap-3">{on ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-good" aria-hidden /> : <CircleDashed className="mt-0.5 size-5 shrink-0 text-warn" aria-hidden />}<div><p className="font-medium">{n}</p><p className="text-[15px] text-muted">{st ? (on ? y : no) : "Checking"}</p></div></li>)}</ul></S>
      <S title="Your data"><p className="text-muted">MediTwin stores learning activity and the lifestyle settings you try in the simulator. It never asks for medical records.</p><div className="flex flex-wrap gap-3"><button className="btn btn-ghost" onClick={save}><Download className="size-4.5" />Download my data</button>
        {sure ? <><button className="btn border border-bad bg-bad/15 text-bad" onClick={() => { reset(); setSure(false); toast("Progress erased"); }}>Yes, erase everything</button><button className="btn btn-ghost" onClick={() => setSure(false)}>Keep it</button></> : <button className="btn btn-ghost hover:border-bad! hover:text-bad!" onClick={() => setSure(true)}><Trash2 className="size-4.5" />Erase progress</button>}</div>{sure && <p role="alert" className="text-warn">This removes lessons, quizzes, simulations and conversations from this browser{user ? " and clears favourites and completed lessons in your account. Other synced history will return at your next sign-in" : ""}. It can&apos;t be undone.</p>}</S>
      <S id="credits" title="Credits and model limits"><div className="space-y-3 text-[15px]"><p>Anatomy models are adapted from <a className="link" href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noreferrer">BodyParts3D</a>, © The Database Center for Life Science, licensed under <a className="link" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. We simplified, recoloured and regrouped them for the web.</p><p>The figure represents one adult male body. Real anatomy varies between people. The liver, the lungs and three pairs of muscles come from an earlier release of the dataset and were aligned to the rest by us. A few muscles, including rectus abdominis and most of the face, aren&apos;t in the source.</p><p>The spinal cord, body nerves and flow arrows are schematic. They were drawn by us along real bones and vessels to show the general route and aren&apos;t from a scan. Capillaries and other microscopic parts aren&apos;t modelled.</p><p>Models are for learning. Don&apos;t use them for clinical, surgical or diagnostic decisions. <a className="link" href="/models/ATTRIBUTION.md">Full attribution</a></p></div></S>
    </div>
  );
}
