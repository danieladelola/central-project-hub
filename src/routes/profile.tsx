import { PagePlaceholder } from "@/components/PagePlaceholder";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AccountPage, Panel, Msg, errText } from "@/components/AccountPage";
import { changePassword, getProfile, updateProfile } from "@/lib/account.functions";
import { PasswordInput } from "@/components/PasswordInput";
import { AvatarUpload } from "@/components/AvatarUpload";

export const Route = createFileRoute("/profile")({
  ssr: false,
  head: () => ({ meta: [{ title: "Profile — Universal Crest" }, { name: "description", content: "Manage your Universal Crest personal details and account profile." }, { property: "og:title", content: "Profile — Universal Crest" }, { property: "og:description", content: "Manage your Universal Crest personal details and account profile." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: ProfilePage,
});

type Profile = Awaited<ReturnType<typeof getProfile>>;

export const kycLabel: Record<string, string> = { unverified: "Not verified", pending: "Under review", verified: "Verified", rejected: "Rejected" };

function ProfilePage() {
  const load = useServerFn(getProfile);
  const save = useServerFn(updateProfile);
  const [p, setP] = useState<Profile | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { load().then(setP).catch(() => {}); }, [load]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<"fullName" | "email" | "phone" | "country" | "state" | "address" | "dateOfBirth", string>;
    setBusy(true); setMsg(null);
    try {
      const r = await save({ data: { fullName: f.fullName, email: f.email, phone: f.phone, country: f.country, state: f.state, address: f.address, dateOfBirth: f.dateOfBirth } });
      setMsg({ ok: true, text: r.emailChanged ? "Profile saved. Use your new email the next time you sign in." : "Profile saved." });
      setP(await load());
    } catch (err) { setMsg({ ok: false, text: errText(err) }); }
    finally { setBusy(false); }
  }

  const changePw = useServerFn(changePassword);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  async function onPasswordSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<"current" | "next" | "confirm", string>;
    if (f.next !== f.confirm) return setPwMsg({ ok: false, text: "New passwords don't match." });
    setPwBusy(true); setPwMsg(null);
    try {
      const r = await changePw({ data: { current: f.current, next: f.next } });
      if (!r.ok) setPwMsg({ ok: false, text: r.error });
      else { setPwMsg({ ok: true, text: "Password changed." }); form.reset(); }
    } catch (err) { setPwMsg({ ok: false, text: errText(err) }); }
    finally { setPwBusy(false); }
  }

  const field = (name: keyof Profile, label: string, type = "text") => (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} defaultValue={String(p?.[name] ?? "")} className="h-11" />
    </div>
  );

  return (
    <AccountPage title="Profile" subtitle="Your personal details and account status.">
      {!p ? <PagePlaceholder /> : (
        <>
          <Panel title="Profile picture">
            <AvatarUpload name={p.fullName ?? ""} />
          </Panel>

          <Panel title="Account status">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Account</dt><dd className="mt-1"><Badge variant={p.status === "active" ? "default" : "destructive"}>{p.status === "active" ? "Active" : "Suspended"}</Badge></dd></div>
              <div><dt className="text-muted-foreground">Identity (KYC)</dt><dd className="mt-1 flex items-center gap-2"><Badge variant={p.kycStatus === "verified" ? "default" : "secondary"}>{kycLabel[p.kycStatus] ?? p.kycStatus}</Badge>{p.kycStatus !== "verified" && <Link to="/kyc" className="text-primary underline">Verify now</Link>}</dd></div>
              <div><dt className="text-muted-foreground">Email</dt><dd className="mt-1">{p.email} {p.emailVerified ? "(confirmed)" : "(not confirmed)"}</dd></div>
              <div><dt className="text-muted-foreground">Account type</dt><dd className="mt-1 capitalize">{p.accountType || "—"}</dd></div>
              <div><dt className="text-muted-foreground">2-step sign-in</dt><dd className="mt-1">{p.twoFactor ? "On" : "Off"} · <Link to="/settings" className="text-primary underline">Manage</Link></dd></div>
              <div><dt className="text-muted-foreground">Member since</dt><dd className="mt-1">{new Date(p.createdAt).toLocaleDateString()}</dd></div>
            </dl>
          </Panel>
          <Panel title="Personal details">
            <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
              {field("fullName", "Full name")}
              {field("email", "Email address", "email")}
              {field("phone", "Phone number", "tel")}
              {field("dateOfBirth", "Date of birth", "date")}
              {field("country", "Country")}
              {field("state", "State / region")}
              {field("address", "Home address")}
              <div className="space-y-3 sm:col-span-2">
                <Msg msg={msg} />
                <Button type="submit" className="h-11" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
              </div>
            </form>
          </Panel>

          <Panel title="Password">
            <form onSubmit={onPasswordSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="current">Current password</Label>
                <PasswordInput id="current" name="current" autoComplete="current-password" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="next">New password</Label>
                <PasswordInput id="next" name="next" autoComplete="new-password" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirm new password</Label>
                <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required />
              </div>
              <div className="space-y-3 sm:col-span-2">
                <p className="text-xs text-muted-foreground">At least 8 characters with an uppercase letter, a number and a special character.</p>
                <Msg msg={pwMsg} />
                <Button type="submit" className="h-11" disabled={pwBusy}>{pwBusy ? "Saving…" : "Change password"}</Button>
              </div>
            </form>
          </Panel>
        </>
      )}
    </AccountPage>
  );
}
