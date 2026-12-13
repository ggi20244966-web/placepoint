import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, Circle, FileUp, Trash2, X } from "lucide-react";
import { api } from "../../api";
import { ResumePreview } from "../../components/ResumePreview";
import { Button, Card, ErrorNote, Field, PageHeader, ProgressBar, Skeleton, Spinner, inputCls, selectCls } from "../../components/ui";
import { completenessItems, completenessPercent, PHONE_RE } from "../../lib/profile";
import { useToast } from "../../state/toast";
import { errorMessage, useQuery } from "../../state/useQuery";
import { BRANCHES, BRANCH_NAMES, type Branch, type StudentProfile as Profile } from "../../types";

const SUGGESTED = ["DSA", "React", "Node.js", "TypeScript", "SQL", "Python", "Java", "Git", "MongoDB", "Docker", "AWS", "Spring Boot"];
const MAX_RESUME_BYTES = 2 * 1024 * 1024;

function same(a: Profile, b: Profile): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function StudentProfile() {
  const toast = useToast();
  const q = useQuery(() => api.getProfile());
  const [draft, setDraft] = useState<Profile | null>(null);
  const [saved, setSaved] = useState<Profile | null>(null);
  const [skillInput, setSkillInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Load once. Later refreshes (for example after saving) must not overwrite what the student is typing.
  useEffect(() => {
    if (q.data && !draft) {
      setDraft(q.data);
      setSaved(q.data);
    }
  }, [q.data, draft]);

  const pct = useMemo(() => (draft ? completenessPercent(draft) : 0), [draft]);
  const items = useMemo(() => (draft ? completenessItems(draft) : []), [draft]);

  if (q.error) return <ErrorNote>{q.error}</ErrorNote>;
  if (!draft || !saved) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const dirty = !same(draft, saved);
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setFormError(null);
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  };

  const addSkill = (raw: string) => {
    const skill = raw.trim().replace(/\s+/g, " ");
    if (!skill) return;
    if (draft.skills.some((s) => s.toLowerCase() === skill.toLowerCase())) {
      setSkillInput("");
      return;
    }
    if (draft.skills.length >= 15) {
      toast.error("You can add up to 15 skills");
      return;
    }
    set("skills", [...draft.skills, skill]);
    setSkillInput("");
  };
  const onSkillKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill(skillInput);
    } else if (e.key === "Backspace" && skillInput === "" && draft.skills.length) {
      set("skills", draft.skills.slice(0, -1));
    }
  };

  const phoneBad = draft.phone.trim() !== "" && !PHONE_RE.test(draft.phone.trim());
  const nameBad = draft.name.trim().length < 3;
  const cgpaBad = !(draft.cgpa >= 0 && draft.cgpa <= 10);

  const save = async () => {
    if (nameBad || phoneBad || cgpaBad) {
      setFormError("Fix the highlighted fields before saving.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const { id: _id, userId: _userId, email: _email, ...patch } = draft;
      void _id;
      void _userId;
      void _email;
      const next = await api.updateProfile({
        ...patch,
        name: draft.name.trim(),
        rollNo: draft.rollNo.trim(),
        phone: draft.phone.trim(),
        about: draft.about.trim(),
        github: draft.github.trim(),
        linkedin: draft.linkedin.trim(),
      });
      setDraft(next);
      setSaved(next);
      toast.success("Profile saved. Eligibility for every drive is recalculated.");
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const pickResume = (file: File | undefined) => {
    if (!file) return;
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      toast.error("Upload your resume as a PDF file");
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      toast.error("The PDF must be 2 MB or smaller");
      return;
    }
    set("resume", { fileName: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)), uploadedAt: new Date().toISOString() });
    toast.info("Resume attached. Save your profile to keep it.");
  };

  return (
    <>
      <PageHeader
        title="Profile and resume"
        subtitle="Recruiters and the placement cell see this. Your CGPA and backlogs decide which drives you can apply to."
        actions={
          <>
            {dirty && (
              <Button variant="ghost" onClick={() => setDraft(saved)} disabled={saving}>
                Discard changes
              </Button>
            )}
            <Button onClick={() => void save()} disabled={!dirty || saving}>
              {saving ? <Spinner /> : <Check className="size-4" aria-hidden />} Save profile
            </Button>
          </>
        }
      />

      {formError && (
        <div className="mb-4">
          <ErrorNote>{formError}</ErrorNote>
        </div>
      )}

      <Card className="mb-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-ink">Profile completeness</h2>
          <p className="font-mono text-lg font-bold text-ink">{pct}%</p>
        </div>
        <div className="mt-2">
          <ProgressBar value={pct} label="Profile completeness" tone={pct === 100 ? "ok" : "brand"} />
        </div>
        <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-5">
          {items.map((i) => (
            <li key={i.key} className="flex items-center gap-2 text-[13px]">
              {i.done ? <Check className="size-3.5 shrink-0 text-ok-700" aria-label="Done" /> : <Circle className="size-3.5 shrink-0 text-faint" aria-label="Missing" />}
              <span className={i.done ? "text-muted" : "font-semibold text-ink"}>{i.label}</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card className="p-4 sm:p-5">
            <h2 className="mb-4 font-display text-base font-bold text-ink">Academic details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="p-name" error={nameBad ? "Enter your full name" : null} className="sm:col-span-2">
                <input id="p-name" className={inputCls} value={draft.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" />
              </Field>
              <Field label="Roll number" htmlFor="p-roll">
                <input id="p-roll" className={inputCls + " font-mono"} value={draft.rollNo} onChange={(e) => set("rollNo", e.target.value.toUpperCase())} />
              </Field>
              <Field label="Branch" htmlFor="p-branch" className="sm:col-span-2">
                <select id="p-branch" className={selectCls} value={draft.branch} onChange={(e) => set("branch", e.target.value as Branch)}>
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b} - {BRANCH_NAMES[b]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="CGPA" htmlFor="p-cgpa" error={cgpaBad ? "Enter a value from 0 to 10" : null} hint="Out of 10">
                <input
                  id="p-cgpa"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min={0}
                  max={10}
                  className={inputCls + " font-mono"}
                  value={Number.isNaN(draft.cgpa) ? "" : draft.cgpa}
                  onChange={(e) => set("cgpa", e.target.value === "" ? NaN : Number(e.target.value))}
                />
              </Field>
              <Field label="Active backlogs" htmlFor="p-backlogs">
                <input
                  id="p-backlogs"
                  type="number"
                  min={0}
                  max={20}
                  step={1}
                  className={inputCls + " font-mono"}
                  value={draft.backlogs}
                  onChange={(e) => set("backlogs", Math.max(0, Math.round(Number(e.target.value) || 0)))}
                />
              </Field>
              <Field label="Mobile number" htmlFor="p-phone" error={phoneBad ? "Enter a valid 10-digit mobile number" : null}>
                <input
                  id="p-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  className={inputCls + " font-mono"}
                  value={draft.phone}
                  onChange={(e) => set("phone", e.target.value.replace(/\D/g, ""))}
                  placeholder="9876543210"
                />
              </Field>
              <Field label="Email" htmlFor="p-email" hint="Your college email cannot be changed here">
                <input id="p-email" className={inputCls} value={draft.email} disabled readOnly />
              </Field>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="mb-4 font-display text-base font-bold text-ink">About and links</h2>
            <div className="grid gap-4">
              <Field label="About you" htmlFor="p-about" hint={`${draft.about.trim().length} characters. 40 or more counts toward completeness.`}>
                <textarea
                  id="p-about"
                  rows={4}
                  maxLength={400}
                  className={inputCls + " h-auto py-2 leading-6"}
                  value={draft.about}
                  onChange={(e) => set("about", e.target.value)}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="GitHub" htmlFor="p-github">
                  <input id="p-github" className={inputCls} value={draft.github} onChange={(e) => set("github", e.target.value)} placeholder="github.com/yourname" />
                </Field>
                <Field label="LinkedIn" htmlFor="p-linkedin">
                  <input id="p-linkedin" className={inputCls} value={draft.linkedin} onChange={(e) => set("linkedin", e.target.value)} placeholder="linkedin.com/in/yourname" />
                </Field>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="font-display text-base font-bold text-ink">Skills</h2>
            <p className="mb-3 mt-1 text-[13px] text-muted">Type a skill and press Enter. These are matched against the tech stack of each drive.</p>
            <div className="flex flex-wrap gap-1.5">
              {draft.skills.map((s) => (
                <span key={s} className="inline-flex items-center gap-1 rounded-md bg-brand-50 py-1 pl-2.5 pr-1 font-mono text-[12.5px] font-medium text-brand-700">
                  {s}
                  <button
                    type="button"
                    onClick={() => set("skills", draft.skills.filter((x) => x !== s))}
                    aria-label={`Remove ${s}`}
                    className="grid size-5 place-items-center rounded hover:bg-brand-100"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-3">
              <label htmlFor="p-skill" className="sr-only">
                Add a skill
              </label>
              <input
                id="p-skill"
                className={inputCls}
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={onSkillKey}
                onBlur={() => addSkill(skillInput)}
                placeholder="Add a skill, for example Docker"
                maxLength={30}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted">Suggestions</span>
              {SUGGESTED.filter((s) => !draft.skills.some((x) => x.toLowerCase() === s.toLowerCase()))
                .slice(0, 8)
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addSkill(s)}
                    className="rounded-md border border-line-strong px-2 py-0.5 font-mono text-xs text-muted hover:border-brand hover:text-brand-700"
                  >
                    + {s}
                  </button>
                ))}
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="font-display text-base font-bold text-ink">Resume PDF</h2>
            <input
              ref={fileRef}
              id="p-resume"
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => {
                pickResume(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {draft.resume ? (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3">
                <FileUp className="size-5 shrink-0 text-brand" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-ink">{draft.resume.fileName}</p>
                  <p className="font-mono text-xs text-muted">{draft.resume.sizeKb} KB</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                  Replace
                </Button>
                <Button variant="danger" size="sm" onClick={() => set("resume", null)}>
                  <Trash2 className="size-3.5" aria-hidden /> Remove
                </Button>
              </div>
            ) : (
              <label
                htmlFor="p-resume"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  pickResume(e.dataTransfer.files?.[0]);
                }}
                className="mt-3 flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-line-strong bg-surface px-4 py-8 text-center hover:border-brand"
              >
                <FileUp className="mb-2 size-6 text-muted" aria-hidden />
                <span className="text-sm font-semibold text-ink">Choose a PDF or drop it here</span>
                <span className="mt-0.5 text-xs text-muted">PDF only, up to 2 MB</span>
              </label>
            )}
          </Card>
        </div>

        <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <h2 className="mb-2 font-display text-base font-bold text-ink">Live resume preview</h2>
          <ResumePreview p={draft} />
        </div>
      </div>
    </>
  );
}
