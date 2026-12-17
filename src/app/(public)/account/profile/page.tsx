import type { Metadata } from "next";
import Link from "next/link";
import { signOutAction } from "@/app/(auth)/actions";
import { ProfileForm } from "@/components/account/profile-form";
import { getMyProfile } from "@/lib/data/account";

export const metadata: Metadata = { title: "Profile" };

/**
 * Live: reads and updates the customer's own `profiles` row. Only name,
 * phone and preferred contact are editable (column-level grants). There is
 * no role field — roles are not user-editable anywhere.
 */
export default async function ProfilePage() {
  const profile = await getMyProfile();
  return (
    <div className="max-w-xl">
      <ProfileForm profile={profile} />

      <section aria-labelledby="security-heading" className="mt-10 rounded-xl border border-line bg-surface p-5">
        <h2 id="security-heading" className="font-semibold">Password and sign-out</h2>
        <p className="mt-1 text-sm text-ink-muted">
          To change your password, use{" "}
          <Link href="/forgot-password" className="text-brand underline underline-offset-4">Forgot password</Link>{" "}
          and follow the emailed link.
        </p>
        <form action={signOutAction} className="mt-4">
          <button type="submit" className="min-h-11 rounded-lg border border-line-strong px-4 font-medium hover:bg-sand">
            Sign out
          </button>
        </form>
      </section>
    </div>
  );
}
