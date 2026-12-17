"use client";

import { useActionState } from "react";
import { updateProfileAction, type ProfileFormState } from "@/app/(public)/account/actions";
import { FormField, FormMessage, SubmitButton } from "@/components/forms/form-bits";
import type { MyProfile } from "@/lib/data/account";

const initial: ProfileFormState = { status: "idle" };

export function ProfileForm({ profile }: { profile: MyProfile }) {
  const [state, action] = useActionState(updateProfileAction, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage status={state.status} message={state.message} />
      <FormField id="p-name" label="Full name" error={state.fieldErrors?.fullName}>
        {(aria) => <input {...aria} name="fullName" className="field" defaultValue={profile.fullName} required autoComplete="name" maxLength={120} />}
      </FormField>
      <FormField id="p-phone" label="Phone" optional error={state.fieldErrors?.phone}>
        {(aria) => <input {...aria} name="phone" type="tel" className="field" defaultValue={profile.phone} autoComplete="tel" maxLength={30} />}
      </FormField>
      <FormField id="p-contact" label="Preferred contact method" error={state.fieldErrors?.preferredContact}>
        {(aria) => (
          <select {...aria} name="preferredContact" className="field" defaultValue={profile.preferredContact}>
            <option value="email">Email</option>
            <option value="phone">Phone call</option>
            <option value="whatsapp">WhatsApp</option>
          </select>
        )}
      </FormField>
      <FormField id="p-email" label="Email" hint="Your sign-in email. Contact the team if you need to change it.">
        {(aria) => <input {...aria} type="email" className="field" defaultValue={profile.email} readOnly />}
      </FormField>
      <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
    </form>
  );
}
