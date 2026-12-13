import fs from "node:fs";
if (fs.readFileSync("client/src/data/seed.ts", "utf8").includes("STUDENT_PASSWORD")) {
  console.log("Already applied. Nothing to do.");
  process.exit(0);
}
function edit(file, pairs) {
  let s = fs.readFileSync(file, "utf8");
  for (const [a, b] of pairs) {
    if (!s.includes(a)) { console.log("  SKIP:", file, "->", a.slice(0, 45).replace(/\n/g, " ")); continue; }
    s = s.split(a).join(b);
  }
  fs.writeFileSync(file, s);
  console.log("updated", file);
}
edit("client/src/data/seed.ts", [
  ['export const DEMO_PASSWORD = "Demo@123";', 'export const DEMO_PASSWORD = "Demo@123";\n// Password for the Diruwo Oroge student account (mock data only; never reuse a real password here).\nexport const STUDENT_PASSWORD = "aucky101";'],
  ['users.push({ id: demo.userId, name: demo.name, email: demo.email, role: "STUDENT", password: DEMO_PASSWORD });', 'users.push({ id: demo.userId, name: demo.name, email: demo.email, role: "STUDENT", password: STUDENT_PASSWORD });'],
]);
edit("client/src/api/mockApi.ts", [
  ["  DEMO_PASSWORD,\n", "  DEMO_PASSWORD,\n  STUDENT_PASSWORD,\n"],
  ["student: { email: DEMO_STUDENT_EMAIL, password: DEMO_PASSWORD },", "student: { email: DEMO_STUDENT_EMAIL, password: STUDENT_PASSWORD },"],
]);
edit("client/src/pages/Landing.tsx", [
  ["                        setEmail(DEMO_STUDENT_EMAIL);\n                        setPassword(DEMO_PASSWORD);", "                        setEmail(DEMO_STUDENT_EMAIL);\n                        setPassword(\"\");"],
  ["Use student demo login", "Fill my email"],
]);
edit("server/prisma/seed.ts", [
  ['import { buildSeedDb, DEMO_PASSWORD } from "../src/lib/shared";', 'import { buildSeedDb } from "../src/lib/shared";'],
  ["  // Every demo account uses the same password, so one hash is enough. Real sign-ups get their own salt.\n  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);\n", "  // One hash per distinct password (most demo accounts share one). Real sign-ups get their own salt.\n  const hashes = new Map<string, string>();\n  for (const pw of new Set(db.users.map((u) => u.password))) hashes.set(pw, await bcrypt.hash(pw, 10));\n"],
  ["role: u.role, passwordHash }))", "role: u.role, passwordHash: hashes.get(u.password)! }))"],
  ['console.log("Demo logins: ggi2024.4966@ggi.ac.in and tpo@ggi.edu.in, password " + DEMO_PASSWORD);', 'console.log("Logins: ggi2024.4966@ggi.ac.in (your password) and tpo@ggi.edu.in (Demo@123)");'],
]);
console.log("Done. Click 'Reset demo data', then Ctrl+F5.");