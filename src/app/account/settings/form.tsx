"use client";

import { ActionForm } from "@/components/action-form";
import { useActionState } from "react";
import { Field, btn, inputCls } from "@/components/ui";
import { updateProfileAction } from "@/app/(customer)/actions";

export function SettingsForm({ name, email, phone, postcode }: { name: string; email: string; phone: string; postcode: string }) {
  const [state, action, pending] = useActionState(updateProfileAction, undefined);
  return (
    <ActionForm action={action} className="flex flex-col gap-4 rounded-2xl bg-white p-6">
      <b className="text-lg">Your details</b>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name">
          <input name="name" defaultValue={name} className={inputCls} />
        </Field>
        <Field label="Email" hint="Contact support to change your email">
          <input value={email} disabled className={`${inputCls} bg-mist`} />
        </Field>
        <Field label="Phone">
          <input name="phone" defaultValue={phone} className={inputCls} />
        </Field>
        <Field label="Home postcode">
          <input name="postcode" defaultValue={postcode} className={`${inputCls} uppercase`} />
        </Field>
      </div>
      {state?.error && <p className="text-sm font-semibold text-red-700">{state.error}</p>}
      {state?.field === "saved" && <p className="text-sm font-semibold text-green-700">Saved</p>}
      <button disabled={pending} className={btn({ className: "self-start" })}>
        {pending ? "Saving…" : "Save changes"}
      </button>
    </ActionForm>
  );
}
