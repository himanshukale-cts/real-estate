"use server";

import { refresh } from "next/cache";
import { fieldErrors, profileSchema, type FieldErrors } from "@/lib/auth/schemas";
import { currentUserForAction } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ProfileFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: FieldErrors;
};

/**
 * Updates the signed-in customer's own profile. The row id comes from the
 * session; only name, phone and preferred contact are writable (column-level
 * grant + RLS), so a tampered form can't touch roles or other users.
 */
export async function updateProfileAction(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await currentUserForAction();
  if (!user || user.role !== "customer") return { status: "error", message: "Please sign in again." };

  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName") ?? "",
    phone: formData.get("phone") ?? "",
    preferredContact: formData.get("preferredContact") ?? "",
  });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
      preferred_contact: parsed.data.preferredContact,
    })
    .eq("id", user.id)
    .select("id");

  if (error || !data?.length) return { status: "error", message: "Your changes couldn't be saved. Please try again." };
  refresh();
  return { status: "success", message: "Profile saved." };
}
