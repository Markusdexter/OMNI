# Owner-material adoption matrix

**Status:** curated engineering decisions; research is not implementation evidence.  
**Date:** 2026-12-27  
**Base:** `main` at `28cd7ec8fc038b9a9a2023a1fa0629a959a4047e53eafaaac487e3239ddfd8e5`  
**Scope:** owner-uploaded DSP research, hierarchical taxonomy, product ideas, engineering orchestration and the OMNI mixing/mastering roadmap.

This document is a decision filter for the owner-provided text/Markdown corpus. It deliberately does not convert every proposed algorithm, plugin name, model, numeric target or workflow into a product requirement. The canonical runtime contract remains [the production DSP implementation contract](../architecture/production-dsp-implementation-contract.md), and the current repository evidence/roadmap remains in the related research PRs. This matrix is supplementary and does not supersede either.

## 1. Material reviewed and retrieval boundary

| Material | Where found | How to use it |
|---|---|---|
| `Distill Most important.txt` (large, approximately 1.96 MB) | User's ChatGPT Library | Broad technical idea/reference corpus. It contains useful DSP concepts and project sketches, but also duplicated snippets, mixed provenance, code fragments and claims that require independent verification. |
| `QLEEBO_Project_Context_Dossier_v0.2.0.md` | User's ChatGPT Library | Consolidated interpretation of the wider product and knowledge-system intent. Useful for keeping the iOS audio product separate from the RAG/blueprint support system. |
| `200 HIearchial.txt` | Named by the owner and summarized in the dossier | Six-level taxonomy from physical models to musical semantics. Treat as a useful owner-defined taxonomy inspired by DDSP/MIDI-DDSP, not an official DeepMind standard. |
| `README.md CONTEXT IDEAS` (50,121 bytes) | Repository side branch `KAND1SSDexter-IDEASCONTEXT-1` (also indexed by the long issue-14 branch name) | Read directly from the branch. A 500-workflow catalogue spanning DSP/acoustics, maths/control, ML, verification and product UX. Use it as a search/index of candidate methods, not a feature count, implementation spec or proof of popularity. |
| `MORE CONTEXT VALUEABLE IMPLEMENTS` (16,234 bytes) | Repository side branch `KAND1SSDexter-CONTEXT-2-IDEAS-1` (also indexed by the long issue-20 branch name) | Read directly from the branch. Contains useful workflow/ownership principles mixed with hard-coded DSP-chain, latency, watermark, platform-stack, marketplace and autonomy prescriptions that conflict with or exceed current OMNI scope. Retain principles; gate each technical/business prescription independently. |
| Maths/physics and distilled architecture references | Linked from [issue #14](https://github.com/KAND1SSDexter/OMNI/issues/14) | The issue indexes five attachments: algorithm/music DSP notes, maths/physics notes, two distilled architecture references and a “most important” distilled note. Their attachment payloads are not committed in the current `main` tree; this pass does not claim a full independent read of every attachment. |
| Workflow, compliance, kernel, KB and batch blueprint material | Linked from [issue #20](https://github.com/KAND1SSDexter/OMNI/issues/20) | Treat as process and knowledge-management proposals. The issue indexes workflow, compliance, directive, core-kernel, KB-rules, bootstrap and batch-blueprint documents plus a large HTML prototype. They are not runtime DSP specifications. |
| `info.md` architecture draft (13,648 bytes) | User's ChatGPT Library; read end-to-end | Useful high-level separation of real-time processing and background analysis, but the included JUCE code is non-production and must not be copied as-is. See the source audit below. |
| `batch_122_files.blueprint.md` (~7.78 MB) and `batch_122_files.min.html` (~7.84 MB) | User's ChatGPT Library; targeted semantic retrieval only | Candidate test catalogue and prototype reference, not an exhaustive read or normative specification. Some embedded summary verdicts contradict their stated acceptance predicates; preserve provenance and re-run source fixtures before adoption. |
| Current normative contract and README | Current `main` | Binding project constraints and current public status; prefer these over conflicting brainstorming. |

**Repository inventory finding:** current `main` is a documentation/archive landing tree containing `README.md`, `docs/architecture/production-dsp-implementation-contract.md`, `forge.zip`, `.github/workflows/pages-live-site-smoke.yml`, and `tests/pages-live-site-smoke.test.mjs`. The two owner text files above are present on separate side branches but are not part of `main`; the Studio app, Atlas prototype, and Mix Lab also remain on review branches. The issue #14/#20 attachments are not automatically equivalent to committed source files. Keep the research sources discoverable and do not delete the archive or unrelated-looking materials until a content/usage/provenance inventory proves they are safe to remove.

## Source-code and blueprint audit (Library material)

### `info.md`: retain concepts, reject the pasted implementation

The 13,648-byte architecture note was read in full. Retain its *intent* to isolate bounded real-time DSP from asynchronous analysis/ML work, and its emphasis on visible spectral/phase telemetry. Reimplement those ideas against the production contract; the example code is not safe to adopt:

- `SpectralRepairEngine::setParameters` contains the malformed declaration `const double mudGainDb = -6.0f, deMudAmount * 6.0f);`, which does not compile.
- The shown phase aligner prepares and resets Lagrange delay lines but never estimates or applies a delay. Its reported correlation is a zero-lag normalized cross-product; it is not a sub-sample delay estimator or an automatic phase-alignment algorithm.
- The single `makeHighPass(..., 20.0, 0.7071)` biquad is labelled “24dB/octave”. A single second-order section is not a fourth-order 24 dB/octave filter; the cascade/order must match the stated response and be verified by a frequency-response fixture.
- The alleged dynamic resonance/spectral repair stage is a pair of fixed-frequency peaking filters plus a high shelf. No envelope detector, time-frequency analysis, complex mask, transient classification or spectral inpainting is implemented in that snippet.
- The diagram places device-translation monitoring alongside programme processing. Under the runtime contract, monitor translation is a post-reference audition branch and must never feed export.
- The note's claimed sub-2 ms callback budget, universal Float64, and fixed loudness-macro values are aspirations/presets, not measured cross-platform requirements or universal delivery standards. Callback budgets, numeric precision, LUFS targets and true-peak ceilings must be profile/host-specific and measured.

The C++ examples also do not demonstrate safe control/audio-thread parameter publication, immutable parameter snapshots, coefficient crossfades, state migration, latency accounting or sanitizer coverage. The correct action is to keep the design intent and discard/rewrite the unsafe sample code.

### `batch_122` blueprint: useful tests, unreliable embedded verdict summaries

Targeted search of the large markdown/HTML corpus surfaced reusable candidate checks: LR4 complex branch response and phase-coherent flat summation; GCC-PHAT sub-sample delay estimation gated on measured correlation/mono improvement; FFT Parseval and exact-bin tests; biquad centre-frequency and pole-stability checks; calibrated loudness and inter-sample true-peak reference fixtures; LRA as a separate dynamics descriptor; TPDF dither statistics only at final bit-depth reduction; and tempo candidates with half/double-time alternatives and uncalibrated confidence. These should be assigned stable IDs and re-run against pinned fixtures and a named reference implementation before being promoted into CI.

Two explicit contradictions show why the dashboard's PASS/FAIL summaries are not evidence by themselves:
- `KB-FLOW` states the gate is (V(x_{t+1}) < V(x_t)), but the listed measurement `1.4681 -> 1.8387` increases while the row reports PASS.
- `KB-DSP-003` lists `subSide <= -18 dB), but the displayed `-22.5 dB` satisfies that numerical upper bound while the row reports FAIL.

These may be stale values, polarity/absolute-value convention errors or broken verdict wiring; inspect the exact predicate and regenerate the measurements rather than deciding which field is authoritative by intuition. More generally, do not promote embedded rule counts, self-reported test totals or summary verdicts without the executable fixture, threshold, provenance and observed output.

**Adoption outcome:** retain the useful mathematical fixtures and orchestration ideas; adapt catalogues into testable capability definitions; reject copy/paste JUCE code and unsupported perfection/universal-number claims; defer neural/noise-resynthesis and more advanced restoration until reconstruction, artefact, phase/coherence, performance and listening gates are defined.

## 2. Two different hierarchies — keep them separate

### 2.1 Algorithm and representation taxonomy (L0–L5)

The six levels are useful for classifying algorithms, model dependencies and knowledge retrieval. They are not a serial audio route.

| Level | Domain | Retain |
|---|---|---|
| L0 | Physical and analogue modelling | Wave digital filters, waveguides, modal resonators, hysteresis, circuit/tape/transformer models. |
| L1 | Sample-level DSP primitives | Biquads/SOS/SVF, oscillators, delays, interpolation, smoothing, oversampling, denormal and real-time infrastructure. |
| L2 | Time-frequency and spectral processing | STFT/ISTFT, phase-vocoder methods, HPSS, spectral subtraction, noise profiling, de-click, inpainting and convolution. |
| L3 | Perceptual and psychoacoustic processing | BS.1770 loudness, true-peak measurement, masking, Bark/ERB, stereo perception and correlation. |
| L4 | Neural, ML and differentiable DSP | DDSP, learned restoration, source separation, neural amp/reverb models and audio codecs. |
| L5 | Semantic and musical control | Beat/downbeat/tempo/key candidates, instrument/section labels, MIDI, expression, groove and explainable automation proposals. |

An algorithm may have multiple level tags. For example, a neural denoiser may use L2 spectral features and L4 learned inference while its output is assessed with L3 perceptual metrics. L3 metering can observe any stage; it is not automatically an inserted processor after L2.

### 2.2 Runtime signal hierarchy (binding)

The programme graph is a separate, engine-owned, directed acyclic graph. The following typed contexts must not be conflated:

1. **Programme audio:** forward-only audio edges through source/decode, repair, track processing, buses, master and delivery.
2. **Detector/control:** a declared key or programme tap feeds a detector; only a typed control value reaches a downstream parameter. It is not a backward audio edge.
3. **Analysis:** read-only spectrum, phase, loudness, correlation and diagnostic taps. They cannot silently change programme audio.
4. **Monitor:** post-reference device translation, A/B and audition. It never re-enters export.
5. **Offline delivery:** renders an immutable programme parameter/graph snapshot with the same stage order and semantics as the live delivery path, excluding monitor-only nodes.

The Atlas, pink skeleton, notes, AI and meters are consumers/proposers. The engine is the sole routing authority. A user must explicitly commit a validated proposal before it changes processing.

## 3. Adopt / adapt / defer / reject decisions

| Topic from owner materials | Decision | OMNI treatment and required proof |
|---|---|---|
| Strict graph hierarchy and typed edges | **ADOPT — binding** | Preserve the acyclic programme DAG and distinct control, analysis, monitor and offline contexts. Test graph invariants, stale snapshots, invalid edges and live/offline parity. |
| Six-level DSP hierarchy | **ADOPT — taxonomy only** | Use L0–L5 as metadata and retrieval tags, not as the audio routing order or an assumed dependency chain. |
| 24-band dynamic EQ | **ADOPT — native capability** | Keep the canonical native implementation. Validate all bands, linked-stereo detection, parameter transitions, automation, state restore, partition invariance, sanitizer results and real-host behavior. Do not create a second unaligned browser DSP implementation. |
| Pink-noise balancing | **ADOPT — workflow and test tool** | Keep it monitor-only and user-guided. Calibrate RMS and peak; report the actual shaped/scaled signal; never imply a finite calibration window proves all future samples cannot clip. |
| Mid/side processing | **ADOPT — explicit math** | Use one documented transform and normalization consistently. For the orthonormal convention: (M=(L+R)/\sqrt{2}), (S=(L-R)/\sqrt{2}), (L=(M+S)/\sqrt{2}), (R=(M-S)/\sqrt{2}). Test round-trip, energy, dual-mono, side-only, polarity, mono fold and channel isolation. |
| Stereo denoise / coherent repair | **ADAPT — high priority research** | Linked-stereo gain/mask decisions by default. Preserve complex phase and inter-channel coherence; compare shared and independent masks using image/correlation and residual metrics. Never assume subtracting L/R cancels noise unless the noise is demonstrably coherent, aligned and appropriately correlated. |
| STFT spectral repair | **ADOPT — staged offline foundation** | First prove identity reconstruction, impulse alignment, boundary behavior and COLA/NOLA for every window/hop/padding mode. Then add noise-profile estimation, Wiener/spectral attenuation, transient protection, de-click and inpainting as separate algorithms with golden fixtures. |
| Noise resynthesis | **DEFER — research candidate** | Separate coherent programme content from estimated residual/noise; retain phase, stereo image and transient structure. Reconstruct only from a documented model with deterministic seeds and wet/residual audition. Require null/residual, artefact, spectral and listening comparisons. |
| De-hum / de-click / dereverb | **ADAPT — algorithm-specific** | Build separate bounded tools. De-hum needs harmonic confidence; de-click needs transient-local repair; dereverb needs a declared offline/latency/artefact contract. Do not combine them into an opaque “clean audio” button. |
| Kick/bass punch and sidechain | **ADOPT — control-graph feature** | Key selection → band-limited detector → envelope → bounded gain proposal/control. Declare attack/release, lookahead and programme delay/latency. Add kick/bass transient, groove, phase and gain-reduction fixtures. No audio feedback loops. |
| Tempo/key/BPM awareness | **ADOPT — advisory first** | Estimate tempo with half/double-time alternatives and confidence; estimate key with ambiguity and confidence. Preserve manual override and source timing. Do not silently quantize, stretch, retune or phase-rotate. |
| Fully automatic mixing/mastering | **ADAPT — explainable proposals first** | Build the session/track/bus model before automation. Recommendations must include evidence, target region, confidence, expected change, preview, before/after metrics, explicit commit and undo. No silent destructive edits or one-score quality oracle. |
| Analogue/tape/tube/transformer modelling | **DEFER — optional colour** | Require stable physical model, level-matched bypass, aliasing/oversampling, DC/headroom, CPU and target-device tests. Avoid adding colour by default to a “clean” path. |
| LUFS / true peak / delivery loudness | **ADOPT — standards-backed** | Implement integrated/short-term/momentary loudness and oversampled true peak as distinct measurements with pinned standard/configuration. RMS is not LUFS; sample peak is not dBTP. Dither only at final bit-depth reduction. |
| 100 plugin list / 200–300 algorithm catalogues | **ADAPT — capability taxonomy** | Normalize brand/product references into reusable processor capabilities and DSP primitives. Do not implement one module per brand or treat list counts as popularity evidence. Check source/model licenses and attribution before dependency adoption. |
| Obsidian-style Atlas and graph visuals | **ADOPT — read-only engineering workspace** | Stable IDs, layered views, node inspector, search, minimap, keyboard/touch access, local notes, source links, ADR/PR links, snapshot diff and evidence status. Never let a visual graph become an independent route editor. |
| “Health score” and composite quality score | **ADAPT — diagnostic only** | Expose individual calibrated metrics and hard constraints. Do not claim a single unvalidated score measures sound quality or makes mastering decisions safely. |
| Hundreds of specialist agents/checkers | **ADAPT — deterministic workflow** | Keep task decomposition, ownership, leases, independent review, reproducible tests and evidence receipts. Agent/checker counts are not quality evidence. |
| Fixed sub-2 ms callback budget / universal double precision | **REJECT as universal mandate** | Define per-platform callback budget, block size, precision and worst-case execution. Measure on target devices/hosts. Choose float/double per algorithm and numeric error budget. |
| “Perfect phase”, “perfect stereo”, “2027-proof” | **REJECT as engineering claims** | Replace with defined metrics, supported operating conditions, tolerances and explicit evidence level. |
| 500-workflow technique catalogue | **ADAPT — research index** | Retain candidate names such as multiresolution STFT/CQT, COLA/NOLA, Welch PSD, stable filter forms, ADAA/oversampling, IMD, M/S, psychoacoustics, statistical uncertainty and property-based/metamorphic tests. Adopt only when a specific OMNI workflow, mathematical reference, baseline/golden fixture, failure criterion, CPU/memory/latency budget and licence review exist. Do not implement all 500 entries. |
| Context blueprint's audio-thread, contract and ownership rules | **ADOPT — principles, not copied stack** | Keep no allocation/locks/I/O/logging in realtime callbacks, single-responsibility modules, contract-first APIs, append-only IDs/migrations, ADRs for architectural changes, telemetry-only UI, deterministic replay, null/golden tests and explicit latency. Apply them through the current C++20/JUCE/Web Audio architecture rather than importing a second plugin/backend stack. |
| Blueprint's fixed 11-stage DSP chain and `1536 @ 48k` latency | **REJECT as current OMNI specification** | Its stage order differs from the canonical production contract, and the latency is asserted rather than established for the current graph. Any new stage needs an ADR, a measured algorithm-specific latency, a graph position, bypass/null tests and offline/live parity. Do not replace the canonical signal hierarchy. |
| Blueprint's universal 64-bit processing, exact confidence/sample-size thresholds and self-learning autonomy levels | **REJECT as universal gates** | Precision, confidence calibration, sample size and autonomy must be tied to the algorithm, target hardware, dataset and safety risk. The owner L0–L5 taxonomy is not the runtime route or an autonomy hierarchy. Level/permission policy requires a separate approved product contract. |
| Blueprint's STFT watermark, codec-survival claims, Ed25519 ownership ledger and embedded user/track identifiers | **DEFER — unverified/privacy-sensitive** | Require independent robustness experiments, threat model, rights/privacy review, key-management design and consent before any implementation. Do not treat stated MP3/AAC detection rates or fixed payload design as measured facts. |
| Blueprint's fixed Node/Postgres/Redis/Stripe marketplace, pricing, licence tiers and updater stack | **OUT OF CURRENT AUDIO-ENGINE SCOPE** | Preserve as a possible separate product/business backlog only after an explicit product decision. Do not add services, billing, licensing or platform-specific code to OMNI's DSP core by implication. |
| Blueprint's golden-file names and `1e-9` / exact null thresholds | **ADAPT — fixture contract required** | Preserve the principle of golden regression and bypass/null checks. Select fixtures and numerical tolerances per format and processor; floating-point outputs need justified tolerances and complete latency alignment, not an unconditional bit-exact assertion. |

## 4. Stereo cleaning and noise reduction — safe implementation order

The user's interest in stereo maths and “taking out” correlated components is valuable, but subtraction is not a general-purpose denoising solution. The relationship between channels must be measured first.

1. **Inspect and classify:** decode layout, estimate noise-only or user-selected regions, measure inter-channel coherence/correlation, polarity, delay and programme/noise stationarity.
2. **Choose an explicit model:** linked stereo mask, M/S-domain attenuation, coherent common-mode subtraction, or independent channel processing only when justified by the measured source. Record the choice.
3. **Preserve phase:** use complex STFT coefficients or a documented phase-preserving method; avoid magnitude-only edits that reconstruct arbitrary phase.
4. **Reconstruct correctly:** test COLA/NOLA, overlap-add scaling, window/hop, padding, boundaries and exact frame count.
5. **Protect programme:** transient-aware smoothing, gain floor, maximum attenuation, frequency/time smoothing and optional residual audition.
6. **Measure damage as well as reduction:** noise reduction, programme distortion, transient preservation, stereo correlation/image, mono compatibility, loudness change and latency.
7. **Commit reversibly:** render preview, compare level-matched A/B, preserve original, record parameters and permit undo.

A simple (L-R) or M/S operation only cancels a component under specific phase, alignment and correlation conditions. Independent channel denoisers can destabilize the stereo image; linked decisions are the safe default, not an absolute law for every material.

## 5. Mixing, kick/bass and automatic assistance

A useful kick/bass system should be a typed control graph, not an audio loop:

```text
KICK / KEY SOURCE
    -> optional detector filter
    -> envelope follower
    -> bounded gain-reduction control
    -> BASS PROCESSOR (downstream target)

BASS PROGRAMME AUDIO
    -> its own programme chain
    -> bus sum
```

Required controls and evidence:
- Key source selection and detector band.
- Peak/RMS or hybrid detector semantics.
- Attack, release, knee, ratio/range and maximum reduction.
- Optional lookahead with matching programme delay.
- Sample/block alignment and host partition invariance.
- Kick/bass timing, transient and groove test fixtures.
- Gain-reduction telemetry that describes the actual processor state.

Automatic mixing should progress through explicit stages:
1. Session model and track-role proposals.
2. Analysis (level, clipping, spectral masking, phase/correlation, tempo/key confidence).
3. Reversible gain/pan/EQ/dynamics suggestions.
4. Level-matched preview and predicted/observed metrics.
5. User commit and undo.
6. Master delivery validation with a complete render receipt.

Do not force a “good” mix by normalizing every stem, synthesizing bass harmonics, applying arbitrary low cuts or maximizing one health score.

## 6. Obsidian-inspired workspace: useful upgrades

Keep the existing Atlas direction and extend it with engineering value rather than decorative complexity:

- **Layer switcher:** Programme, Track/Bus, Control/Sidechain, Analysis/Monitor, Offline/Delivery.
- **Evidence-aware node inspector:** implementation state, parameter schema/version, latency, CPU/memory budget, tests, current PASS/FAIL/UNVERIFIED/DEFERRED and source links.
- **Snapshot compare:** graph generation, parameter diff, stage-order diff and export-receipt comparison.
- **Provenance backlinks:** node ↔ algorithm ↔ ADR ↔ source commit ↔ PR ↔ test fixture ↔ render receipt.
- **Research vault:** local-first notes with stable IDs, versioned JSON backup/import, safe merge and size/schema validation.
- **Search and navigation:** full-text/tag filters, minimap, zoom/fit, keyboard spatial navigation, mobile touch and reduced-motion behavior.
- **Diagnostics mode:** route reachability, cycle/typed-edge violations, stale graph generations, parameter handoff/overflow, latency path and missing evidence.
- **Visual semantics:** programme, control, analysis, monitor and offline are visually distinct and remain consistent across all views.

A graph must never imply an unimplemented stage is active. Planned modules belong in a separate roadmap layer.

## 7. Engineering evidence and adoption gates

Every adopted algorithm or product capability gets a record:

| Required field | Example |
|---|---|
| Canonical ID | `dsp.denoise.stereo-linked.v1` |
| Taxonomy | L2 + L3 (plus L4 if learned inference is used) |
| Runtime context | Offline worker; programme render only after explicit commit |
| Inputs/outputs | Stereo Float32; preserved frame count/layout |
| Mathematical model | Complex STFT + linked Wiener gain mask |
| Dependencies/licence | Exact library/model hash and licence, or clean-room implementation |
| Realtime/latency | Offline only until bounded latency is demonstrated |
| Failure modes | Musical-noise, transient smear, stereo image shift |
| Acceptance | Reconstruction, noise reduction, distortion, phase/image and listening fixtures |
| Evidence | Exact commit, build, fixture, metric, threshold and result |
| Product state | PASS / FAIL / UNVERIFIED / DEFERRED |

Minimum quality gates:
- Preserve failing fixtures and do not weaken thresholds to make CI green.
- Distinguish source-contract, unit, DSP numerical, real-browser, real-host, target-device and listening evidence.
- Use deterministic seeds and immutable input/parameter snapshots for reproducible renders.
- Pin standards, coefficient conventions, sample-rate/channel policy and output format.
- Run sanitizer and partition-invariance tests for native DSP.
- Profile worst-case target-host CPU, callback duration, memory and thermal behavior.
- Keep model inference off the realtime callback until its worst-case behavior is proven.
- Audit third-party source, model weights, training data provenance and redistribution terms.

## 8. Suggested implementation sequence

| Priority | Deliverable | Gate to advance |
|---|---|---|
| P0 | Current app/native graph correctness, DynamicEq24 transitions, export integrity and exact-head CI | Graph invariants, stereo/crossover fixtures, deterministic export evidence, native sanitizer/partition tests |
| P1 | Metering and render receipts | Pinned loudness/true-peak conformance, dither statistics, metadata correctness |
| P1 | STFT/OLA reconstruction core | Unity reconstruction, impulse/boundary tests, exact frame count and COLA/NOLA |
| P1 | Noise profile + linked stereo denoise baseline | Noise reduction vs programme distortion, stereo image and transient tests |
| P1 | De-click/de-hum and residual audition | Region-local repair, false-positive and artefact fixtures |
| P2 | Session, groups, buses and sidechain control graph | State restore, latency, automation and kick/bass timing tests |
| P2 | Tempo/key/track analysis | Confidence calibration, alternatives, manual override and no source mutation |
| P2 | Reversible automatic mix proposals | Explainability, preview, commit, undo and hard safety constraints |
| P3 | Neural restoration / noise resynthesis | Model/licence provenance, offline fallback, deterministic evaluation and listening |
| P3 | Analogue colour models | Level-matched, aliasing, stability, latency and device-budget acceptance |

## 9. Current evidence snapshot (not a release claim)

This snapshot records exact review-branch and workflow evidence observed on 2026-12-27. It is not a release claim and does not imply that stacked work has reached `main`.

### Default branch and public website

- `main` is now at `28cd7ec8fc038b9a9a2023a1fa0629a959a4047e53eafaaac487e3239ddfd8e5`. Its root contains `.github/`, `README.md`, `docs/`, `forge.zip`, and `tests/`; the integrated additions are the Pages live-site smoke workflow and its Chromium test. The browser Studio `index.html`, Signal Atlas prototype, Mix Lab and owner context source files are still not integrated into `main`.
- Public URL: [https://kand1ssdexter.github.io/OMNI/](https://kand1ssdexter.github.io/OMNI/). PR #78 (merged as `28cd7ec8fc038b9a9a2023a1fa0629a959a4047e53eafaaac487e3239ddfd8e5`) adds the permanent live Chromium smoke gate. Its exact-head push [#52150507634](https://github.com/KAND1SSDexter/OMNI/actions/runs/52150507634) and PR [#52150513279](https://github.com/KAND1SSDexter/OMNI/actions/runs/52150513279) checks passed; the post-merge `main` smoke [#52161826452](https://github.com/KAND1SSDexter/OMNI/actions/runs/52161826452) and Pages deployment [#52161824975](https://github.com/KAND1SSDexter/OMNI/actions/runs/52161824975) also passed. The main-branch Chromium log directly observed HTTPS HTTP 200, `text/html; charset=utf-8`, the OMNI documentation title and production-contract identity, no Studio identity collision and zero uncaught browser errors.
- Correct status: **the documentation website is verified and the Studio app is not deployed on `main`**. The successful post-merge Chromium workflow above is the current end-to-end live URL evidence. Do not describe the documentation landing page as the mastering Studio or infer Studio deployment from the Pages workflow success.
- PR #35 and its descendants include Studio/Pages pipeline work, but those are review-stack changes. PR #81 static-asset validation and PR #82 immutable-SHA export-control fallback were integrated into #35, not `main`; the #35 post-integration validation recorded successful push quality #52149920721, push export-control #52149920702, PR export-control #52149925731 and PR audio-runtime #52149925742.

### Synth export: separate evidence tiers

Do not collapse deterministic repeatability, legacy-source parity, fixed-source graph repeatability and human listening into one “fidelity” claim.

1. **Current deterministic PCM24 export — PASS for the tested pinned environment.** PR #65 current exact head is `51aea63dec8886e7280298924b6e3d604e1d72fcaa444e6e991fda8630cab017`. Its eight exact-head PR checks passed: quality #52155821817, Pages package #52155821842, audio runtime #52155821797, Pink Skeleton #52155821795, source fidelity #52155821900, seeded determinism #52155821896, export progress/cancellation #52155821805 and deterministic PCM24 export #52155821811. The push quality #52155817687 and Pink Skeleton #52155817655 checks also passed. Complete PCM24 outputs for `house`, `harsh` and `subtest` are byte-identical across repeats; the duplicate synchronous writer has been removed and the retained encoder is shared with chunked export. This is not a cross-browser/platform bit-identity claim; owner level-matched listening and timbre acceptance remain outstanding.
2. **Legacy-to-deterministic source-pattern parity — PASS for the declared comparison matrix.** PR #76 is integrated into #65. Its corrected equal-event-horizon Chromium comparison covers `house`, `harsh` and `subtest` at 48 and 96 kHz. All six full-arrangement cases pass the original limits: worst absolute spectral-band delta 2.251 dB (6 dB limit), RMS delta 0.0249 dB, peak delta 0.572 dB (3 dB limit), side/mid delta 1.919 dB (5 dB limit), correlation delta 0.00572 (0.15 limit). Earlier 7.24 dB / approximately 13.6 dB low-band reports were caused by comparison-window/event-horizon fixture mismatches; keep those artifacts as pre-fix history, not current product failures. No thresholds were relaxed.
3. **Fixed-source OfflineAudioContext graph repeatability — PASS for the tested fixture.** PR #57 stage diagnostics on head `6920cc374718c77141e153961f6422f7c7e4f7ba609490accc97ade23c4df3da` completed 19/19 probes in run [#52079837403](https://github.com/KAND1SSDexter/OMNI/actions/runs/52079837403). The source/input difference was Float32-scale (maximum about 1.19e-7); the first major expansion appeared at the first DC blocker (maximum about 6.41e-5), followed by downstream differences. This localizes an observation in the old oscillator-generated source path; it does not prove that the DC blocker is generally nondeterministic. PR #60 then used one fixed precomputed 3-second stereo Float32 source at 48 kHz: input, both DC-blocker outputs and full mastering graph were bit-identical, and complete WAV hashes matched in [#52080080926](https://github.com/KAND1SSDexter/OMNI/actions/runs/52080080926).
4. **Historical strict synth equality failure — SUPERSEDED, preserve provenance.** PR #38's old oscillator-source strict PCM24 assertion was carried unchanged into #65 and passes with the deterministic sample-domain source. The old #38 red result and #57 diagnostics describe the earlier oscillator-source path; do not report them as current active product failures, and do not merge the diagnostic-only #38/#57/#60 branches into the app chain.
5. **Human level-matched listening and timbre acceptance — NOT VERIFIED.** Numerical source parity and deterministic bytes do not establish perceptual quality. Owner listening across modes, transitions and relevant monitoring levels remains a release gate.

### Native DSP and benchmark evidence

- PR #15 is the canonical sample-aligned DynamicEq24 implementation on the #6 native core lineage. PR #75 adds sample-counted 20 ms Q/static-gain coefficient transitions; its exact-head Release and ASan/UBSan tests passed. PR #88 adds the previously missing detector-active transition fixture and its exact-head push/PR Release + ASan/UBSan runs [#52151425371](https://github.com/KAND1SSDexter/OMNI/actions/runs/52151425371) and [#52151450017](https://github.com/KAND1SSDexter/OMNI/actions/runs/52151450017) passed. PR #86 separately tests public API validation, side-effect-free rejection and channel-state contracts; its exact-head runs #52151136497 and #52151141199 passed.
- PR #62 exposes the canonical DynamicEq24 through JUCE APVTS/editor controls. Its earlier VST3/Standalone and pluginval strictness-5 workflow passed (#52084655387), but that baseline did not include the new per-band Q/static-gain controls. PR #90 adds append-only per-band Q (0.2–12) and static peaking gain (-18 to +18 dB) host parameters, selected-band editor controls and persisted/automatable state on exact head `82f1772ddf4f61b3372b1580ed0c8805d3afa1887dfebb0a1cd7478edc098f7f`. **The new exact-head PR workflow #52161666635 and push workflow #52161662510 both failed at the official Steinberg validator integration:** JUCE build and pluginval host-like suites passed, and the SDK validator built, but the Linux pluginval integration passed the internal `.so` path where the validator requires the `.vst3` bundle directory (`.so is not a module directory`). Do not call Steinberg conformance passed; the PR owner has been notified with the failure log and a non-invasive option to run pluginval and the official validator as separate gates. The PR remains a draft child of #62. The PR remains a draft child of #62. External sidechain routing and full host/core parity remain unimplemented.
- **PR #83 full-stream benchmark correction — PASS.** Current exact head `7c27338af0de120fd3eed6fabb3a914eb1b9ed2cf64b1c06cdc61621046c0152` adds preallocated left/right output capture; each measured block is copied after its per-block timer stops; the post-loop FNV-1a hash covers every captured stereo sample in order. Reported elapsed processing time is the sum of per-block intervals, excluding capture and hash overhead. Exact-head push [#52155315854](https://github.com/KAND1SSDexter/OMNI/actions/runs/52155315854) and PR [#52155317571](https://github.com/KAND1SSDexter/OMNI/actions/runs/52155317571) workflows both passed on Linux and Windows/MSVC. The matrix covers 40 cases (2 rates × 5 block sizes × 4 workloads) and three repeats. The C++ allocation counter is limited to global `new`, `new[]` and aligned C++ allocation calls within `processBlock()`; it does not observe every possible raw/third-party allocation. Hosted timing and short-run deadline samples remain observational, not workstation or hard-realtime certification. The PR remains a draft stacked on #75.
- Hosted benchmark evidence must not be presented as target workstation performance. Longer representative DAW-host runs and level-matched listening are still required.

### Mix Lab, Atlas and integration branches

- PR #87 adds non-negative sample-quantised track placement to the separate Mix Lab. Current exact head `9b8b9e65e806f46f2bf174b010e42cb5f6b587344356bede826aea9707d78c52`; exact-head timeline/DSP/Chromium run [#52156480820](https://github.com/KAND1SSDexter/OMNI/actions/runs/52156480820) passed 22/22 tests, and import-channel safety run [#52156480836](https://github.com/KAND1SSDexter/OMNI/actions/runs/52156480836) passed. It converts user milliseconds to integer frames, keeps live scheduling in the integer-frame domain until the Web Audio API boundary and derives render end from track offset plus decoded frame count. It is **track placement only**, not plug-in delay compensation, tempo alignment, trimming, beat snapping or time-stretch.
- PR #8 is the Obsidian-inspired pink Signal Atlas prototype. It is a standalone, dependency-free SVG workspace with a read-only projection of the declared programme hierarchy, distinct programme/monitor/analysis edges, accessible node selection, local node notes and search. On current follow-up head `2c4237c0350c6a81329e4aa76bedab0cf33995b09c3ca2082e601fe19aaf8b7f`, the agent added focus-selected-node and connected-neighbourhood actions with accessible upstream/downstream breadcrumbs to address unreadable whole-graph fit at desktop/mobile scales. Exact-head push graph contract #52162221549 and accessibility/touch #52162221585 passed; PR graph contract #52162225276, accessibility/touch #52162225329 and browser runtime #52162225408 also passed. An intermediate-head accessibility push run #52162109683 failed before the follow-up revision; the current exact-head push and PR runs are green. Keep the prototype read-only and pending integration/provenance verification; planned modules must remain separate from the active graph.
- PR #48 is the separate local-first Pink Noise Mix Lab. Its intended role is user-guided rough balance/monitoring, not an automatic fader optimizer or a new mastering route. PR #87's timeline work is stacked on #48.
- PR #50 is a Proposed ADR defining the authoritative graph and realtime boundaries; it is not an accepted main-branch change. PR #61 is an independent documentation branch and should not be overwritten while its owner is active.
- PR #35 remains the browser Studio/export parent branch. PR #65 and other app work are stacked review work; they are not in `main`.

### Evidence discipline

- Keep pre-fix failures and diagnostic artefacts attached and clearly superseded; never erase history to make a status look green.
- Record exact branch/head, base head, workflow run, fixture, metric, threshold and evidence class with every update.
- Separate source-contract, unit, DSP numerical, real-browser, real-host, target-device and listening evidence.
- A green CI run does not establish cross-platform bit identity, all-host realtime safety, target-device performance, DAW compatibility or perceptual quality.
- Never merge a stacked PR before its exact parent head is reviewed and integrated; then sync and rerun the child on the new exact base.

## 10. Decision

**Keep:** strict engine-owned graph hierarchy, six-level algorithm taxonomy, mathematically explicit stereo processing, linked-stereo defaults, sample-aligned DynamicEq24, evidence-gated spectral repair, reversible automation, local-first Atlas, reproducible export and rigorous debug fixtures.

**Adapt:** large algorithm/plugin catalogues into capability primitives; orchestration blueprints into deterministic work ownership and receipts; AI/automatic mixing into explainable, user-approved proposals.

**Defer:** neural denoise/resynthesis, automatic phase correction, multichannel processing, dereverb and analogue models until each has a bounded use case, source/licence provenance and a measurable acceptance suite.

**Reject:** unsupported “perfect”/“2027-proof” claims, arbitrary universal numeric mandates, unverified health scores, implicit channel downmix, monitor-to-export coupling, and any feature that violates the programme/control/analysis/monitor separation.
