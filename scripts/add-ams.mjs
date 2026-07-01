// One-shot script to bulk-create the 15 Account Manager logins in production.
// Usage: cd ~/Desktop/digital-resource-portal && node scripts/add-ams.mjs
//
// Reads Supabase credentials from .env.local. Creates each AM as an auth user
// with role 'am', sets their initials, and prints a table of temp passwords
// to share with each person.

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";

const env = Object.fromEntries(
  readFileSync("./.env.local", "utf8")
    .split("\n")
    .filter((l) => l && !l.trim().startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

const ams = [
  { full_name: "Alejandra Rodriguez", email: "Alejandra.Rodriguez@yourdigitalresource.com", initials: "AR" },
  { full_name: "Brooke Winkelmann",   email: "brooke.winkelmann@yourdigitalresource.com",  initials: "BW" },
  { full_name: "Daniel Hernandez",    email: "Daniel.Hernandez@yourdigitalresource.com",    initials: "DH" },
  { full_name: "Heidi Klein",         email: "Heidi.Klein@yourdigitalresource.com",         initials: "HK" },
  { full_name: "Jackie O'Neill",      email: "jacklyn.oneill@yourdigitalresource.com",      initials: "JO" },
  { full_name: "Jacob Rosuck",        email: "Jacob.rosuck@yourdigitalresource.com",        initials: "JR" },
  { full_name: "Jared Uy",            email: "jared.uy@yourdigitalresource.com",            initials: "JU" },
  { full_name: "Jessica Howard",      email: "Jessica.Howard@yourdigitalresource.com",      initials: "JH" },
  { full_name: "Karinna Schultz",     email: "Karinna.Schultz@yourdigitalresource.com",     initials: "KS" },
  { full_name: "Lindsay Berger",      email: "lindsay.berger@yourdigitalresource.com",      initials: "LB" },
  { full_name: "Marcelo Salvatore",   email: "marcelo.salvatore@yourdigitalresource.com",   initials: "MS" },
  { full_name: "Marisol Draughon",    email: "Marisol.Draughon@yourdigitalresource.com",    initials: "MD" },
  { full_name: "Matteo Schietromo",   email: "Matteo.Schietromo@yourdigitalresource.com",   initials: "MRS" },
  { full_name: "Tiffany Bretana",     email: "Tiffany.bretana@yourdigitalresource.com",     initials: "TB" },
  { full_name: "Taylor Stobie",       email: "taylor@yourdigitalresource.com",              initials: "TS" },
];

function tempPw() {
  const bytes = new Uint8Array(4);
  webcrypto.getRandomValues(bytes);
  return "DR-" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const results = [];
for (const am of ams) {
  const password = tempPw();
  const email = am.email.toLowerCase();
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: "am" },
    user_metadata: { full_name: am.full_name },
  });
  if (error || !data?.user) {
    results.push({ ...am, password: "—", status: `ERROR: ${error?.message ?? "no user"}` });
    continue;
  }
  const { error: upErr } = await supabase
    .from("app_users")
    .update({ initials: am.initials.toUpperCase(), role: "am", full_name: am.full_name })
    .eq("id", data.user.id);
  results.push({
    ...am,
    password,
    status: upErr ? `partial (initials failed: ${upErr.message})` : "ok",
  });
}

// Print as a copy-paste-friendly table
console.log("\n=== Account Manager logins (created) ===\n");
const header = ["Initials", "Name", "Email", "Temp password", "Status"];
const rows = results.map((r) => [r.initials, r.full_name, r.email, r.password, r.status]);
const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
const fmt = (cells) => cells.map((c, i) => String(c).padEnd(widths[i])).join("  ");
console.log(fmt(header));
console.log(widths.map((w) => "-".repeat(w)).join("  "));
for (const r of rows) console.log(fmt(r));
console.log(`\nCreated: ${results.filter((r) => r.status === "ok").length} / ${results.length}`);
