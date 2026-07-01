// Fix-up for AMs whose auth account already existed: locate them by email,
// reset their password, and ensure role/initials/full_name are set correctly.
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

const targets = [
  { full_name: "Jacob Rosuck",      email: "jacob.rosuck@yourdigitalresource.com",      initials: "JR" },
  { full_name: "Matteo Schietromo", email: "matteo.schietromo@yourdigitalresource.com", initials: "MRS" },
];

function tempPw() {
  const bytes = new Uint8Array(4);
  webcrypto.getRandomValues(bytes);
  return "DR-" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Pull all auth users and build an email→id map
const { data: list, error: listErr } = await supabase.auth.admin.listUsers({
  perPage: 200,
});
if (listErr) {
  console.error("listUsers failed:", listErr.message);
  process.exit(1);
}
const byEmail = new Map(list.users.map((u) => [u.email?.toLowerCase(), u.id]));

const results = [];
for (const t of targets) {
  const id = byEmail.get(t.email.toLowerCase());
  if (!id) {
    results.push({ ...t, password: "—", status: "NOT FOUND" });
    continue;
  }
  const password = tempPw();
  const { error: updErr } = await supabase.auth.admin.updateUserById(id, {
    password,
    app_metadata: { role: "am" },
    user_metadata: { full_name: t.full_name },
  });
  if (updErr) {
    results.push({ ...t, password: "—", status: `ERROR: ${updErr.message}` });
    continue;
  }
  const { error: rowErr } = await supabase
    .from("app_users")
    .update({ role: "am", initials: t.initials.toUpperCase(), full_name: t.full_name })
    .eq("id", id);
  results.push({
    ...t,
    password,
    status: rowErr ? `partial (initials: ${rowErr.message})` : "ok",
  });
}

console.log("\n=== Updated existing AMs ===\n");
const header = ["Initials", "Name", "Email", "Temp password", "Status"];
const rows = results.map((r) => [r.initials, r.full_name, r.email, r.password, r.status]);
const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
const fmt = (cells) => cells.map((c, i) => String(c).padEnd(widths[i])).join("  ");
console.log(fmt(header));
console.log(widths.map((w) => "-".repeat(w)).join("  "));
for (const r of rows) console.log(fmt(r));
