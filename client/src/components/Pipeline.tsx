import { Check, X } from "lucide-react";
import { PIPELINE, STAGE_LABEL, type ApplicationStatus } from "../types";
import { cx } from "./ui";

/**
 * Four-step tracker: Applied, Online Assessment, Technical Interview, Offer Extended.
 * A rejected application shows a red mark on the stage where it stopped.
 */
export function Pipeline({ status, reached }: { status: ApplicationStatus; reached: ApplicationStatus }) {
  const rejected = status === "REJECTED";
  const idx = PIPELINE.indexOf(rejected ? reached : status);
  const offer = status === "OFFER_EXTENDED";

  return (
    <ol className="grid grid-cols-4" aria-label="Application progress">
      {PIPELINE.map((stage, i) => {
        const done = offer ? true : i < idx;
        const stoppedHere = rejected && i === idx;
        const current = !rejected && !offer && i === idx;
        const lineDone = offer ? true : i < idx;

        let node = "border-line-strong bg-card text-faint";
        if (done) node = offer && i === PIPELINE.length - 1 ? "border-ok-700 bg-ok-700 text-white" : "border-brand bg-brand text-white";
        if (current) node = "border-brand bg-card text-brand ring-4 ring-brand-100";
        if (stoppedHere) node = "border-danger bg-danger-50 text-danger-700";

        return (
          <li key={stage} className="relative flex flex-col items-center px-1 text-center" aria-current={current ? "step" : undefined}>
            {i < PIPELINE.length - 1 && (
              <span
                aria-hidden
                className={cx("absolute left-1/2 top-3.5 h-0.5 w-full -translate-y-1/2", lineDone ? (offer ? "bg-ok-700" : "bg-brand") : "bg-line")}
              />
            )}
            <span className={cx("relative z-10 grid size-7 place-items-center rounded-full border-2 text-xs font-bold", node)}>
              {stoppedHere ? <X className="size-3.5" /> : done ? <Check className="size-3.5" /> : current ? <span className="size-2 rounded-full bg-brand" /> : i + 1}
            </span>
            <span
              className={cx(
                "mt-2 text-[11px] leading-4 sm:text-xs",
                current || stoppedHere ? "font-bold text-ink" : done ? "font-semibold text-ink" : "font-medium text-faint",
              )}
            >
              {STAGE_LABEL[stage]}
              {stoppedHere && <span className="block font-semibold text-danger-700">Not selected</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
