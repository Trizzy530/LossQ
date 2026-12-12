"use client";

import Link from "next/link";
import { useState } from "react";

type Evidence = {
  valuation_date: string | null;
  valuation_age_days: number | null;
  policy_periods: Array<{
    policy_number: string | null;
    line: string;
    start: string | null;
    end: string | null;
    valid: boolean;
  }>;
  policy_schedule_gaps: Array<{ line: string; start: string; end: string }>;
  claim_total_mismatches: Array<{
    claim_number: string | null;
    policy_number: string | null;
    paid: number;
    reserved: number;
    incurred: number;
  }>;
};

const number = new Intl.NumberFormat("en", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export default function SubmissionEvidence({ evidence, insured, carrier, policy }: {
  evidence: Evidence;
  insured: string;
  carrier: string;
  policy: string;
}) {
  const [maxAge, setMaxAge] = useState("90");
  const age = evidence.valuation_age_days;
  const threshold = Number(maxAge);
  const thresholdValid = Number.isInteger(threshold) && threshold > 0;
  const valuationStatus = age === null || !evidence.valuation_date
    ? "Confirm the valuation date with the carrier."
    : age < 0
      ? `${evidence.valuation_date} · Future date. Confirm with the carrier.`
      : `${evidence.valuation_date} · ${age} days old${thresholdValid && age > threshold ? " · Request an updated loss run." : ""}`;

  const needsValuation = age === null || !evidence.valuation_date || age < 0 || (thresholdValid && age > threshold);
  const requestNotes = [
    ...(needsValuation ? [`Confirm the loss run valuation date and provide a current report. Recorded valuation date: ${evidence.valuation_date || "unavailable"}.`] : []),
    ...(evidence.policy_periods.length === 0 ? ["Confirm which policy periods need loss runs."] : []),
    ...evidence.policy_periods.filter((term) => !term.valid).map((term) =>
      `Confirm effective and expiration dates for ${term.policy_number || term.line || "the policy"}.`),
    ...evidence.policy_schedule_gaps.map((gap) =>
      `Confirm ${gap.line} coverage from ${gap.start} until ${gap.end} and provide any missing loss history.`),
  ];

  return (
    <div className="mb-8 rounded-3xl border border-white/10 bg-slate-950/60 p-5">
      <h3 className="text-xl font-semibold">What’s missing before submission?</h3>
      {requestNotes.length > 0 && (
        <Link href="/loss-run-requests?source=submission" className="mt-2 inline-block text-sm text-blue-200 underline"
          onClick={() => sessionStorage.setItem("lossq_submission_request_draft", JSON.stringify({
            insured_name: insured,
            carrier_name: carrier,
            policy_number: policy,
            notes: requestNotes.join("\n").slice(0, 4000),
          }))}>
          Draft a loss run request
        </Link>
      )}
      <div className="mt-4">
        <h4 className="font-medium text-blue-200">Account valuation date</h4>
        <p className="text-slate-300">{valuationStatus}</p>
        <label className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-300">
          Maximum report age in days
          <input type="number" min="1" step="1" value={maxAge}
            onChange={(event) => setMaxAge(event.target.value)}
            className="w-24 rounded-lg border border-white/20 bg-slate-950 px-2 py-1 text-white" />
        </label>
      </div>
      <div className="mt-4">
        <h4 className="font-medium text-blue-200">Recorded policy periods</h4>
        <p className="text-sm text-slate-400">Confirm each required period against the carrier’s loss runs. These dates come from the account policy schedule.</p>
        {evidence.policy_periods.length === 0 && <p className="text-slate-300">No policy schedule recorded. Request or confirm the policy periods.</p>}
        <ul className="mt-2 space-y-1 text-sm text-slate-300">
          {evidence.policy_periods.map((term, index) => (
            <li key={index}>
              {term.policy_number || "Unknown policy"} · {term.line || "Unknown line"} · {term.valid ? `${term.start} to ${term.end}` : "Confirm effective and expiration dates."}
            </li>
          ))}
          {evidence.policy_schedule_gaps.map((gap) => (
            <li key={`${gap.line}-${gap.start}`} className="text-amber-300">
              {gap.line} schedule gap from {gap.start} until {gap.end}. Confirm coverage or request the missing loss history.
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4">
        <h4 className="font-medium text-blue-200">Claim totals to review</h4>
        {evidence.claim_total_mismatches.length === 0 ? (
          <p className="text-sm text-slate-300">No differences found among claims with paid, reserve, and incurred amounts recorded.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {evidence.claim_total_mismatches.map((claim, index) => (
              <li key={index}>
                {claim.claim_number || "Unknown claim"} · {claim.policy_number || "Unknown policy"} · Paid {number.format(claim.paid)} + reserved {number.format(claim.reserved)} differs from incurred {number.format(claim.incurred)}. Check the source report.
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
