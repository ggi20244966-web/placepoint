import { useState } from "react";
import { api } from "../../api";
import { Button, Field, Modal, Segmented, Spinner, cx, inputCls } from "../../components/ui";
import { useToast } from "../../state/toast";
import { errorMessage } from "../../state/useQuery";
import { BRANCHES, BRANCH_NAMES, type Branch, type DriveType, type NewDriveInput } from "../../types";

function inDays(n: number): string {
  const d = new Date(Date.now() + n * 86_400_000);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

interface Form {
  company: string;
  title: string;
  type: DriveType;
  location: string;
  description: string;
  pay: string;
  minCgpa: string;
  maxBacklogs: string;
  branches: Branch[];
  tech: string;
  deadline: string;
}

const EMPTY: Form = {
  company: "",
  title: "",
  type: "FULL_TIME",
  location: "",
  description: "",
  pay: "",
  minCgpa: "7.0",
  maxBacklogs: "0",
  branches: ["CSE", "IT"],
  tech: "",
  deadline: inDays(14),
};

export function PostDriveModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [f, setF] = useState<Form>({ ...EMPTY, deadline: inDays(14) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setError(null);
    setF((x) => ({ ...x, [k]: v }));
  };

  const payNum = Number(f.pay);
  const cgpa = Number(f.minCgpa);
  const errs = {
    company: f.company.trim().length < 2 ? "Enter the company name" : null,
    title: f.title.trim().length < 3 ? "Enter the role title" : null,
    pay: !(payNum > 0) ? (f.type === "FULL_TIME" ? "Enter the CTC in LPA" : "Enter the monthly stipend in rupees") : null,
    cgpa: !(f.minCgpa !== "" && cgpa >= 0 && cgpa <= 10) ? "Enter a cutoff from 0 to 10" : null,
    branches: f.branches.length === 0 ? "Pick at least one branch" : null,
    deadline: !f.deadline ? "Pick a deadline" : null,
  };
  const invalid = Object.values(errs).some(Boolean);
  const show = (k: keyof typeof errs) => (touched ? errs[k] : null);

  const submit = async () => {
    setTouched(true);
    if (invalid) return;
    const input: NewDriveInput = {
      company: f.company,
      title: f.title,
      type: f.type,
      location: f.location,
      description: f.description,
      packageLpa: f.type === "FULL_TIME" ? payNum : null,
      stipendPerMonth: f.type === "INTERNSHIP" ? Math.round(payNum) : null,
      minCgpa: cgpa,
      maxBacklogs: Math.max(0, Math.round(Number(f.maxBacklogs) || 0)),
      eligibleBranches: f.branches,
      techStack: f.tech
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8),
      deadline: f.deadline,
    };
    setBusy(true);
    try {
      const d = await api.createDrive(input);
      toast.success(`${d.company} is live. Students can see it now.`);
      setF({ ...EMPTY, deadline: inDays(14) });
      setTouched(false);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (b: Branch) => set("branches", f.branches.includes(b) ? f.branches.filter((x) => x !== b) : [...f.branches, b]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Post a new drive"
      subtitle="It appears in every eligible student's feed as soon as you publish."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            {busy ? <Spinner /> : null} Publish drive
          </Button>
        </>
      }
    >
      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-50 px-4 py-3 text-sm text-danger-700">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Segmented<DriveType>
            label="Drive type"
            value={f.type}
            onChange={(v) => set("type", v)}
            options={[
              { value: "FULL_TIME", label: "Full-time" },
              { value: "INTERNSHIP", label: "Internship" },
            ]}
          />
        </div>
        <Field label="Company" htmlFor="nd-company" error={show("company")}>
          <input id="nd-company" className={inputCls} value={f.company} onChange={(e) => set("company", e.target.value)} placeholder="For example, Razorpay" />
        </Field>
        <Field label="Role title" htmlFor="nd-title" error={show("title")}>
          <input id="nd-title" className={inputCls} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="For example, Backend Engineer" />
        </Field>
        <Field
          label={f.type === "FULL_TIME" ? "CTC (LPA)" : "Stipend (₹ per month)"}
          htmlFor="nd-pay"
          error={show("pay")}
        >
          <input
            id="nd-pay"
            type="number"
            inputMode="decimal"
            min={0}
            step={f.type === "FULL_TIME" ? 0.25 : 1000}
            className={inputCls + " font-mono"}
            value={f.pay}
            onChange={(e) => set("pay", e.target.value)}
            placeholder={f.type === "FULL_TIME" ? "12" : "40000"}
          />
        </Field>
        <Field label="Location" htmlFor="nd-location">
          <input id="nd-location" className={inputCls} value={f.location} onChange={(e) => set("location", e.target.value)} placeholder="Bengaluru" />
        </Field>
        <Field label="Minimum CGPA" htmlFor="nd-cgpa" error={show("cgpa")}>
          <input id="nd-cgpa" type="number" inputMode="decimal" min={0} max={10} step={0.1} className={inputCls + " font-mono"} value={f.minCgpa} onChange={(e) => set("minCgpa", e.target.value)} />
        </Field>
        <Field label="Backlogs allowed" htmlFor="nd-backlogs">
          <input id="nd-backlogs" type="number" min={0} max={10} step={1} className={inputCls + " font-mono"} value={f.maxBacklogs} onChange={(e) => set("maxBacklogs", e.target.value)} />
        </Field>

        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-[13px] font-semibold text-ink">Eligible branches</legend>
          <div className="flex flex-wrap gap-2">
            {BRANCHES.map((b) => {
              const on = f.branches.includes(b);
              return (
                <label
                  key={b}
                  title={BRANCH_NAMES[b]}
                  className={cx(
                    "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-semibold",
                    on ? "border-brand bg-brand-50 text-brand-700" : "border-line-strong bg-card text-muted hover:text-ink",
                  )}
                >
                  <input type="checkbox" checked={on} onChange={() => toggle(b)} className="size-4" />
                  {b}
                </label>
              );
            })}
          </div>
          {show("branches") && <p className="mt-1 text-xs text-danger-700">{show("branches")}</p>}
        </fieldset>

        <Field label="Tech stack" htmlFor="nd-tech" hint="Separate with commas, up to 8" className="sm:col-span-2">
          <input id="nd-tech" className={inputCls} value={f.tech} onChange={(e) => set("tech", e.target.value)} placeholder="Node.js, React, PostgreSQL" />
        </Field>
        <Field label="Application deadline" htmlFor="nd-deadline" error={show("deadline")}>
          <input id="nd-deadline" type="date" min={inDays(0)} className={inputCls + " font-mono"} value={f.deadline} onChange={(e) => set("deadline", e.target.value)} />
        </Field>
        <Field label="Description" htmlFor="nd-desc" className="sm:col-span-2" hint="Selection rounds, joining date, anything students should know">
          <textarea id="nd-desc" rows={3} maxLength={500} className={inputCls + " h-auto py-2 leading-6"} value={f.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
      </div>
      {f.branches.length > 0 && (
        <p className="mt-4 text-xs text-muted">
          Students in {f.branches.join(", ")} with CGPA {f.minCgpa || "0"} or above and at most {f.maxBacklogs || "0"} backlog{f.maxBacklogs === "1" ? "" : "s"} will see this as Eligible.
        </p>
      )}
    </Modal>
  );
}
