"use server";

import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { landingPath, safeNextPath, type AppRole } from "@/lib/auth/redirects";
import { fieldErrors, emailSchema, resetPasswordSchema, signInSchema, signUpSchema, type FieldErrors } from "@/lib/auth/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE, publicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: FieldErrors;
  /** Echoed back so the form keeps what the user typed (never passwords). */
  values?: Record<string, string>;
  /** Set when sign-in failed because the email is not verified yet. */
  unverifiedEmail?: string;
};

const RATE_LIMITED = "Too many attempts. Please wait a few minutes and try again.";

function str(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

async function roleFor(userId: string): Promise<AppRole> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle<{ role: AppRole }>();
  return data?.role ?? "customer";
}

// ---------------------------------------------------------------------------
// Sign in (customer and developer portals share this; the role decides access)
// ---------------------------------------------------------------------------
export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { status: "error", message: NOT_CONFIGURED_MESSAGE };

  const portal = str(formData, "portal") === "developer" ? "developer" : "customer";
  const next = str(formData, "next");
  const parsed = signInSchema.safeParse({ email: str(formData, "email"), password: str(formData, "password") });
  const values = { email: str(formData, "email") };
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") {
      return {
        status: "error",
        message: "Please verify your email address first. Check your inbox for the link.",
        unverifiedEmail: parsed.data.email,
        values,
      };
    }
    if (error?.code === "over_request_rate_limit") return { status: "error", message: RATE_LIMITED, values };
    // Same message for unknown email and wrong password.
    return { status: "error", message: "Email or password is incorrect.", values };
  }

  const role = await roleFor(data.user.id);
  if (portal === "developer" && role !== "developer_admin") {
    redirect("/account/visits?notice=no-developer-access");
  }
  redirect(landingPath(role, next, publicEnv.siteUrl));
}

// ---------------------------------------------------------------------------
// Sign up (always a customer account)
// ---------------------------------------------------------------------------
export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { status: "error", message: NOT_CONFIGURED_MESSAGE };

  const values = { fullName: str(formData, "fullName"), email: str(formData, "email"), phone: str(formData, "phone") };
  const parsed = signUpSchema.safeParse({
    fullName: str(formData, "fullName"),
    email: str(formData, "email"),
    phone: str(formData, "phone"),
    password: str(formData, "password"),
    terms: formData.get("terms") ?? undefined,
  });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  // Only customer-safe destinations survive into the verification email.
  const next = safeNextPath(str(formData, "next"), publicEnv.siteUrl);
  const returnTo = next && landingPath("customer", next, publicEnv.siteUrl) === next ? next : "/account/visits";

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${publicEnv.siteUrl}${returnTo}`,
      // Profile seed only. Roles are assigned by the database, never from metadata.
      data: { full_name: parsed.data.fullName, phone: parsed.data.phone ?? "" },
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: "Choose a stronger password." }, values };
    }
    if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") {
      return { status: "error", message: RATE_LIMITED, values };
    }
    if (error.code === "signup_disabled") {
      return { status: "error", message: "New accounts can't be created right now.", values };
    }
    // Existing accounts and other outcomes look the same, to avoid account enumeration.
  }
  redirect("/auth/check-email");
}

export async function resendVerificationAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { status: "error", message: NOT_CONFIGURED_MESSAGE };
  const parsed = emailSchema.safeParse(str(formData, "email"));
  if (parsed.success) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resend({
      type: "signup",
      email: parsed.data,
      options: { emailRedirectTo: `${publicEnv.siteUrl}/account/visits` },
    });
  }
  return { status: "success", message: "If that account still needs verifying, a new link is on its way." };
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------
export async function forgotPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { status: "error", message: NOT_CONFIGURED_MESSAGE };
  const parsed = emailSchema.safeParse(str(formData, "email"));
  if (!parsed.success) {
    return { status: "error", fieldErrors: { email: parsed.error.issues[0]?.message }, values: { email: str(formData, "email") } };
  }
  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: `${publicEnv.siteUrl}/auth/confirm` });
  // Identical response whether or not the account exists.
  return { status: "success", message: "If an account exists for that email, a reset link is on its way." };
}

export async function resetPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { status: "error", message: NOT_CONFIGURED_MESSAGE };
  const user = await getCurrentUser();
  if (!user) {
    return { status: "error", message: "Your reset link has expired. Request a new one from “Forgot password”." };
  }
  const parsed = resetPasswordSchema.safeParse({ password: str(formData, "password"), confirm: str(formData, "confirm") });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { status: "error", fieldErrors: { password: "Choose a password you haven't used here before." } };
    if (error.code === "weak_password") return { status: "error", fieldErrors: { password: "Choose a stronger password." } };
    if (error.code === "reauthentication_needed") {
      return { status: "error", message: "For security, request a new reset link and try again." };
    }
    return { status: "error", message: "Your password couldn't be updated. Please try again." };
  }
  redirect(landingPath(user.role, null, publicEnv.siteUrl));
}

// ---------------------------------------------------------------------------
// Email link confirmation. A POST (button click) rather than a GET, so email
// security scanners that pre-open links can't consume one-time tokens.
// ---------------------------------------------------------------------------
const OTP_TYPES: EmailOtpType[] = ["email", "signup", "recovery", "invite", "email_change"];

export async function confirmEmailLinkAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { status: "error", message: NOT_CONFIGURED_MESSAGE };
  const tokenHash = str(formData, "token_hash");
  const type = str(formData, "type") as EmailOtpType;
  if (!tokenHash || !OTP_TYPES.includes(type)) {
    return { status: "error", message: "This link is incomplete. Request a new one." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error || !data.user) {
    return {
      status: "error",
      message:
        error?.code === "otp_expired"
          ? "This link has expired or was already used. Request a new one."
          : "This link is invalid or has expired. Request a new one.",
    };
  }

  if (type === "recovery" || type === "invite") redirect("/reset-password");
  const role = await roleFor(data.user.id);
  redirect(landingPath(role, str(formData, "next"), publicEnv.siteUrl));
}

// ---------------------------------------------------------------------------
// Sign out
// ---------------------------------------------------------------------------
export async function signOutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
