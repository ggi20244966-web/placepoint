import fs from "node:fs";
function edit(file, pairs) {
  let s = fs.readFileSync(file, "utf8");
  for (const [a, b] of pairs) {
    if (!s.includes(a)) { console.log("  SKIP:", file, "->", a.slice(0, 40).replace(/\n/g, " ")); continue; }
    s = s.split(a).join(b);
  }
  fs.writeFileSync(file, s);
  console.log("updated", file);
}
const seed = "client/src/data/seed.ts";
edit(seed, [
  ['DEMO_STUDENT_EMAIL = "student@ggi.edu.in"', 'DEMO_STUDENT_EMAIL = "ggi2024.4966@ggi.ac.in"'],
  ['new Set<string>(["Aarav Mehta"])', 'new Set<string>(["Diruwo Oroge"])'],
  ['name: "Aarav Mehta"', 'name: "Diruwo Oroge"'],
  ['rollNo: "GGI23CSE042"', 'rollNo: "2432403"'],
  ['semester: 7,\n    batch: "2023-27",\n    cgpa: 8.2,\n    backlogs: 0,', 'semester: 5,\n    batch: "2024-28",\n    cgpa: 5.75,\n    backlogs: 4,'],
  ["Final-year CSE student who builds full-stack apps with React, Node.js and PostgreSQL, and practises DSA most days.", "Third-year B.Tech CSE student who completed a web development internship and builds full-stack apps with React and Node.js."],
  ['github: "github.com/aaravmehta",\n    linkedin: "linkedin.com/in/aarav-mehta",', 'github: "",\n    linkedin: "",'],
]);
let s = fs.readFileSync(seed, "utf8");
const a = s.indexOf("  const demoApps:"), b = s.indexOf("  return { users, profiles, drives, applications };");
if (a > 0 && b > a) {
  s = s.slice(0, a) + "  // No pre-filled applications: the demo student is ineligible for every drive, so none are invented.\n\n" + s.slice(b);
  fs.writeFileSync(seed, s); console.log("removed invented demo applications");
}
edit("client/src/pages/Landing.tsx", [
  ['who="Aarav Mehta, B.Tech CSE"', 'who="Diruwo Oroge, B.Tech CSE"'],
  ["CGPA 8.20 · 5 applications in progress", "CGPA 5.75 · 4 backlogs"],
]);
edit("README.md", [["Student (Aarav Mehta, CSE, CGPA 8.2) | `student@ggi.edu.in`", "Student (Diruwo Oroge, CSE, CGPA 5.75) | `ggi2024.4966@ggi.ac.in`"]]);
edit("server/prisma/seed.ts", [["student@ggi.edu.in", "ggi2024.4966@ggi.ac.in"]]);
console.log("Done. Click 'Reset demo data' in the app, then Ctrl+F5.");