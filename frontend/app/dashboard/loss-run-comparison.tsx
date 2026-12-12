"use client";

import { useEffect, useState } from "react";

type Version = { id: number; label: string; valuation_date: string | null; uploaded_at: string };
type Claim = { policy_number: string; claim_number: string };
type Comparison = {
  currency: string;
  deltas: { total_incurred: number; total_reserve: number } | null;
  policy_scope_changed: boolean;
  coverage_history_available: boolean;
  valuation_date_change?: { before: string | null; after: string | null } | null;
  current_only_policies: string[];
  prior_only_policies: string[];
  policy_changes: Array<{ policy_number: string; before: Record<string, string>[]; after: Record<string, string>[] }>;
  new_claims: Claim[];
  removed_claims: Claim[];
  changed_claims: Array<{ claim_key: string; changes: Record<string, { before: string | number; after: string | number }> }>;
};

async function fetchVersionData<T>(url: string): Promise<T> {
  const token = sessionStorage.getItem("lossq_tab_token") || localStorage.getItem("lossq_token");
  if (!token) throw new Error("Sign in to view upload history.");
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data.detail === "string" ? data.detail : "Could not load loss run history.");
  }
  return response.json();
}

export default function LossRunComparison({ api, profileId }: { api: string; profileId: number }) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [current, setCurrent] = useState("");
  const [prior, setPrior] = useState("");
  const [result, setResult] = useState<Comparison | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const base = `${api}/loss-intelligence/accounts/${profileId}`;

  useEffect(() => {
    let active = true;
    fetchVersionData<Version[]>(`${base}/loss-run-versions`).then((data) => {
      if (!active) return;
      setVersions(data);
      setCurrent(String(data[0]?.id ?? ""));
      setPrior(String(data[1]?.id ?? ""));
    }).catch((error: Error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [base]);

  async function compare(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setResult(null);
    setError("");
    try {
      const params = new URLSearchParams({ current_id: current, prior_id: prior });
      setResult(await fetchVersionData<Comparison>(`${base}/loss-run-comparison?${params}`));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not compare these uploads.");
    } finally {
      setLoading(false);
    }
  }

  const describeTerms = (terms: Record<string, string>[]) => terms.map((term) =>
    Object.entries(term).filter(([, value]) => value).map(([field, value]) =>
      `${field.replaceAll("_", " ")}: ${value}`).join(", ") || "Details unavailable").join(" / ");

  const money = (value: number) => `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${result?.currency}`;
  return (
    <section className="mb-8 rounded-3xl border border-white/10 bg-slate-950/60 p-5">
      <h3 className="text-xl font-semibold">Compare loss run uploads</h3>
      <p className="mt-2 text-sm text-slate-300">Choose uploads covering the same policies and reporting scope. A claim missing from one upload may still be open.</p>
      {versions === null && !error && <p className="mt-2 text-sm">Loading upload history…</p>}
      {versions && versions.length < 2 && <p className="mt-2 text-sm">Two comparable uploads are needed. History starts with new uploads that have identifiable claim rows and complete amounts.</p>}
      {versions && versions.length >= 2 && (
        <form onSubmit={compare} className="mt-4 flex flex-wrap items-end gap-3">
          {([{ label: "Current upload", value: current, set: setCurrent }, { label: "Prior upload", value: prior, set: setPrior }]).map((field) => (
            <label key={field.label} className="flex min-w-0 max-w-full flex-col gap-1 text-sm">
              {field.label}
              <select value={field.value} disabled={loading} onChange={(event) => { field.set(event.target.value); setResult(null); setError(""); }}
                className="max-w-full rounded-lg border border-white/20 bg-slate-950 px-3 py-2">
                {versions.map((version) => <option key={version.id} value={version.id}>
                  {version.label} · {version.valuation_date || "Valuation date unavailable"} · Upload #{version.id}
                </option>)}
              </select>
            </label>
          ))}
          <button className="btn-primary disabled:opacity-50" disabled={loading || current === prior}>{loading ? "Comparing…" : "Compare"}</button>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-amber-300">{error}</p>}
      {result && (
        <div className="mt-4 space-y-2 text-sm text-slate-300" aria-live="polite">
          {result.policy_scope_changed && <p className="text-amber-300">Policy or coverage scope changed. Review the changes below before comparing account totals.</p>}
          {result.coverage_history_available === false && <p className="text-amber-300">Coverage details are unavailable for an earlier upload. Claim changes are shown below.</p>}
          {result.valuation_date_change && <p>Valuation date: {result.valuation_date_change.before || "Unavailable"} → {result.valuation_date_change.after || "Unavailable"}</p>}
          {result.deltas && <p>Change in total incurred: {money(result.deltas.total_incurred)} · Change in reserves: {money(result.deltas.total_reserve)}</p>}
          {!!result.current_only_policies?.length && <p>Policies in current upload only: {result.current_only_policies.join(", ")}</p>}
          {!!result.prior_only_policies?.length && <p>Policies in prior upload only: {result.prior_only_policies.join(", ")}</p>}
          {result.policy_changes?.map((policy) => (
            <div key={policy.policy_number}>
              <p className="font-medium">Policy {policy.policy_number} · Coverage or terms changed</p>
              <p>Prior: {describeTerms(policy.before)}</p>
              <p>Current: {describeTerms(policy.after)}</p>
            </div>
          ))}
          <p>{result.new_claims.length} current only · {result.removed_claims.length} prior only · {result.changed_claims.length} changed</p>
          <ul className="list-inside list-disc space-y-1">
            {result.new_claims.map((claim) => <li key={`current-${claim.policy_number}-${claim.claim_number}`}>Current only · {claim.policy_number} / {claim.claim_number}</li>)}
            {result.removed_claims.map((claim) => <li key={`prior-${claim.policy_number}-${claim.claim_number}`}>Prior only · {claim.policy_number} / {claim.claim_number}</li>)}
            {result.changed_claims.map((claim) => <li key={claim.claim_key}>
              {claim.claim_key.replace("|", " / ")} · {Object.entries(claim.changes).map(([field, change]) => `${field.replaceAll("_", " ")}: ${change.before === "" ? "Unavailable" : change.before} → ${change.after === "" ? "Unavailable" : change.after}`).join(" · ")}
            </li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
