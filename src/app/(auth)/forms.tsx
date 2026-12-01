"use client";

import { ActionForm } from "@/components/action-form";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Hammer, Home } from "lucide-react";
import { Field, btn, cx, inputCls } from "@/components/ui";
import { forgotPasswordAction, loginAction, resetPasswordAction, signupAction, type FormState } from "./actions";

function Alert({ state }: { state: FormState }) {
  if (!state) return null;
  if (state.error) return <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{state.error}</p>;
  if (state.ok) return <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">{state.ok}</p>;
  return null;
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Alert state={state} />
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required className={inputCls} />
      </Field>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        <span className="flex justify-between">
          Password
          <Link href="/forgot-password" className="font-semibold text-brand">
            Forgot password?
          </Link>
        </span>
        <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
      </label>
      <label className="flex items-center gap-2.5 text-sm text-[#33443D]">
        <input type="checkbox" name="remember" defaultChecked className="h-[18px] w-[18px] accent-brand" />
        Keep me signed in
      </label>
      <button disabled={pending} className={btn({ size: "lg" })}>
        {pending ? "Logging in…" : "Log in"}
      </button>
    </ActionForm>
  );
}

export function SignupForm({ defaultRole, next }: { defaultRole: "customer" | "provider"; next?: string }) {
  const [role, setRole] = useState(defaultRole);
  const [state, action, pending] = useActionState(signupAction, undefined);
  const opt = (r: "customer" | "provider", title: string, sub: string, Icon: typeof Home, tint: string) => (
    <button
      type="button"
      onClick={() => setRole(r)}
      aria-pressed={role === r}
      className={cx(
        "flex flex-col items-start gap-2 rounded-2xl bg-white p-[18px] text-left",
        role === r ? "border-2 border-brand ring-4 ring-brand-100" : "border-[1.5px] border-line-2",
      )}
    >
      <span className={cx("flex h-10 w-10 items-center justify-center rounded-xl", tint)}>
        <Icon size={18} />
      </span>
      <b className="text-base">{title}</b>
      <span className="text-[13px] leading-snug text-muted">{sub}</span>
    </button>
  );
  return (
    <ActionForm action={action} className="flex flex-col gap-5">
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="next" value={next ?? ""} />
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-sm font-bold">I want to…</legend>
        <div className="grid grid-cols-2 gap-3">
          {opt("customer", "Hire a pro", "Book services and get quotes for my home", Home, "bg-blue-100 text-blue-800")}
          {opt("provider", "Work as a pro", "Get jobs in my area and get paid", Hammer, "bg-amber-100 text-amber-800")}
        </div>
      </fieldset>
      <Alert state={state} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name">
          <input name="firstName" autoComplete="given-name" required className={inputCls} />
        </Field>
        <Field label="Last name">
          <input name="lastName" autoComplete="family-name" required className={inputCls} />
        </Field>
      </div>
      {role === "provider" && (
        <Field label="Business name">
          <input name="business" placeholder="e.g. Patel Plumbing & Heating" required className={inputCls} />
        </Field>
      )}
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Postcode" hint="Leeds, Manchester or Birmingham">
          <input name="postcode" autoComplete="postal-code" placeholder="LS6 2AB" required className={inputCls} />
        </Field>
        <Field label="Referral code" hint="Optional, £10 credit">
          <input name="referral" className={inputCls} />
        </Field>
      </div>
      <Field label="Password" hint="At least 8 characters">
        <input name="password" type="password" autoComplete="new-password" minLength={8} required className={inputCls} />
      </Field>
      <label className="flex items-start gap-2.5 text-sm leading-snug text-[#33443D]">
        <input type="checkbox" name="terms" required className="mt-0.5 h-[18px] w-[18px] accent-brand" />
        <span>
          I agree to the <Link href="/terms" className="font-semibold">Terms</Link> and <Link href="/privacy" className="font-semibold">Privacy Policy</Link>
        </span>
      </label>
      <button disabled={pending} className={btn({ size: "lg" })}>
        {pending ? "Creating your account…" : role === "provider" ? "Create pro account and start onboarding" : "Create account"}
      </button>
    </ActionForm>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, undefined);
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <Alert state={state} />
      <Field label="Email">
        <input name="email" type="email" required className={inputCls} />
      </Field>
      <button disabled={pending} className={btn({ size: "lg" })}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
    </ActionForm>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, undefined);
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <Alert state={state} />
      {state?.ok ? (
        <Link href="/login" className={btn({ size: "lg" })}>
          Go to log in
        </Link>
      ) : (
        <>
          <Field label="New password" hint="At least 8 characters">
            <input name="password" type="password" minLength={8} required className={inputCls} />
          </Field>
          <button disabled={pending} className={btn({ size: "lg" })}>
            Save new password
          </button>
        </>
      )}
    </ActionForm>
  );
}
