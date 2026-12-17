#!/usr/bin/env node
/**
 * Trusted, operator-only tool for developer (staff) accounts.
 * Run on a trusted machine; it uses the server-only SUPABASE_SECRET_KEY.
 * There is no web route that can do any of this.
 *
 *   npm run admin:developer -- invite <email>   send an invitation email
 *   npm run admin:developer -- grant  <email>   give developer_admin (email must be confirmed)
 *   npm run admin:developer -- revoke <email>   return the account to customer
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and NEXT_PUBLIC_SITE_URL
 * from the environment (the npm script loads .env.local if present).
 */
import { createClient } from "@supabase/supabase-js";

const [command, email] = process.argv.slice(2);
const usage = "Usage: npm run admin:developer -- <invite|grant|revoke> <email>";

if (!["invite", "grant", "revoke"].includes(command ?? "") || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error(usage);
  process.exit(2);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
if (!url || !secret) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set (see .env.example).");
  process.exit(2);
}

const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

if (command === "invite") {
  // The invitee sets their own password from the email link; no password is
  // generated, printed or stored here. They start as a customer until granted.
  const { error } = await supabase.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${siteUrl}/reset-password`,
  });
  if (error) {
    console.error(`Invite failed: ${error.message}`);
    process.exit(1);
  }
  console.log("Invitation sent. After the person accepts it and sets a password, run:");
  console.log(`  npm run admin:developer -- grant ${email}`);
} else {
  const { data, error } = await supabase.rpc("admin_set_developer_admin", {
    p_email: email,
    p_grant: command === "grant",
  });
  if (error) {
    console.error(`Failed: ${error.message}`);
    process.exit(1);
  }
  console.log(data);
  if (command === "revoke") {
    console.log("Their existing session loses dashboard access on its next request (roles are read per request).");
  }
}
