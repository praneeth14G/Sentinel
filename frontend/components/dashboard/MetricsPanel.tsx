"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { rise, staggerTight } from "@/components/ui/motion";
import { fetchMetrics, type Metrics } from "@/lib/api";

/**
 * Live system metrics — every value here is really measured, not modelled.
 *
 * Latency is server-side handling time from the API's timing middleware;
 * throughput is derived from real action timestamps; cost and downgrade savings
 * are real token usage priced at Groq's published list rates. Polled directly
 * (the /api/metrics endpoint is cheap and independent of the main feed).
 */

const POLL_MS = 10_000;

function Tile({
  label,
  value,
  format,
  hint,
  accent,
}: {
  label: string;
  value: number;
  format: (n: number) => string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <motion.div
      variants={rise}
      className="flex min-w-0 flex-col gap-1 rounded-lg border border-edge bg-deep/40 px-4 py-3"
    >
      <span className="text-micro uppercase text-muted">{label}</span>
      <span
        className={`font-display text-xl font-semibold tabular-nums ${
          accent ? "text-accent" : "text-ink"
        }`}
      >
        <AnimatedNumber value={value} format={format} />
      </span>
      {hint && <span className="truncate text-micro tabular-nums text-muted/70">{hint}</span>}
    </motion.div>
  );
}

export function MetricsPanel() {
  const [m, setM] = useState<Metrics | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchMetrics()
        .then((data) => alive && (setM(data), setError(false)))
        .catch(() => alive && setError(true));
    load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <section className="rounded-xl border border-edge bg-panel/80 p-5 shadow-panel">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-data font-semibold uppercase tracking-[0.12em] text-ink">
          Live system metrics
        </h2>
        <span className="flex items-center gap-1.5 text-micro uppercase text-muted/70">
          <span className="h-1.5 w-1.5 rounded-full bg-accent breathe" aria-hidden />
          measured, not modelled
        </span>
      </div>

      {error && !m ? (
        <p className="py-4 text-center text-meta text-muted">Metrics unavailable right now.</p>
      ) : !m ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="shimmer h-[4.5rem] rounded-lg" aria-hidden />
          ))}
        </div>
      ) : (
        <motion.div
          variants={staggerTight}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        >
          <Tile
            label="API latency p50"
            value={m.latency_p50_ms}
            format={(n) => `${n.toFixed(0)} ms`}
            hint={`p95 ${m.latency_p95_ms.toFixed(0)} ms · ${m.latency_samples} samples`}
          />
          <Tile
            label="Throughput"
            value={m.actions_per_hour_24h}
            format={(n) => `${n.toFixed(1)}/hr`}
            hint={`peak ${m.peak_actions_per_min}/min · ${m.actions_last_hour} last hr`}
          />
          <Tile
            label="Policy rules"
            value={m.policy_rules}
            format={(n) => Math.round(n).toString()}
            hint={`${m.total_actions} actions total`}
          />
          <Tile
            label="Blocked"
            value={m.blocked_pct_all_time}
            format={(n) => `${n.toFixed(1)}%`}
            hint="all time"
          />
          <Tile
            label="Scoring cost"
            value={m.scoring_cost_usd}
            format={(n) => `$${n.toFixed(4)}`}
            hint="real tokens · list rates"
          />
          <Tile
            label="Downgrade savings"
            value={m.downgrade_savings_usd}
            format={(n) => `$${n.toFixed(4)}`}
            hint={`${m.downgrade_savings_pct.toFixed(1)}% · ${m.downgraded_actions} downgraded`}
            accent
          />
        </motion.div>
      )}

      {m && (
        <p className="mt-3 text-micro leading-relaxed text-muted/60">{m.savings_note}</p>
      )}
    </section>
  );
}
