import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import ProfileLayout from "./ProfileLayout";
import Loading from "../Loading";
import { useUser } from "../../hooks/useUser";
import { updatePassword, updateProfile, uploadAvatar } from "../../services/userApi";
import { showToast } from "../../utils/toast";

/* My personal information: real details saved to the account, the profile
   photo, the identity status and the password. */

const TITLES = ["Mr", "Mrs", "Ms", "Dr"];
const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "ar", label: "العربية" },
  { value: "es", label: "Español" },
];

// Every country name, from the browser's own list
function useCountries() {
  return useMemo(() => {
    try {
      const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
      const skip = new Set(["EU", "EZ", "UN", "QO", "XA", "XB", "ZZ", "AQ"]);
      const list = [];
      for (let a = 65; a <= 90; a++) {
        for (let b = 65; b <= 90; b++) {
          const code = String.fromCharCode(a, b);
          const name = !skip.has(code) && names.of(code);
          if (name && !/region|outlying|pseudo/i.test(name)) list.push(name);
        }
      }
      return [...new Set(list)].sort((x, y) => x.localeCompare(y));
    } catch {
      return [];
    }
  }, []);
}

const inputClass =
  "w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 disabled:bg-neutral-50 disabled:text-neutral-400";

const fadeUp = (i = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] },
});

function Field({ label, hint, error, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs text-[#C40D2E]">{error}</span>
      ) : (
        hint && <span className="mt-1.5 block text-xs text-neutral-400">{hint}</span>
      )}
    </label>
  );
}

function Card({ eyebrow, title, children, i }) {
  return (
    <motion.section {...fadeUp(i)} className="rounded-3xl bg-white p-6 ring-1 ring-black/5 md:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C40D2E]">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-light tracking-tight text-neutral-900">{title}</h2>
      <div className="mt-6">{children}</div>
    </motion.section>
  );
}

function Badge({ tone = "neutral", children }) {
  const tones = {
    neutral: "bg-neutral-100 text-neutral-600",
    green: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    red: "bg-[#C40D2E]/5 text-[#C40D2E] ring-1 ring-[#C40D2E]/20",
    dark: "bg-neutral-900 text-white",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] ${tones[tone]}`}>
      {children}
    </span>
  );
}

const IDENTITY = {
  approved: { tone: "green", label: "Identity verified" },
  pending: { tone: "amber", label: "Identity check pending" },
  rejected: { tone: "red", label: "Identity check rejected" },
  none: { tone: "neutral", label: "Identity not verified" },
};

const formFrom = (user) => ({
  title: user?.title || "",
  first_name: user?.first_name || "",
  last_name: user?.last_name || "",
  birth_date: user?.birth_date || "",
  phone: user?.phone || "",
  country_region: user?.country_region || "",
  language: user?.language || "en",
});

const firstErrors = (error) =>
  Object.fromEntries(Object.entries(error?.response?.data?.errors || {}).map(([k, v]) => [k, v?.[0]]));

/* ---------------- Header: photo, name and status ---------------- */

function ProfileHeader({ user, onUserChange }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const identity = IDENTITY[user?.identity_status] || IDENTITY.none;
  const name = user?.full_name || [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Member";
  const since = user?.member_since
    ? new Date(user.member_since).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : null;

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast({ icon: "⚠️", title: "Photo too large", message: "Choose a photo under 5 MB." });
      return;
    }
    setUploading(true);
    try {
      const res = await uploadAvatar(file);
      onUserChange(res.data);
      showToast({ icon: "📷", title: "Photo updated" });
    } catch (error) {
      showToast({ icon: "⚠️", title: "Could not upload the photo", message: error.response?.data?.message || "Please try another image." });
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.section {...fadeUp(0)} className="relative overflow-hidden rounded-3xl bg-neutral-950 p-6 text-white md:p-10">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#C40D2E]/20 blur-[90px]" />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="group relative h-24 w-24 shrink-0 cursor-pointer overflow-hidden rounded-full bg-white/10 ring-2 ring-white/15 md:h-28 md:w-28"
          aria-label="Change profile photo"
        >
          {user?.avatar ? (
            <img src={user.avatar} alt={name} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-3xl font-light">{name.charAt(0)}</span>
          )}
          <span className={`absolute inset-0 flex items-center justify-center bg-black/55 text-[10px] font-semibold uppercase tracking-[0.2em] transition-opacity ${uploading ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
            {uploading ? "Uploading…" : "Change"}
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} />

        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">My account</p>
          <h1 className="mt-2 truncate text-3xl font-light tracking-tight md:text-4xl">{name}</h1>
          <p className="mt-1 truncate text-sm text-white/60">{user?.email}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone={identity.tone}>{identity.label}</Badge>
            {user?.is_pro && <Badge tone="dark">PRO member</Badge>}
            {user?.email_verified && <Badge>Email confirmed</Badge>}
            {user?.signed_in_with === "google" && <Badge>Google sign-in</Badge>}
            {since && <Badge>Member since {since}</Badge>}
          </div>
        </div>
      </div>

      {user?.identity_status !== "approved" && (
        <div className="relative mt-6 flex flex-col gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-white/70">
            {user?.identity_status === "pending"
              ? "We are reviewing your identity documents. You will get a notification when it is done."
              : "Verify your identity to bid in live auctions and to sell your own watches on SEGMA."}
          </p>
          {user?.identity_status !== "pending" && (
            <Link
              to="/verification"
              className="shrink-0 rounded-full bg-white px-5 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-900 transition hover:bg-neutral-200"
            >
              Verify my identity
            </Link>
          )}
        </div>
      )}
    </motion.section>
  );
}

/* ---------------- Personal details ---------------- */

function DetailsForm({ user, onUserChange }) {
  const countries = useCountries();
  const [form, setForm] = useState(() => formFrom(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Refresh the form when the account loads or changes elsewhere
  useEffect(() => setForm(formFrom(user)), [user]);

  const initial = formFrom(user);
  const dirty = Object.keys(form).some((k) => form[k] !== initial[k]);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target?.value ?? e }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === "" ? null : v]));
      const res = await updateProfile(payload);
      onUserChange(res.data);
      showToast({ icon: "✓", title: "Your details are saved" });
    } catch (error) {
      setErrors(firstErrors(error));
      showToast({ icon: "⚠️", title: "Could not save your details", message: error.response?.data?.message || "Please check the form." });
    } finally {
      setSaving(false);
    }
  };

  const maxBirth = new Date(new Date().setFullYear(new Date().getFullYear() - 13)).toISOString().slice(0, 10);

  return (
    <Card eyebrow="About you" title="Personal details" i={1}>
      <form onSubmit={save} className="grid gap-5 md:grid-cols-2">
        <Field label="Title" error={errors.title} className="md:col-span-2">
          <div className="flex flex-wrap gap-2">
            {TITLES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((f) => ({ ...f, title: f.title === t ? "" : t }))}
                className={`cursor-pointer rounded-full px-5 py-2 text-sm transition ${
                  form.title === t ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </Field>

        <Field label="First name" error={errors.first_name}>
          <input className={inputClass} value={form.first_name} onChange={set("first_name")} required maxLength={60} autoComplete="given-name" />
        </Field>
        <Field label="Last name" error={errors.last_name}>
          <input className={inputClass} value={form.last_name} onChange={set("last_name")} maxLength={60} autoComplete="family-name" />
        </Field>

        <Field label="Date of birth" error={errors.birth_date}>
          <input type="date" className={inputClass} value={form.birth_date} onChange={set("birth_date")} max={maxBirth} min="1900-01-01" autoComplete="bday" />
        </Field>
        <Field label="Phone number" error={errors.phone} hint="With your country code, e.g. +212 6 00 00 00 00">
          <input type="tel" className={inputClass} value={form.phone} onChange={set("phone")} placeholder="+212 6 00 00 00 00" maxLength={30} autoComplete="tel" />
        </Field>

        <Field label="Country / region" error={errors.country_region}>
          <select className={`${inputClass} cursor-pointer`} value={form.country_region} onChange={set("country_region")} autoComplete="country-name">
            <option value="">Choose your country</option>
            {form.country_region && !countries.includes(form.country_region) && <option value={form.country_region}>{form.country_region}</option>}
            {countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Language" error={errors.language}>
          <select className={`${inputClass} cursor-pointer`} value={form.language} onChange={set("language")}>
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>{l.label}</option>
            ))}
          </select>
        </Field>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-end md:col-span-2">
          {dirty && (
            <button
              type="button"
              onClick={() => { setForm(initial); setErrors({}); }}
              className="cursor-pointer rounded-full px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500 transition hover:text-neutral-900"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={!dirty || saving}
            className="cursor-pointer rounded-full bg-[#C40D2E] px-8 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#a50b27] disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
          >
            {saving ? "Saving…" : "Save my details"}
          </button>
        </div>
      </form>
    </Card>
  );
}

/* ---------------- Sign-in and password ---------------- */

function SecurityCard({ user, onUserChange }) {
  const hasPassword = user?.has_password !== false;
  const empty = { current_password: "", password: "", password_confirmation: "" };
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [show, setShow] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setErrors({});
    if (form.password !== form.password_confirmation) {
      setErrors({ password_confirmation: "The two passwords do not match." });
      return;
    }
    setSaving(true);
    try {
      const res = await updatePassword(form);
      showToast({ icon: "🔒", title: res.data?.message || "Password saved" });
      setForm(empty);
      setOpen(false);
      if (!hasPassword) onUserChange({ ...user, has_password: true });
    } catch (error) {
      setErrors(firstErrors(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card eyebrow="Sign-in" title="Email and password" i={2}>
      <div className="divide-y divide-neutral-100">
        <div className="flex flex-col gap-1 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-neutral-900">Email</p>
            <p className="text-sm text-neutral-500">{user?.email}</p>
          </div>
          <p className="text-xs text-neutral-400">To change your email, contact our team.</p>
        </div>

        <div className="pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-900">Password</p>
              <p className="text-sm text-neutral-500">
                {hasPassword
                  ? "Use at least 8 characters with letters and numbers."
                  : "You sign in with Google. Set a password to also sign in with your email."}
              </p>
            </div>
            {!open && (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="cursor-pointer self-start rounded-full border border-neutral-200 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-700 transition hover:border-neutral-900 hover:text-neutral-900 sm:self-auto"
              >
                {hasPassword ? "Change password" : "Set a password"}
              </button>
            )}
          </div>

          {open && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              transition={{ duration: 0.35 }}
              onSubmit={save}
              className="grid gap-5 overflow-hidden pt-6 md:grid-cols-2"
            >
              {hasPassword && (
                <Field label="Current password" error={errors.current_password} className="md:col-span-2">
                  <input type={show ? "text" : "password"} className={inputClass} value={form.current_password} onChange={set("current_password")} required autoComplete="current-password" />
                </Field>
              )}
              <Field label="New password" error={errors.password}>
                <input type={show ? "text" : "password"} className={inputClass} value={form.password} onChange={set("password")} required minLength={8} autoComplete="new-password" />
              </Field>
              <Field label="Repeat new password" error={errors.password_confirmation}>
                <input type={show ? "text" : "password"} className={inputClass} value={form.password_confirmation} onChange={set("password_confirmation")} required minLength={8} autoComplete="new-password" />
              </Field>
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between md:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-500">
                  <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="accent-[#C40D2E]" />
                  Show passwords
                </label>
                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => { setOpen(false); setForm(empty); setErrors({}); }}
                    className="cursor-pointer rounded-full px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500 transition hover:text-neutral-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="cursor-pointer rounded-full bg-neutral-900 px-8 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-black disabled:opacity-50"
                  >
                    {saving ? "Saving…" : "Save password"}
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </div>
      </div>
    </Card>
  );
}

function ProfileInfo() {
  const { user, loading, updateUser } = useUser();

  return (
    <ProfileLayout>
      <div className="min-h-full bg-[#f5f5f5] px-4 py-6 md:px-10 md:py-10">
        {loading && !user ? (
          <Loading />
        ) : (
          <div className="mx-auto max-w-4xl space-y-6">
            <ProfileHeader user={user} onUserChange={updateUser} />
            <DetailsForm user={user} onUserChange={updateUser} />
            <SecurityCard user={user} onUserChange={updateUser} />
          </div>
        )}
      </div>
    </ProfileLayout>
  );
}

export default ProfileInfo;
