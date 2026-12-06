// meridian-entities-enrich
// Enriches entity_master with LEI data and parent relationships via GLEIF public API.
// Dispatcher (see scheduled() below) routes purely on getMinutes() at
// invocation time, not on which cron string fired: mins<50 -> Phase 1 only;
// mins>=50 -> Phase 2 then Phase 3, always together (no separate even-hours
// gate exists in code despite an earlier version of this comment implying
// one — corrected 1 August 2026, MA-AUG-002 cadence decision).
// Phase 1: populate isin_hint for operating entities — D1 only, 0 subrequests
// Phase 2: GLEIF ISIN search for entities with isin_hint but no LEI
// Phase 3: fetch LEI detail + Level 2 parent relationships
// Cron (re-enabled 1 August 2026): crons = ["0 6 * * *", "50 6 * * *"] —
// daily, down from the original 72 invocations/day (*/30 + hourly). See
// wrangler-entities-enrich.toml for the full reasoning.
//
// SAFETY (added MA-AUG-002, July 28 2026 — Ops diagnostic): this Worker previously
// had no write-budget guard and no manual kill switch, unlike its siblings
// (entities-seed.js has checkWriteBudget(); entities-delta.js has checkHold()).
// Both are added below, reading the same shared holdings_pipeline_state keys.

// MA-SEP-010, 27 August 2026: /run previously had zero authentication (Known
// Issue 22.13) — any client that knew this Worker's URL could trigger a live
// production enrichment run. Added a shared-secret header check (see fetch()
// below) gating /run specifically. scheduled() — the Cron Trigger path — is
// a separate entry point that never goes through fetch() at all, so the
// existing cron-triggered invocation is unaffected by design, not by an
// explicit bypass; confirmed by live testing, not assumed (see Sprint Board
// MA-SEP-010). Secret is bound as RUN_AUTH_SECRET via `wrangler secret put
// RUN_AUTH_SECRET --config wrangler-entities-enrich.toml` — never committed,
// never in this file or any .toml. This same deploy also adds GLEIF
// response-status/latency logging to Phase 2/3's existing fetch() calls
// (additive only — no change to dispatch logic, SUBREQUEST_CHECKPOINT, or
// BATCH) so a local LaunchAgent invoking /run at additional times/day
// (App/Corporate Atlas/scripts/entities-enrich-boost-*.sh) can be monitored
// for GLEIF rate-limiting via `wrangler tail` without guessing.

// MA-SEP-001, 16 August 2026: this file previously computed its own inline
// normalized_name (`parentName.toUpperCase().trim().replace(/\s+/g, ' ')`)
// for GLEIF parent (type='holding') inserts — no suffix-stripping, no
// punctuation-stripping at all. A dotted legal name like "Danaher Corp." or
// "Adyen N.V." would keep its punctuation and suffix verbatim in
// normalized_name, guaranteeing a mismatch against any entity_master row for
// the same company seeded via entities-seed.js's normalizeName(). Now
// importing the same shared function entities-figi.js already uses (see that
// file's comment, MA-AUG-001) so all three insert paths agree on one
// normalization scheme.
import { normalizeName } from './entities-seed.js';

const DAILY_CAP = 100000; // account-wide D1 daily write cap (soft), shared across all Workers — replaces the old ENRICH_WRITE_LIMIT, 5 August 2026

// MA-OCT-002b B4 (spec 002 §15, KI 22.14): this Worker never increments writes_today_<date>, so that counter is
// blind to its own and every weekday writer. With analytics = true (Phase 1 only: 0 GLEIF subrequests, room for
// 1 fetch) the check reads the real account total from meridian-ops GET /api/ops/cf/d1-today (OPS_D1_TODAY_URL)
// against the F-5 ceiling (ML-1012-1: analytics lag 25–30 min → 60,000). Any failure falls back to the counter.
// Phase 2+3 keeps the counter: its 4-subrequest margin needs a Data-Identity Lead ruling before another fetch.
// MA-DEC-PREFLIGHT F3 (DAYS.REVIEW Q8): through the service binding OPS → meridian-ops when it is bound. A binding call
// goes straight to the Worker and never meets the edge Access app that OPS.SECURE step E puts on workers.dev, and the
// route has no in-Worker auth (ops-api.js dispatches it outside handleAdmin). OPS_D1_TODAY_URL is used only when OPS
// is not bound (still one fetch, never two). redirect: 'manual' on both paths: an Access 302 (or any 3xx/4xx/5xx, or
// a bad body) reads as "no data", and the caller falls back to the counter (fail closed, as before).
const ANALYTICS_CEILING = 60000;
export const OPS_BINDING_D1_TODAY = 'https://ops/api/ops/cf/d1-today';
export async function analyticsWritesToday(env, fetchImpl = fetch) {
  const bound = !!env.OPS && typeof env.OPS.fetch === 'function';
  if (!bound && !env.OPS_D1_TODAY_URL) return null;
  try {
    const init = { redirect: 'manual', signal: AbortSignal.timeout(2000) };
    const r = bound ? await env.OPS.fetch(OPS_BINDING_D1_TODAY, init) : await fetchImpl(env.OPS_D1_TODAY_URL, init);
    if (!r || !r.ok) return null;
    const d = await r.json();
    return d && d.ok && Number.isInteger(d.rowsWritten) ? d.rowsWritten : null;
  } catch { return null; }
}

async function checkWriteBudget(env, { analytics = false, out = null } = {}) {
  // FIXED MA-AUG-002, July 28 2026: aligned to holdings-pipeline.js's key
  // format (dashes kept) — same bug as entities-seed.js had, fixed there
  // at the same time. See that file's comment for the full explanation.
  //
  // TIGHTENED 5 August 2026 (MA-AUG-004 safety-net audit follow-up): moved
  // from "used >= 60,000" to entities-seed.js's headroom-based pattern —
  // the old form only guaranteed 40,000 of headroom, not a stated safety
  // margin against this Worker's own worst case. Unlike entities-seed.js's
  // well-documented ~61,400-row empirical worst case, this Worker's real
  // per-invocation ceiling hasn't been measured at scale yet (Phase 1 is
  // bounded to 100 rows, Phase 2/3 to 45 GLEIF-bound entities each with a
  // handful of writes apiece — realistically low hundreds of logical rows,
  // nowhere near entities-seed's bulk-insert volume). 5,000 headroom is a
  // reasoned, generously-padded estimate, not an empirically-verified
  // ceiling like entities-seed's 65,000 — revisit once this Worker's real
  // write volume is observed at its first few live cadence runs.
  const REQUIRED_HEADROOM = 5000;
  if (analytics) {
    const used = await analyticsWritesToday(env);
    if (out) out.analyticsUsed = used;   // MA-NOV-EXP.BFS.BUILD: the back-fill reuses this figure (no fetch of its own)
    if (used !== null) {
      const room = ANALYTICS_CEILING - used;
      if (room < REQUIRED_HEADROOM) {
        console.log(`[entities-enrich] Insufficient account headroom (analytics ${used} rows written today; F-5 ceiling ${ANALYTICS_CEILING}, need ${REQUIRED_HEADROOM}). Skipping.`);
        return false;
      }
      return true;
    }
    console.log('[entities-enrich] d1-today unavailable — falling back to the writes_today counter');
  }
  const today = new Date().toISOString().slice(0, 10);
  const key = `writes_today_${today}`;
  const row = await env.DB.prepare(
    `SELECT value FROM holdings_pipeline_state WHERE key = ?`
  ).bind(key).first();
  const writesToday = parseInt(row?.value ?? '0', 10);
  const headroom = DAILY_CAP - writesToday;
  if (headroom < REQUIRED_HEADROOM) {
    console.log(`[entities-enrich] Insufficient write headroom (${headroom} remaining, need ${REQUIRED_HEADROOM}; ${writesToday} used today). Skipping.`);
    return false;
  }
  return true;
}

async function checkHold(env) {
  const row = await env.DB.prepare(
    `SELECT value FROM holdings_pipeline_state WHERE key = 'hold_all_jobs'`
  ).first();
  return row?.value === 'true';
}

// ── Phase 1 — ISIN Population ─────────────────────────────────────────────────

async function runPhase1(env) {
  const BATCH = 100;

  const entities = await env.DB.prepare(`
    SELECT entity_id, name
    FROM entity_enrichment_queue
    WHERE type_hint = 'operating'
      AND (isin_hint IS NULL OR isin_hint = '')
      AND status IN ('pending', 'failed')
      AND (retry_after IS NULL OR retry_after <= CURRENT_TIMESTAMP)
    LIMIT ?
  `).bind(BATCH).all();

  if (!entities.results.length) {
    console.log('[entities-enrich] Phase 1: nothing to populate');
    return { attempted: 0, populated: 0 };
  }

  let populated = 0;
  for (const entity of entities.results) {
    const isinRow = await env.DB.prepare(`
      SELECT isin FROM fund_holdings_monthly
      WHERE UPPER(TRIM(security_name)) = UPPER(TRIM(?))
        AND isin IS NOT NULL AND isin != ''
      LIMIT 1
    `).bind(entity.name).first();

    if (isinRow?.isin) {
      await env.DB.prepare(`
        UPDATE entity_enrichment_queue
        SET isin_hint = ?,
            lookup_method = 'isin',
            status = 'pending',
            retry_after = NULL
        WHERE entity_id = ?
      `).bind(isinRow.isin, entity.entity_id).run();
      populated++;
    }
  }

  console.log(`[entities-enrich] Phase 1: populated ${populated} of ${entities.results.length} entities`);
  return { attempted: entities.results.length, populated };   // MA-OCT-002b B2 (Phase 1 heartbeat)
}

// ── Phase 2 — GLEIF ISIN Search ───────────────────────────────────────────────

async function runPhase2(env) {
  const BATCH = 45;
  const GLEIF_BASE = 'https://api.gleif.org/api/v1';

  const entities = await env.DB.prepare(`
    SELECT eq.entity_id, eq.name, eq.isin_hint, eq.country_hint
    FROM entity_enrichment_queue eq
    JOIN entity_master em ON eq.entity_id = em.entity_id
    WHERE eq.isin_hint IS NOT NULL
      AND eq.isin_hint != ''
      AND em.lei IS NULL
      AND em.type != 'fund'
      AND eq.status = 'pending'
      AND (eq.retry_after IS NULL OR eq.retry_after <= CURRENT_TIMESTAMP)
    LIMIT ?
  `).bind(BATCH).all();

  if (!entities.results.length) {
    console.log('[entities-enrich] Phase 2: nothing to enrich');
    return { matched: 0, subrequests: 0 };
  }

  // MA-SEP-009: same real fetch-count instrumentation as Phase 3 (see that
  // function's comment) — Phase 2 and Phase 3 run in the same invocation
  // when mins>=50, so the dispatcher needs both counts to report a real
  // combined total against the Free-plan 50/invocation ceiling.
  let subrequestCount = 0;
  let matched = 0;
  for (const entity of entities.results) {
    try {
      await env.DB.prepare(
        `UPDATE entity_enrichment_queue SET status = 'in_progress', last_attempt = CURRENT_TIMESTAMP WHERE entity_id = ?`
      ).bind(entity.entity_id).run();

      const url = `${GLEIF_BASE}/lei-records?filter%5Bisin%5D=${entity.isin_hint}&page%5Bsize%5D=5`;
      // MA-SEP-010: status/latency logging only — no change to control flow.
      const gleifStart = Date.now();
      const resp = await fetch(url);
      console.log(`[entities-enrich][gleif] phase2 isin-search status=${resp.status} latency_ms=${Date.now() - gleifStart}`);
      subrequestCount++;

      if (!resp.ok) throw new Error(`GLEIF HTTP ${resp.status}`);

      const data = await resp.json();
      const candidates = data.data ?? [];

      if (candidates.length === 1) {
        const lei = candidates[0].attributes?.lei ?? null;
        const leiStatus = candidates[0].attributes?.entity?.status ?? null;
        const country = candidates[0].attributes?.entity?.legalAddress?.country ?? null;

        if (lei) {
          await env.DB.prepare(`
            UPDATE entity_master
            SET lei = ?, lei_status = ?, country = COALESCE(country, ?), updated_at = CURRENT_TIMESTAMP
            WHERE entity_id = ?
          `).bind(lei, leiStatus, country, entity.entity_id).run();

          await env.DB.prepare(
            `UPDATE entity_enrichment_queue SET status = 'complete', last_attempt = CURRENT_TIMESTAMP WHERE entity_id = ?`
          ).bind(entity.entity_id).run();

          matched++;
        } else {
          throw new Error('LEI field missing in response');
        }
      } else {
        // No match or ambiguous — fail with retry
        await env.DB.prepare(`
          UPDATE entity_enrichment_queue
          SET status = 'failed', retry_after = datetime('now', '+7 days')
          WHERE entity_id = ?
        `).bind(entity.entity_id).run();
      }
    } catch (err) {
      console.error(`[entities-enrich] Phase 2 error on ${entity.name}:`, err.message);
      await env.DB.prepare(`
        UPDATE entity_enrichment_queue
        SET status = 'failed', retry_after = datetime('now', '+1 day')
        WHERE entity_id = ?
      `).bind(entity.entity_id).run();
    }
  }

  console.log(`[entities-enrich] Phase 2: matched ${matched} of ${entities.results.length}, ${subrequestCount} GLEIF subrequests`);
  return { matched, subrequests: subrequestCount };
}

// ── Phase 3 — GLEIF Detail + Parents ─────────────────────────────────────────

async function runPhase3(env) {
  const BATCH = 45;
  const GLEIF_BASE = 'https://api.gleif.org/api/v1';
  // MA-SEP-009: real fetch-count instrumentation. Cloudflare Workers expose
  // no programmatic "subrequests remaining" API — the only way to get a
  // real number for the Free-plan 50/invocation ceiling risk (flagged
  // MA-SEP-003, still open) is to count fetch() calls ourselves. Persisted
  // to holdings_pipeline_state at the end (see bottom of this function) so
  // it's readable after a fire-and-forget /run invocation completes, same
  // pattern entities-delta.js already uses for its own run summary.
  let subrequestCount = 0;

  // MA-SEP-009: in-loop subrequest checkpoint, mirroring the per-item guard
  // pattern already used in holdings-pipeline.js (checks its own running
  // total before starting each new ETF, not just via an outer batch-size
  // constant). Founder decision: BATCH itself stays 45 — this checkpoint is
  // the actual safety mechanism, not the batch size.
  //
  // Threshold reasoning (revised 2026-08-24, raised from the original 40):
  // each entity can cost up to 3 fetches (1 self detail + up to 2
  // relationship-resolve follow-ups, direct-parent and ultimate-parent).
  // The check runs BEFORE starting a new entity, so the last entity allowed
  // to start has subrequestCount <= threshold-1, and can add up to 3 more —
  // true worst-case final count = (threshold - 1) + 3 = threshold + 2.
  // (Correcting an arithmetic slip in this comment's original version,
  // which said "39 + 3 = 43" for threshold=40 — the right answer is 40+2=42;
  // the number actually deployed was still safe, just under-stated by 1.)
  //
  // The original threshold (40, worst-case 42, an 8-subrequest margin) was
  // set deliberately conservative because a checkpoint trip's real-world
  // consequence was unproven. It's since been live-verified as a clean
  // defer-and-requeue with no data loss (hardening test + a follow-up
  // parallel check confirmed a deferred/zero-write entity simply re-matches
  // Phase 3's own WHERE clause next cycle — see Sprint Board MA-SEP-009).
  // With that risk retired, Founder decision: less margin is no longer
  // buying anything worth the throughput cost, so raise toward the
  // worst-case-safe ceiling — but not all the way to it. threshold=48 would
  // be the mathematical max (worst-case exactly 50, zero margin); this
  // session's Step 1 also found real, still-unresolved evidence that this
  // counter can UNDERCOUNT if a fetch() call itself throws (a genuine
  // "Too many subrequests" from the platform, as opposed to an ordinary
  // HTTP error status, doesn't reach the subrequestCount++ line) — a
  // different risk than throughput cost, not addressed by proving defer is
  // safe. 44 keeps a real 4-subrequest margin (worst-case 46) against that
  // specific residual unknown, while recovering nearly all the throughput
  // the original 40 was leaving on the table.
  const SUBREQUEST_CHECKPOINT = 43;   // MA-OCT-002b B2 (spec 002 §12): 44 → 43 reserves the Phase 2+3 end heartbeat; keeps the 4-subrequest margin (MA-SEP-009)
  let deferredCount = 0;

  const entities = await env.DB.prepare(`
    SELECT entity_id, name, lei, type, lei_status
    FROM entity_master
    WHERE lei IS NOT NULL
      AND type != 'fund'
      AND (
        lei_status IS NULL
        OR (
          direct_parent_lei IS NULL
          AND ultimate_parent_lei IS NULL
          AND direct_parent_exception IS NULL
        )
      )
    LIMIT ?
  `).bind(BATCH).all();

  if (!entities.results.length) {
    console.log('[entities-enrich] Phase 3: nothing to detail');
    return { processed: 0, subrequests: 0 };
  }

  for (const entity of entities.results) {
    // MA-SEP-009 checkpoint: stop starting NEW entities once we're at the
    // threshold — remaining entities are simply not touched this
    // invocation, so they stay untouched in entity_master and will match
    // Phase 3's own WHERE clause again next run (queued, not dropped).
    if (subrequestCount >= SUBREQUEST_CHECKPOINT) {
      deferredCount = entities.results.length - (entities.results.indexOf(entity));
      console.log(`[entities-enrich] Phase 3: subrequest checkpoint hit (${subrequestCount}/${SUBREQUEST_CHECKPOINT}) — deferring remaining ${deferredCount} entities to next invocation.`);
      break;
    }

    try {
      // MA-SEP-010: status/latency logging only — no change to control flow.
      const gleifStart = Date.now();
      const resp = await fetch(`${GLEIF_BASE}/lei-records/${entity.lei}`);
      console.log(`[entities-enrich][gleif] phase3 self-detail status=${resp.status} latency_ms=${Date.now() - gleifStart}`);
      subrequestCount++;
      if (!resp.ok) throw new Error(`GLEIF detail HTTP ${resp.status}`);

      const detail = await resp.json();
      const attrs = detail.data?.attributes ?? {};

      if (!entity.lei_status) {
        // Only update Level 1 fields if not already enriched
        //
        // MA-SEP-014 fix (Known Issue 22.24): FIRDS-created rows are seeded
        // with the raw LEI as a placeholder `name` (see firds.js's
        // resolveEntitiesForLeis, "not silently accepted" per its own
        // comment) and nothing downstream ever replaced it. This self-detail
        // response already carries the real GLEIF legal name
        // (attrs.entity.legalName.name — the same field read for
        // parent-name resolution below) — hydrate `name` here too, in the
        // same UPDATE, at no extra fetch cost. Gated so only a genuine
        // placeholder row (name still equals its own lei) is touched; a
        // real, already-correct name is never overwritten.
        const gleifName = attrs.entity?.legalName?.name ?? null;
        const nameIsPlaceholder = entity.name === entity.lei;

        await env.DB.prepare(`
          UPDATE entity_master
          SET lei_status = ?,
              country = COALESCE(country, ?),
              name = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE entity_id = ?
        `).bind(
          attrs.entity?.status ?? 'ACTIVE',
          attrs.entity?.legalAddress?.country ?? null,
          (nameIsPlaceholder && gleifName) ? gleifName : entity.name,
          entity.entity_id
        ).run();
      }

      if (entity.type === 'fund') {
        continue; // funds use fund_manager relationship, not GLEIF parent chain
      }

      // Level 2 parent relationships.
      //
      // MA-SEP-009 FIX (root-caused this session, see Sprint Board MA-SEP-009
      // notes for full live-GLEIF evidence): two compounding bugs made this
      // block unconditionally dead code since it was written.
      //
      // Bug 1: `detail.relationships` reads the WRONG top-level path. GLEIF's
      // real lei-records/{lei} response is a JSON:API resource object — the
      // relationships live at `detail.data.relationships`, not
      // `detail.relationships` (confirmed live: a real response's top-level
      // keys are only [meta, data]). The old code always got `{}` here.
      const relationships = detail.data?.relationships ?? {};
      let directParentWritten = false;
      const directParentRel = relationships['direct-parent'];
      // Bug 1 continued: GLEIF doesn't embed a `meta.exception` string on a
      // "no relationship declared" object either — it provides a
      // `links['reporting-exception']` URL instead (confirmed live). We
      // don't follow that URL for the human-readable reason text — it would
      // cost a subrequest for a field nothing currently displays — a
      // generic marker carries the same information the UI has ever shown.
      const directParentException = (directParentRel && directParentRel.links?.['lei-record'])
        ? null
        : 'NO_LINK_DECLARED';
      for (const [relType, relData] of [
        ['direct-parent', relationships['direct-parent']],
        ['ultimate-parent', relationships['ultimate-parent']]
      ]) {
        // Bug 2: even reading the right path, GLEIF does not embed a
        // resource identifier (`data.id`) on these relationship objects —
        // only a `links['lei-record']` URL to a separate resource that must
        // be fetched (confirmed live against Barclays Bank UK PLC and our
        // own entity_master row for HSBC USA INC, entity_id 3331 — GLEIF's
        // real answer for HSBC USA's direct parent is HSBC NORTH AMERICA
        // HOLDINGS INC., LEI 213800JCL1FHBQK3M654, which the old code could
        // never reach). Following this link returns the parent's FULL
        // lei-record detail in one response — reused below as
        // resolvedParentDetail, so creating a new parent entity costs no
        // *additional* fetch beyond this one (it replaces, not adds to, the
        // old separate "fetch full parent detail" call).
        const relLink = relData?.links?.['lei-record'];
        if (!relLink) continue;

        // MA-SEP-010: status/latency logging only — no change to control flow.
        const relStart = Date.now();
        const relResp = await fetch(relLink);
        console.log(`[entities-enrich][gleif] phase3 ${relType} status=${relResp.status} latency_ms=${Date.now() - relStart}`);
        subrequestCount++;
        if (!relResp.ok) continue;
        const resolvedParentDetail = await relResp.json();
        const parentLei = resolvedParentDetail.data?.id;
        if (!parentLei) continue;

        let parent = await env.DB.prepare(
          `SELECT entity_id, lei, name FROM entity_master WHERE lei = ?`
        ).bind(parentLei).first();

        if (!parent) {
          const parentName = resolvedParentDetail.data?.attributes?.entity?.legalName?.name ?? parentLei;
          const parentNorm = normalizeName(parentName); // MA-SEP-001: was an inline, suffix/punctuation-naive fold
          const parentCountry = resolvedParentDetail.data?.attributes?.entity?.legalAddress?.country ?? null;

          await env.DB.prepare(`
            INSERT INTO entity_master (name, normalized_name, type, lei, lei_status, country)
            VALUES (?, ?, 'holding', ?, 'ACTIVE', ?)
            ON CONFLICT(normalized_name, type) DO UPDATE SET
              lei = excluded.lei,
              updated_at = CURRENT_TIMESTAMP
          `).bind(parentName, parentNorm, parentLei, parentCountry).run();

          parent = await env.DB.prepare(
            `SELECT entity_id, lei, name FROM entity_master WHERE lei = ?`
          ).bind(parentLei).first();
        }

        if (parent) {
          await env.DB.prepare(`
            INSERT INTO entity_relationships
              (parent_entity_id, child_entity_id, relationship_type, source)
            VALUES (?, ?, 'legal_parent', 'gleif')
            ON CONFLICT DO NOTHING
          `).bind(parent.entity_id, entity.entity_id).run();

          // Mirror onto entity_master so the UI can read it directly
          if (relType === 'direct-parent') {
            directParentWritten = true;
            await env.DB.prepare(`
              UPDATE entity_master
              SET direct_parent_lei  = ?,
                  direct_parent_name = ?,
                  updated_at = CURRENT_TIMESTAMP
              WHERE entity_id = ?
            `).bind(parent.lei, parent.name, entity.entity_id).run();
          } else if (relType === 'ultimate-parent') {
            await env.DB.prepare(`
              UPDATE entity_master
              SET ultimate_parent_lei  = ?,
                  ultimate_parent_name = ?,
                  updated_at = CURRENT_TIMESTAMP
              WHERE entity_id = ?
            `).bind(parent.lei, parent.name, entity.entity_id).run();
          }
        }
      }

      // Record GLEIF exception so this entity is not retried endlessly
      if (!directParentWritten && directParentException) {
        await env.DB.prepare(`
          UPDATE entity_master
          SET direct_parent_exception = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE entity_id = ?
        `).bind(directParentException, entity.entity_id).run();
      }

    } catch (err) {
      console.error(`[entities-enrich] Phase 3 error on ${entity.name}:`, err.message);
    }
  }

  const attemptedCount = entities.results.length - deferredCount;
  console.log(`[entities-enrich] Phase 3: selected ${entities.results.length}, attempted ${attemptedCount}, deferred ${deferredCount} (checkpoint), ${subrequestCount} GLEIF subrequests`);

  // MA-SEP-009: persist the real subrequest count so it's readable after a
  // fire-and-forget /run invocation completes (the HTTP response itself
  // returns before this async work finishes — see fetch() handler below).
  // Same holdings_pipeline_state pattern entities-delta.js already uses.
  await env.DB.prepare(`
    INSERT OR REPLACE INTO holdings_pipeline_state (key, value)
    VALUES ('enrich_phase3_last_run_subrequests', ?)
  `).bind(String(subrequestCount)).run();
  await env.DB.prepare(`
    INSERT OR REPLACE INTO holdings_pipeline_state (key, value)
    VALUES ('enrich_phase3_last_run_entities', ?)
  `).bind(String(attemptedCount)).run();
  await env.DB.prepare(`
    INSERT OR REPLACE INTO holdings_pipeline_state (key, value)
    VALUES ('enrich_phase3_last_run_deferred', ?)
  `).bind(String(deferredCount)).run();

  return { processed: attemptedCount, deferred: deferredCount, subrequests: subrequestCount };
}

// MA-SEP-009: combine Phase 2 + Phase 3's real subrequest counts (they run
// together in the same invocation when mins>=50) into one persisted total —
// this is the number that actually matters against the Free-plan
// 50/invocation ceiling, not either phase's count in isolation.
async function persistCombinedSubrequestCount(env, phase2Result, phase3Result) {
  const combined = (phase2Result?.subrequests ?? 0) + (phase3Result?.subrequests ?? 0);
  console.log(`[entities-enrich] Combined Phase 2+3 subrequests this invocation: ${combined} (Phase 2: ${phase2Result?.subrequests ?? 0}, Phase 3: ${phase3Result?.subrequests ?? 0})`);
  await env.DB.prepare(`
    INSERT OR REPLACE INTO holdings_pipeline_state (key, value)
    VALUES ('enrich_combined_last_invocation_subrequests', ?)
  `).bind(String(combined)).run();
  return combined;
}

// ── Cron dispatcher ───────────────────────────────────────────────────────────

import { heartbeat, cronTrigger } from './ops-heartbeat.js';   // MA-OCT-002b B2
import { runExpBackfillStep } from './exp-backfill.js';         // MA-NOV-EXP.BFS.BUILD

export default {
  async scheduled(event, env, ctx) {
    console.log('[entities-enrich] Cron started');
    // MA-OCT-002b B2 (spec 002 §12): phase1 start + end (2 subrequests, 0 GLEIF); phase23 end-only (1, reserved by
    // SUBREQUEST_CHECKPOINT 43). scheduled() only — boost-driven /run calls are never double-reported.
    const isPhase1 = new Date().getMinutes() < 50;
    const hb = heartbeat(env, ctx, { jobId: isPhase1 ? 'cf.meridian-entities-enrich.phase1' : 'cf.meridian-entities-enrich.phase23',
                                     trigger: cronTrigger(event), endOnly: !isPhase1 });
    hb.start();
    if (isPhase1) deadmanPing(env, ctx);   // MA-DEC-OPS.SECURE: before the hold/budget exits, so a hold never silences it

    // MA-NOV-EXP.BFS.BUILD: the exposure back-fill runs in the 06:00 firing only (isPhase1), after Phase 1, isolated
    // (runExpBackfillStep never throws). When Phase 1 stops early it still reports the day as skipped (hold / budget).
    if (await checkHold(env)) {
      console.log('[entities-enrich] hold_all_jobs = true — exiting immediately');
      hb.end('skipped', { detail: { reason: 'hold' } });
      if (isPhase1) await runExpBackfillStep(env, ctx, event, { forced: 'hold' });
      return;
    }
    const budget = {};
    if (!(await checkWriteBudget(env, { analytics: isPhase1, out: budget }))) {
      hb.end('skipped', { detail: { reason: 'budget' } });
      if (isPhase1) await runExpBackfillStep(env, ctx, event, { forced: 'budget' });
      return;
    }

    const mins = new Date().getMinutes();
    const hour = new Date().getHours();

    try {
      if (mins < 50) {
        const p1 = await runPhase1(env);
        hb.end(p1.attempted ? 'success' : 'skipped', p1.attempted
          ? { items_attempted: p1.attempted, items_progressed: p1.populated, detail: { metrics: { isins_populated: p1.populated } } }
          : { detail: { reason: 'empty_input' } });
      } else {
        const phase2Result = await runPhase2(env);
        const phase3Result = await runPhase3(env);
        await persistCombinedSubrequestCount(env, phase2Result, phase3Result);
        hb.end(phase3Result.deferred ? 'partial' : 'success', enrichPhase23Fields(phase2Result, phase3Result));
      }
    } catch (err) { hb.fail(err); throw err; }

    if (isPhase1) await runExpBackfillStep(env, ctx, event, { U: budget.analyticsUsed ?? null });   // MA-NOV-EXP.BFS.BUILD

    console.log('[entities-enrich] Cron complete');
  },

  // NOTE: unlike entities-seed.js's /run handler (which checks the guard inside
  // ctx.waitUntil and always responds ok:true regardless of outcome), this checks
  // synchronously first so the HTTP response honestly reflects whether the run
  // actually executed or was blocked — useful for manual diagnostic testing.
  // Flagging this as a deliberate deviation; worth backporting to entities-seed.js
  // as a fast-follow if you want consistent behavior across both Workers.
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname !== '/run') {
      return new Response('Not found', { status: 404 });
    }

    // MA-SEP-010 (closes Known Issue 22.13): shared-secret header check,
    // checked before hold/budget so an unauthenticated caller learns nothing
    // about either. `!env.RUN_AUTH_SECRET` fails closed if the secret binding
    // is ever missing (misconfigured deploy), rather than two undefined
    // values comparing equal and letting an unauthenticated call through.
    const providedSecret = request.headers.get('X-Enrich-Run-Secret');
    if (!env.RUN_AUTH_SECRET || providedSecret !== env.RUN_AUTH_SECRET) {
      return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (await checkHold(env)) {
      return new Response(JSON.stringify({ ok: false, message: 'hold_all_jobs is active' }), {
        status: 423,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    if (!(await checkWriteBudget(env))) {
      return new Response(JSON.stringify({ ok: false, message: 'Daily write budget reached' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const mins = new Date().getMinutes();
    const hour = new Date().getHours();
    ctx.waitUntil((async () => {
      if (mins < 50) {
        await runPhase1(env);
      } else {
        const phase2Result = await runPhase2(env);
        const phase3Result = await runPhase3(env);
        await persistCombinedSubrequestCount(env, phase2Result, phase3Result);
      }
    })());
    return new Response(JSON.stringify({ ok: true, message: 'Enrichment triggered' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// MA-DEC-OPS.SECURE (C1b D2): the dead-man check on the health-check sweep. ONE fire-and-forget POST from the
// 06:00Z firing to meridian-ops' sweep endpoint with X-Ops-Check: deadman; meridian-ops alone reads ops_job_run and
// raises or clears a `sweep_stale` case. This Worker reads and writes no ops_* table, awaits nothing, never retries
// and ignores the answer (2 s timeout, errors only logged) — it cannot fail or slow the enrichment run. Same
// emitter identity and key as its heartbeats; the URL is OPS_INGEST_URL with /run-event → /sweep (no new var).
// Inert (0 subrequests) when the heartbeats are (missing URL/emitter/key, or OPS_HEARTBEATS_ENABLED="false").
// +1 subrequest on the 06:00 firing (heartbeats 2 + analytics 1 + back-fill 2 today).
// MA-DEC-PREFLIGHT (OPS.SECURE.REVIEW N1): never throws. A synchronous throw (from fetchImpl, AbortSignal.timeout,
// crypto.randomUUID, now() or ctx.waitUntil) is logged and returns false, so it cannot fail the 06:00 enrich run.
export function deadmanPing(env, ctx, { fetchImpl = fetch, now = () => new Date() } = {}) {
  try {
    const on = !!(env.OPS_INGEST_URL && env.OPS_EMITTER && env.OPS_INGEST_KEY) && env.OPS_HEARTBEATS_ENABLED !== 'false';
    const url = on && /\/run-event$/.test(env.OPS_INGEST_URL) ? env.OPS_INGEST_URL.replace(/\/run-event$/, '/sweep') : null;
    if (!url) return false;
    ctx.waitUntil(fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Ops-Check': 'deadman', 'X-Ops-Emitter': env.OPS_EMITTER, 'X-Ops-Ingest-Key': env.OPS_INGEST_KEY },
      body: JSON.stringify({ v: 1, run_id: crypto.randomUUID(), at: now().toISOString() }), signal: AbortSignal.timeout(2000)
    }).then(r => console.log(`[entities-enrich] dead-man check: HTTP ${r.status}`),
            e => console.log(`[entities-enrich] dead-man check: ${(e && e.name) || 'error'}`)).catch(() => {}));
    return true;
  } catch (e) {
    console.log(`[entities-enrich] dead-man check not sent: ${(e && e.name) || 'error'}`);
    return false;
  }
}

// MA-OCT-002b B2: Phase 2+3 end event. GLEIF counters go in detail.metrics (flat integers, ≤ 16 keys).
export function enrichPhase23Fields(p2, p3) {
  const metrics = { phase2_matched: p2?.matched ?? 0, phase2_subrequests: p2?.subrequests ?? 0, phase3_processed: p3?.processed ?? 0,
                    phase3_deferred: p3?.deferred ?? 0, phase3_subrequests: p3?.subrequests ?? 0,
                    subrequests_total: (p2?.subrequests ?? 0) + (p3?.subrequests ?? 0) };
  // No items_attempted / items_progressed: Phase 3 counts attempts, not progress, and 003's E1 (attempted > 0,
  // progressed = 0) must not read "processed" as progress. The Data-Identity Lead fixes the 006 §8.2 key set (§12 sign-off).
  return { detail: { metrics } };
}
