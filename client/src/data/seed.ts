// Deterministic demo data for the portal.
// Used by the in-browser mock API and by the server's `prisma/seed.ts`, so both show the same campus.
// All company names are real, but the packages, criteria and outcomes are illustrative demo data.

import type {
  Application,
  ApplicationStatus,
  Branch,
  Db,
  Drive,
  MockUser,
  StudentProfile,
} from "../types";
import { checkEligibility } from "../lib/eligibility";

export const COLLEGE = {
  name: "Gulzar Group of Institutes",
  short: "GGI",
  university: "IKGPTU",
  city: "Khanna, Punjab",
  season: "2026-27",
};

export const DEMO_PASSWORD = "Demo@123";
// Password for the Diruwo Oroge student account (mock data only; never reuse a real password here).
export const STUDENT_PASSWORD = "aucky101";
export const DEMO_STUDENT_EMAIL = "ggi2024.4966@ggi.ac.in";
export const DEMO_TPO_EMAIL = "tpo@ggi.edu.in";
export const DEMO_STUDENT_ID = "s-demo";
export const DEMO_TPO_USER_ID = "u-tpo";

const DAY = 86_400_000;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type DriveSeed = Omit<Drive, "deadline" | "postedAt"> & { deadlineInDays: number; postedDaysAgo: number };

const DRIVES: DriveSeed[] = [
  {
    id: "d-tcs", company: "TCS Digital", title: "Associate Software Engineer (Digital)", type: "FULL_TIME",
    location: "Pan India", description: "Build and support enterprise digital products for global clients. Selection: TCS NQT, digital technical round and HR round.",
    packageLpa: 7, stipendPerMonth: null, minCgpa: 7.0, maxBacklogs: 0, eligibleBranches: ["CSE", "IT", "ECE", "EE"],
    techStack: ["Java", "SQL", "DSA"], deadlineInDays: 9, postedDaysAgo: 21,
  },
  {
    id: "d-infosys", company: "Infosys Specialist", title: "Specialist Programmer", type: "FULL_TIME",
    location: "Bengaluru, Pune", description: "Work on complex engineering problems for Infosys clients. Selection: coding assessment (3 problems), technical interview.",
    packageLpa: 9.5, stipendPerMonth: null, minCgpa: 7.5, maxBacklogs: 0, eligibleBranches: ["CSE", "IT", "ECE"],
    techStack: ["DSA", "Java", "Python"], deadlineInDays: 6, postedDaysAgo: 18,
  },
  {
    id: "d-juspay", company: "Juspay", title: "Backend Engineer, Payments", type: "FULL_TIME",
    location: "Bengaluru", description: "Own services in a high-throughput payments platform. Selection: two coding rounds, one system design discussion, one culture round.",
    packageLpa: 16, stipendPerMonth: null, minCgpa: 8.0, maxBacklogs: 0, eligibleBranches: ["CSE", "IT"],
    techStack: ["Haskell", "PostgreSQL", "DSA"], deadlineInDays: 14, postedDaysAgo: 9,
  },
  {
    id: "d-zomato", company: "Zomato", title: "SDE Intern", type: "INTERNSHIP",
    location: "Gurugram", description: "Six-month internship with the delivery platform team, with a pre-placement offer for strong performers.",
    packageLpa: null, stipendPerMonth: 60000, minCgpa: 8.0, maxBacklogs: 0, eligibleBranches: ["CSE", "IT"],
    techStack: ["Go", "Node.js", "React"], deadlineInDays: 4, postedDaysAgo: 12,
  },
  {
    id: "d-atlassian", company: "Atlassian", title: "Software Engineer Intern", type: "INTERNSHIP",
    location: "Bengaluru", description: "Ship a real feature on a product used by millions of teams. Selection: online assessment, two technical interviews, values interview.",
    packageLpa: null, stipendPerMonth: 90000, minCgpa: 8.5, maxBacklogs: 0, eligibleBranches: ["CSE", "IT"],
    techStack: ["Java", "React", "DSA"], deadlineInDays: 12, postedDaysAgo: 6,
  },
  {
    id: "d-swiggy", company: "Swiggy", title: "Frontend Engineer Intern", type: "INTERNSHIP",
    location: "Bengaluru (Hybrid)", description: "Work with the consumer web team on performance and accessibility of ordering flows.",
    packageLpa: null, stipendPerMonth: 50000, minCgpa: 7.5, maxBacklogs: 1, eligibleBranches: ["CSE", "IT", "ECE"],
    techStack: ["React", "TypeScript", "CSS"], deadlineInDays: 7, postedDaysAgo: 8,
  },
  {
    id: "d-razorpay", company: "Razorpay", title: "Full-Stack Engineer", type: "FULL_TIME",
    location: "Bengaluru", description: "Build merchant dashboards and payment APIs end to end. Selection: take-home assignment, two technical rounds.",
    packageLpa: 14, stipendPerMonth: null, minCgpa: 8.0, maxBacklogs: 0, eligibleBranches: ["CSE", "IT"],
    techStack: ["Node.js", "React", "PostgreSQL"], deadlineInDays: 11, postedDaysAgo: 5,
  },
  {
    id: "d-wipro", company: "Wipro Turbo", title: "Project Engineer", type: "FULL_TIME",
    location: "Pan India", description: "Mass hiring drive for engineering graduates across branches. Selection: aptitude test, technical and HR interview.",
    packageLpa: 6.5, stipendPerMonth: null, minCgpa: 6.5, maxBacklogs: 1, eligibleBranches: ["CSE", "IT", "ECE", "EE", "ME", "CE"],
    techStack: ["Java", "SQL", "Aptitude"], deadlineInDays: 3, postedDaysAgo: 14,
  },
  {
    id: "d-capgemini", company: "Capgemini", title: "Analyst (Exceed)", type: "FULL_TIME",
    location: "Mumbai, Noida", description: "Open to all branches. Selection: game-based aptitude, pseudo-code test, communication round.",
    packageLpa: 4.25, stipendPerMonth: null, minCgpa: 6.0, maxBacklogs: 2, eligibleBranches: ["CSE", "IT", "ECE", "EE", "ME", "CE"],
    techStack: ["Java", "Python", "SQL"], deadlineInDays: -3, postedDaysAgo: 30,
  },
  {
    id: "d-zoho", company: "Zoho", title: "Member Technical Staff", type: "FULL_TIME",
    location: "Chennai", description: "Develop core products in a product-first engineering culture. Selection: programming rounds in C or Java, then technical and HR interviews.",
    packageLpa: 7.5, stipendPerMonth: null, minCgpa: 7.0, maxBacklogs: 0, eligibleBranches: ["CSE", "IT", "ECE"],
    techStack: ["C++", "Java", "DSA"], deadlineInDays: 18, postedDaysAgo: 3,
  },
  {
    id: "d-elxsi", company: "Tata Elxsi", title: "Embedded Systems Intern", type: "INTERNSHIP",
    location: "Bengaluru", description: "Work on automotive embedded software with the product engineering group.",
    packageLpa: null, stipendPerMonth: 25000, minCgpa: 7.0, maxBacklogs: 1, eligibleBranches: ["ECE", "EE"],
    techStack: ["Embedded C", "RTOS", "Verilog"], deadlineInDays: 8, postedDaysAgo: 10,
  },
  {
    id: "d-lnt", company: "L&T Construction", title: "Graduate Engineer Trainee", type: "FULL_TIME",
    location: "Chennai", description: "Site and planning roles on infrastructure projects. Selection: technical test and interview.",
    packageLpa: 5.8, stipendPerMonth: null, minCgpa: 6.5, maxBacklogs: 1, eligibleBranches: ["CE", "ME", "EE"],
    techStack: ["AutoCAD", "Estimation", "Site Planning"], deadlineInDays: 10, postedDaysAgo: 11,
  },
  {
    id: "d-phonepe", company: "PhonePe", title: "SDE Intern, Backend", type: "INTERNSHIP",
    location: "Bengaluru", description: "Join the payments backend team for six months. Selection: coding round, two technical interviews.",
    packageLpa: null, stipendPerMonth: 80000, minCgpa: 8.0, maxBacklogs: 0, eligibleBranches: ["CSE", "IT"],
    techStack: ["Java", "Kotlin", "DSA"], deadlineInDays: 5, postedDaysAgo: 7,
  },
  {
    id: "d-mahindra", company: "Mahindra & Mahindra", title: "Graduate Engineer Trainee", type: "FULL_TIME",
    location: "Pune, Nashik", description: "Manufacturing, design and quality roles across the automotive and farm equipment divisions. Selection: technical test, panel interview.",
    packageLpa: 6.9, stipendPerMonth: null, minCgpa: 6.5, maxBacklogs: 1, eligibleBranches: ["ME", "EE", "CE"],
    techStack: ["SolidWorks", "CATIA", "Manufacturing"], deadlineInDays: 13, postedDaysAgo: 4,
  },
  {
    id: "d-bosch", company: "Bosch", title: "Embedded Software Engineer", type: "FULL_TIME",
    location: "Bengaluru, Coimbatore", description: "Develop and test control software for automotive electronics. Selection: written test on C and electronics, two interviews.",
    packageLpa: 8, stipendPerMonth: null, minCgpa: 7.0, maxBacklogs: 0, eligibleBranches: ["ECE", "EE", "CSE"],
    techStack: ["Embedded C", "RTOS", "Python"], deadlineInDays: 15, postedDaysAgo: 6,
  },
  {
    id: "d-hcl", company: "HCLTech", title: "Graduate Engineer Trainee", type: "FULL_TIME",
    location: "Noida, Lucknow", description: "Open to all branches with a short training period before project allocation. Selection: aptitude, technical and HR interviews.",
    packageLpa: 4.5, stipendPerMonth: null, minCgpa: 6.0, maxBacklogs: 2, eligibleBranches: ["CSE", "IT", "ECE", "EE", "ME", "CE"],
    techStack: ["C++", "SQL", "Aptitude"], deadlineInDays: 5, postedDaysAgo: 9,
  },
  {
    id: "d-cognizant", company: "Cognizant", title: "GenC Next Programmer Analyst", type: "FULL_TIME",
    location: "Chennai, Pune", description: "Technology associate role for fresh graduates. Selection: online assessment, technical interview.",
    packageLpa: 6.75, stipendPerMonth: null, minCgpa: 6.5, maxBacklogs: 1, eligibleBranches: ["CSE", "IT", "ECE", "EE"],
    techStack: ["Java", "SQL", "Python"], deadlineInDays: 2, postedDaysAgo: 13,
  },
];

const FIRST = [
  "Vivaan", "Arjun", "Harpreet", "Gurpreet", "Simran", "Mehak", "Ishaan", "Kabir", "Navneet", "Jasleen",
  "Priya", "Ananya", "Riya", "Tanvi", "Rohan", "Karan", "Manpreet", "Jaskaran", "Amandeep", "Sahil",
  "Nikhil", "Pooja", "Neha", "Kavya", "Diya", "Aditya", "Rahul", "Sneha", "Yash", "Dev",
  "Tanishq", "Ritika", "Mansi", "Sukhman", "Harleen", "Rajveer", "Pranav", "Ayush", "Isha", "Lovepreet",
];
const LAST = [
  "Sharma", "Singh", "Kaur", "Gill", "Sandhu", "Verma", "Gupta", "Bansal", "Arora", "Chopra",
  "Kapoor", "Malhotra", "Bhatia", "Sethi", "Grewal", "Dhillon", "Walia", "Joshi", "Nair", "Reddy",
  "Iyer", "Khanna", "Jain", "Saini", "Bedi",
];

const SKILLS: Record<Branch, string[]> = {
  CSE: ["DSA", "Java", "Python", "C++", "React", "Node.js", "SQL", "MongoDB", "TypeScript", "Git", "Spring Boot", "Django", "Docker", "AWS", "Machine Learning"],
  IT: ["DSA", "Java", "Python", "React", "Node.js", "SQL", "PHP", "Git", "Docker", "Networking", "Angular", "MongoDB"],
  ECE: ["Embedded C", "Verilog", "MATLAB", "Arduino", "IoT", "PCB Design", "Python", "Signal Processing", "C++", "RTOS"],
  EE: ["MATLAB", "PLC", "Embedded C", "Power Systems", "AutoCAD", "Python", "Arduino", "SCADA"],
  ME: ["AutoCAD", "SolidWorks", "CATIA", "ANSYS", "Thermodynamics", "Python", "3D Printing", "Estimation"],
  CE: ["AutoCAD", "STAAD Pro", "Revit", "Estimation", "Surveying", "Site Planning", "MS Project"],
};

const BRANCH_PLAN: Branch[] = [
  ...Array<Branch>(15).fill("CSE"),
  ...Array<Branch>(8).fill("IT"),
  ...Array<Branch>(7).fill("ECE"),
  ...Array<Branch>(4).fill("ME"),
  ...Array<Branch>(3).fill("EE"),
  ...Array<Branch>(2).fill("CE"),
];

function outcome(q: number, rng: () => number): { status: ApplicationStatus; reached: ApplicationStatus } {
  const r = rng();
  const pOffer = 0.15 + 0.32 * q;
  const pTech = 0.13;
  const pOa = 0.17;
  const pRej = 0.34 - 0.16 * q;
  if (r < pOffer) return { status: "OFFER_EXTENDED", reached: "OFFER_EXTENDED" };
  if (r < pOffer + pTech) return { status: "TECHNICAL_INTERVIEW", reached: "TECHNICAL_INTERVIEW" };
  if (r < pOffer + pTech + pOa) return { status: "ONLINE_ASSESSMENT", reached: "ONLINE_ASSESSMENT" };
  if (r < pOffer + pTech + pOa + pRej) {
    const stages: ApplicationStatus[] = ["APPLIED", "ONLINE_ASSESSMENT", "TECHNICAL_INTERVIEW"];
    return { status: "REJECTED", reached: stages[Math.floor(rng() * stages.length)] };
  }
  return { status: "APPLIED", reached: "APPLIED" };
}

export function buildSeedDb(now = Date.now()): Db {
  const rng = mulberry32(20261211);
  const iso = (t: number) => new Date(t).toISOString();

  const drives: Drive[] = DRIVES.map(({ deadlineInDays, postedDaysAgo, ...d }) => {
    const deadline = new Date(now + deadlineInDays * DAY);
    deadline.setHours(23, 59, 0, 0);
    return { ...d, deadline: deadline.toISOString(), postedAt: iso(now - postedDaysAgo * DAY) };
  });

  const users: MockUser[] = [
    { id: DEMO_TPO_USER_ID, name: "Ritu Sharma", email: DEMO_TPO_EMAIL, role: "TPO", password: DEMO_PASSWORD },
  ];
  const profiles: StudentProfile[] = [];

  const usedNames = new Set<string>(["Diruwo Oroge"]);
  const counters: Record<string, number> = {};

  BRANCH_PLAN.forEach((branch, i) => {
    let n = i;
    let name = "";
    do {
      name = `${FIRST[(n * 7 + 3) % FIRST.length]} ${LAST[(n * 11 + 5) % LAST.length]}`;
      n += 1;
    } while (usedNames.has(name));
    usedNames.add(name);

    counters[branch] = (counters[branch] ?? 0) + 1;
    const rollNo = `GGI23${branch}${String(counters[branch]).padStart(3, "0")}`;
    const handle = name.toLowerCase().replace(/\s+/g, "");
    const cgpa = Math.round((6.1 + Math.pow(rng(), 0.85) * 3.3) * 100) / 100;
    const backlogs = rng() < 0.82 ? 0 : rng() < 0.7 ? 1 : 2;
    const pool = [...SKILLS[branch]];
    const skills: string[] = [];
    const want = 4 + Math.floor(rng() * 4);
    while (skills.length < want && pool.length) skills.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);

    const id = `s-${i + 1}`;
    const hasResume = rng() < 0.85;
    users.push({ id: `u-${id}`, name, email: `${name.toLowerCase().replace(/\s+/g, ".")}@ggi.edu.in`, role: "STUDENT", password: DEMO_PASSWORD });
    profiles.push({
      id,
      userId: `u-${id}`,
      name,
      email: `${name.toLowerCase().replace(/\s+/g, ".")}@ggi.edu.in`,
      rollNo,
      branch,
      semester: 7,
      batch: "2023-27",
      cgpa,
      backlogs,
      phone: `${["98", "97", "99", "62", "70"][i % 5]}${String(10_000_000 + Math.floor(rng() * 89_999_999))}`,
      about: `Final-year ${branch} student at ${COLLEGE.short}. Interested in ${skills.slice(0, 2).join(" and ")} roles and keen to learn on the job.`,
      skills,
      github: rng() < 0.75 ? `github.com/${handle}` : "",
      linkedin: rng() < 0.8 ? `linkedin.com/in/${handle}` : "",
      resume: hasResume
        ? { fileName: `${name.replace(/\s+/g, "_")}_Resume.pdf`, sizeKb: 90 + Math.floor(rng() * 170), uploadedAt: iso(now - Math.floor(rng() * 40) * DAY) }
        : null,
    });
  });

  // The demo student the presenter logs in as.
  const demo: StudentProfile = {
    id: DEMO_STUDENT_ID,
    userId: "u-s-demo",
    name: "Diruwo Oroge",
    email: DEMO_STUDENT_EMAIL,
    rollNo: "2432403",
    branch: "CSE",
    semester: 5,
    batch: "2024-28",
    cgpa: 5.75,
    backlogs: 4,
    phone: "",
    about: "Third-year B.Tech CSE student who completed a web development internship and builds full-stack apps with React and Node.js.",
    skills: ["React", "Node.js", "TypeScript", "SQL", "DSA", "Python", "Git"],
    github: "",
    linkedin: "",
    resume: null,
  };
  profiles.unshift(demo);
  users.push({ id: demo.userId, name: demo.name, email: demo.email, role: "STUDENT", password: STUDENT_PASSWORD });

  const applications: Application[] = [];
  const offersByStudent = new Map<string, number>();

  for (const p of profiles) {
    if (p.id === DEMO_STUDENT_ID) continue;
    const q = Math.min(1, Math.max(0, (p.cgpa - 6) / 3.4));
    let count = 0;
    for (const d of drives) {
      if (count >= 6) break;
      const e = checkEligibility(p, d, { now, ignoreDeadline: true });
      if (!e.eligible) continue;
      if (rng() > 0.4 + q * 0.4) continue;
      let { status, reached } = outcome(q, rng);
      if (status === "OFFER_EXTENDED") {
        const have = offersByStudent.get(p.id) ?? 0;
        if (have >= 2) {
          status = "TECHNICAL_INTERVIEW";
          reached = "TECHNICAL_INTERVIEW";
        } else offersByStudent.set(p.id, have + 1);
      }
      const appliedAt = now - (2 + Math.floor(rng() * 24)) * DAY;
      const updatedAt = Math.min(now, appliedAt + Math.floor(rng() * 10) * DAY);
      applications.push({ id: `a-${p.id}-${d.id}`, studentId: p.id, driveId: d.id, status, stageReached: reached, appliedAt: iso(appliedAt), updatedAt: iso(updatedAt) });
      count += 1;
    }
  }

  // No pre-filled applications: the demo student is ineligible for every drive, so none are invented.

  return { users, profiles, drives, applications };
}
