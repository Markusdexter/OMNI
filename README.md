# OMNI — Hierarchical Mixing & Mastering Engineering

OMNI is an audio-engineering project focused on trustworthy mixing, restoration and mastering workflows across browser-based tooling and native DSP. Its defining principle is a **single, typed signal graph**: audio processing, detector/control routing, read-only analysis and monitor translation are distinct paths with explicit contracts.

> **Project status — 27 December 2026:** active engineering preview. The default branch is an architecture baseline, not a finished DAW, mastering plug-in or production release. The browser studio, Signal Atlas and native processor work are being validated on review branches and pull requests before integration.

## What is in `main`

The default branch currently contains:

- This project overview.
- The [OMNI Production DSP Implementation Contract](https://github.com/KAND1SSDexter/OMNI/blob/main/docs/architecture/production-dsp-implementation-contract.md), which defines routing invariants, stereo conventions, crossover acceptance criteria, dynamics, export integrity and evidence requirements.
- `forge.zip`, retained as a project archive.

The interactive browser studio is **not yet part of `main`**. The GitHub Pages site currently renders the root README as a documentation landing page; it should not be mistaken for the mastering application. The studio deployment is gated on reviewed app integration and a successful default-branch deployment.

## Signal hierarchy

The canonical delivery graph is one-way:

```text
SOURCE / SESSION / TEMPO
  → DECODE / ALIGNMENT / CLEANUP
  → CORRECTIVE DSP / TRACK DYNAMICS
  → TIMBRE / TRANSIENTS / PAN / WIDTH
  → GROUPS / BUS SUM / MIX BUS
  → MASTER CORRECTION / DYNAMICS
  → TRUE-PEAK CEILING / DELIVERY VALIDATION
  → DITHER / FORMAT ENCODE
  → EXPORT SINK
```

Three distinct side paths preserve that hierarchy:

- **Control / detector:** a key or sidechain may observe a source and control a downstream parameter. It does not carry programme audio or create a feedback route.
- **Analysis:** meters, spectra, phase views and other taps are read-only. They never become hidden gain, normalization or routing authorities.
- **Monitor:** device translation and audition A/B operate after a post-mix reference tap. They never alter export samples or re-enter the delivery graph.

The visual Signal Atlas is a read-only projection of the engine-owned graph, not a second editable routing system. Any automatic or AI-assisted change must remain a reversible parameter proposal and require an explicit user commit.

See the [production DSP contract](https://github.com/KAND1SSDexter/OMNI/blob/main/docs/architecture/production-dsp-implementation-contract.md) for the full graph and acceptance tests.

## Current implementation boundaries

The following distinctions are release-critical:

| Area | Current boundary |
|---|---|
| Browser mastering studio | Under review; not shipped on `main`. |
| Full-source export | Implemented on review branches with frame-count and format checks; longer-duration memory behavior, DAW import and listening still require validation. |
| Synth export repeatability | Arrangement generation is seeded, but repeated `OfflineAudioContext` renders have shown sample differences before WAV encoding. Bit-exact repeat-render determinism is **not established**. |
| Dynamic EQ | A native 24-band processor is under development and validation; it is not an integrated browser 24-band EQ. |
| Loudness and peaks | RMS and sample-peak displays are not certified integrated LUFS or oversampled dBTP measurements. |
| Restoration | Production denoise, de-click, de-hum, dereverb and noise resynthesis remain roadmap work pending algorithm-specific tests. |
| Multitrack sidechains | A user-routable kick/bass sidechain system is not yet implemented. |

A feature is not considered production-ready because it compiles, appears in a diagram, passes a source-text assertion or looks convincing in a screenshot. Claims must name the build, fixture, measurement, threshold and test level.

## Evidence states

Engineering status uses four explicit states:

- **PASS** — a named test or measurement completed on an identified build and met its stated threshold.
- **FAIL** — a named test ran and violated its threshold; retain the failing case.
- **UNVERIFIED** — no suitable test or measurement has established the claim.
- **DEFERRED** — deliberately outside the current implementation scope, with a stated condition for reconsideration.

Preserve failing fixtures. Do not relax numerical tolerances or weaken repeatability tests merely to obtain a green workflow.

## Engineering priorities

1. Preserve the acyclic programme-audio graph and context-correct live/offline routing.
2. Keep the live and offline DSP stage order, coefficients and parameter snapshots aligned; prove parity with real browser renders and native reference vectors.
3. Validate stereo behavior, phase, crossover response, detector timing, latency and export container integrity with golden fixtures.
4. Add standards-based integrated loudness, oversampled true peak and final-stage dither only with conformance tests.
5. Introduce restoration and perceptual analysis only with reproducible fixtures, phase/overlap-add checks, latency accounting and measured CPU/memory budgets.
6. Keep knowledge, graph annotations and AI suggestions traceable, read-only by default, reversible and user-approved.

The owner-supplied research catalogues are useful as a technique index, not an implementation checklist. Each adopted technique needs a clear OMNI use case, an owner, acceptance criteria, a dependency/licence review where applicable, and measurable proof.

## Working with the repository

- Read the [Production DSP Implementation Contract](https://github.com/KAND1SSDexter/OMNI/blob/main/docs/architecture/production-dsp-implementation-contract.md) before changing routing or DSP stage order.
- Use isolated branches and pull requests. Stacked PRs must be validated against their exact head and base commits; do not merge a child out of order.
- Keep audio-thread work bounded: no allocation, locks, file/network I/O or logging in the real-time processing callback.
- Treat target-machine performance and human listening as separate evidence from virtualized CI benchmarks.
- Check [open pull requests](https://github.com/KAND1SSDexter/OMNI/pulls) and [Actions](https://github.com/KAND1SSDexter/OMNI/actions) for the current review state; this README is a dated status snapshot, not a live CI dashboard.

## Project site

[OMNI on GitHub Pages](https://kand1ssdexter.github.io/OMNI/) currently serves the repository's documentation landing page. The browser mastering studio will appear there only after the reviewed app is integrated into the default branch and the Pages deployment is verified.
