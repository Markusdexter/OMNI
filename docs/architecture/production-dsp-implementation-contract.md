# OMNI Production DSP Implementation Contract

**Status:** target architecture and acceptance specification; not a claim that these capabilities are already implemented.

This contract defines the engineering invariants for future mixing, restoration, and mastering work. The Web Audio graph (or a future native DSP engine) is the runtime authority. UI diagrams, meters, notes, AI suggestions, and monitoring emulations are clients of that graph; they must never become hidden audio-routing authorities.

## 1. Directed signal hierarchy

The delivery graph is one-way. Each stage receives audio only from an upstream stage. Control/detector connections are read-only and cannot create an audio feedback path.

```text
SESSION / CLOCK / TEMPO MAP
  |
  +-- TRACK 1 SOURCE -> DECODE -> POLARITY / ALIGNMENT -> CLEANUP
  |       -> CORRECTIVE EQ -> TRACK DYNAMICS <- KEY / SIDECHAIN DETECTOR
  |       -> TIMBRE / TRANSIENTS -> PAN / WIDTH ----------------------+
  |                                                                  |
  +-- TRACK N SOURCE -> ... ------------------------------------------+--> GROUP / BUS SUM
                                                                     |
                                  READ-ONLY METERS / SPECTRAL TAPS <--+
                                                                     |
                    GROUP EQ / DYNAMICS / SIDECHAIN / SUM
                                      |
                                  MIX BUS
                                      |
                      MASTER CORRECTION / DYNAMICS
                                      |
                          TRUE-PEAK CEILING / LIMITER
                                      |
                         LOUDNESS + DELIVERY VALIDATION
                                      |
                             DITHER / FORMAT ENCODE
                                      |
                                  EXPORT SINK

POST-MIX REFERENCE TAP -> MONITOR TRANSLATION -> OUTPUT DEVICE
                         (never re-enters export)

PROJECT NOTES / GRAPH / AI RECOMMENDATIONS -> PARAMETER PROPOSALS
                                              (explicit user commit only)
```

### Non-negotiable routing rules

1. **No backwards edges.** A downstream audio node cannot feed an earlier stage. A sidechain detector may read an upstream or external key signal, but only its control output may touch a gain parameter.
2. **Taps are read-only.** Analysis nodes cannot feed the programme path, write parameters automatically, or silently normalize the source.
3. **Monitor is not delivery.** Laptop, earbuds, car, club, mono, room, and other translation profiles live after a monitor/reference tap. Their response must not affect export samples.
4. **Audition bypass is not export bypass.** A/B bypass changes only the live audition route. A master export always uses the explicit delivery graph and export settings.
5. **One source of truth.** The interactive pink/Obsidian-style graph is rendered from the actual route/config model. It must not maintain a second editable graph that can disagree with audio connections.
6. **No implicit double processing.** Parallel paths, sends, oversampling, dither, and bus summing must be explicit, named, metered, and tested.
7. **Deterministic state.** An export records source identity, sample rate, channel map, tempo/key overrides, DSP parameter snapshot, random seed, render version, and output format.

## 2. Stereo maths and mono-maker crossover

### 2.1 Mid/side transform

Use the orthonormal transform so energy is preserved:

```text
M = (L + R) / sqrt(2)
S = (L - R) / sqrt(2)

L = (M + S) / sqrt(2)
R = (M - S) / sqrt(2)
```

The inverse must use the same normalization and sign convention. A common half-sum/half-difference convention is also valid, but its gain factor must be explicit and consistent throughout encode, processing, and decode. Never mix conventions in one graph.

Required vectors:
- Dual mono: L = R -> S = 0.
- Side-only: L = -R -> M = 0.
- Left-only and right-only impulses.
- Equal-amplitude quadrature and decorrelated stereo.
- Polarity inversion on one channel and on both channels.

Every M/S control must declare whether it operates on M, S, or both. Width is not a substitute for phase coherence. Keep linked-stereo processing as the safe default.

### 2.2 Correct complementary crossover

The current single-section LP2 + HP2 topology with both branches at Q = 0.707 is not a complementary Linkwitz–Riley crossover. For a dual-mono signal, the branch transfer functions are:

```text
H_LP2(s) = wc^2 / (s^2 + sqrt(2) wc s + wc^2)
H_HP2(s) = s^2   / (s^2 + sqrt(2) wc s + wc^2)
```

Their direct sum is not constant. At s = j wc, the numerator of H_LP2 + H_HP2 is zero, so the two branches cancel at the corner when summed with the same polarity.

A valid fourth-order Linkwitz–Riley split can be built by cascading two identical second-order Butterworth sections per branch:

```text
H_LR4_LP(s) = H_LP2(s)^2
H_LR4_HP(s) = H_HP2(s)^2
```

At the crossover, both branches are -6.02 dB and phase-aligned; their complex sum is flat in the ideal design. If a different crossover is selected, derive and measure its complex response rather than selecting a familiar name by appearance.

For the mono-maker:
- Low branch: complementary low-pass -> explicit, documented L/R-to-mono fold.
- High branch: complementary high-pass -> stereo preserved.
- Recombine only after verifying channel gain, latency, phase, and polarity.
- Apply identical topology and parameters in real-time and offline delivery graphs.
- Do not silently change crossover order, Q, polarity, or latency between monitor and export.

**Acceptance:** generated logarithmic sweeps and impulses must prove the complex summed response. Test dual-mono, side-only, mono, decorrelated stereo, source polarity flips, and cutoff at minimum/nominal/maximum supported settings. Target no more than 0.25 dB magnitude ripple from 0.5x to 2x cutoff and no more than 1 degree relative branch phase error at the nominal corner, subject to a tighter double-precision reference test. Also assert that the side-only signal is not accidentally folded into the mono branch.

## 3. 24-band dynamic EQ

A 24-band bank uses logarithmic center frequencies:

```text
f[i] = fMin * (fMax / fMin)^(i / (N - 1)), i = 0..N-1
N = 24
```

Recommended initial coverage is 20 Hz to 20 kHz, with Nyquist-aware limits for lower sample rates. Each band requires:
- center frequency, Q/bandwidth, static gain, and enabled state;
- threshold, ratio, knee, maximum boost/cut range, attack, and release;
- detector source (self, external sidechain, M, S, or linked stereo);
- per-band gain-reduction telemetry and resettable peak hold;
- stable smoothing for all parameter changes.

### Detector and gain law

Use a band-limited detector, not the output of the final EQ curve. For an envelope follower with sample rate fs and time constant tau:

```text
a = exp(-1 / (tau * fs))
env[n] = a * env[n-1] + (1-a) * detector[n]
```

Select attack or release coefficient according to whether the envelope is rising or falling. Convert the envelope to dB only after guarding against zero and non-finite values. Apply a documented soft-knee compressor/expander law, then clamp the requested band gain to the configured range. Gain changes must be smoothed to avoid zipper noise and coefficient discontinuities.

### Stereo linking

Default detector energy is linked across L/R (or linked in M/S by explicit choice). Do not run unrelated left and right detectors by default: that can move the stereo image as the two channels receive different time-varying EQ. A per-channel mode may be offered as an advanced, deliberate choice with image-instability warning and correlation meters.

Use AudioWorklet for custom per-sample processing and detector banks; keep allocations out of the render callback, preallocate buffers, smooth controls, guard non-finite state, and benchmark worst-case CPU at supported sample rates and channel counts. The worklet must not block waiting for the UI thread.

## 4. Restoration: denoise, de-click, de-hum, and noise resynthesis

### 4.1 Noise-profile capture

Noise reduction must start with an explicit user-selected noise-only region or a clearly identified adaptive mode. Never silently capture a profile from programme audio. Store the profile with source identity, selected time range, sample rate, channel layout, FFT/window parameters, and version.

### 4.2 STFT processing contract

Use a defined analysis/synthesis window and hop size with verified overlap-add reconstruction (COLA/NOLA for the chosen window and hop). Support appropriate FFT sizes for the sample rate and time/frequency trade-off. Keep complex phase; never reconstruct by replacing phase with magnitude alone.

A Wiener-style gain may be formed from a priori SNR:

```text
xi[k,n] = estimated programme power / estimated noise power
G[k,n]  = xi[k,n] / (1 + xi[k,n])
```

This is a baseline, not a complete denoiser. Add a configurable gain floor, oversubtraction/attenuation controls, time/frequency smoothing, transient preservation, and musical-noise suppression. Detector and noise estimates must be bounded and finite.

### 4.3 Stereo coherence

For linked stereo denoise, derive a shared attenuation mask from joint channel energy/noise estimates and apply the same real-valued gain to both complex channel spectra at each time-frequency bin. This preserves the instantaneous inter-channel amplitude ratio and phase relationship more faithfully than independent masks.

Offer explicit advanced M/S restoration when needed. M and S masks may differ only when the user chooses the spatial trade-off; report resulting width/correlation changes. Test dual-mono and side-only inputs to ensure the process does not invent centre content or collapse genuine ambience.

### 4.4 Noise resynthesis and residual handling

Keep noise removal distinct from noise resynthesis. A resynthesis feature must declare what it reconstructs (for example, ambience bed, noise residual, harmonic layer, or transient layer), preserve timing, and expose its mix level and seed. If phase is re-generated, maintain real-signal conjugate symmetry and overlap-add continuity. Deterministic mode must produce repeatable output for the same source, settings, and seed. Provide preview, wet/dry, undo, and before/after residual audition.

## 5. Kick/bass sidechain and timbre

### 5.1 Sidechain hierarchy

The key input is a read-only detector path. The programme audio and detector audio must remain distinct:

```text
KICK / KEY TRACK -> DETECTOR FILTER -> ENVELOPE -> DUCKING CONTROL
                                              |
BASS AUDIO -> LOOKAHEAD DELAY -> GAIN STAGE <-+
```

Provide pre/post-fader key selection, detector filtering, attack/release, knee, ratio/range, lookahead, and frequency-dependent or multiband ducking. A lookahead detector must be paired with a corresponding programme delay so control arrives before the transient; compensate/declare latency. Use smoothed gain reduction and prevent clicks or pumping beyond the chosen timing.

### 5.2 Musical timing and punch

- Estimate tempo and beat/bar phase with confidence; allow manual override and tempo maps.
- Align kick events to the musical grid only when the user enables quantization.
- Measure kick/bass timing, phase/correlation, crest factor, and low-frequency energy before proposing changes.
- Avoid blanket polarity inversion or automatic phase rotation. Any change must be previewable and reversible.
- Judge punch by transient preservation, envelope, masking, and level-matched listening—not by a “punch” preset label.

### 5.3 Timbre and analog character

Separate linear tone shaping from nonlinear stages. Include optional saturation/transformer/tape-style models, harmonic excitation, transient shaping, and controlled noise/wow/flutter. Every nonlinear stage must document drive, output compensation, oversampling mode, latency, and aliasing behavior. Provide gain-matched bypass and null/listening tests; analog coloration is a selectable process, not an unavoidable default.

## 6. BPM/key inference and automatic mix

BPM inference should use onset strength plus autocorrelation/tempogram evidence, distinguish half/double-time hypotheses, estimate downbeat/bar phase, and show confidence. Key inference should use chroma/pitch-class evidence over a representative region and display competing candidates/confidence. Both require manual override; neither should silently retune or quantize the source.

Automatic mixing requires a real multitrack session model first:
- immutable source references and decode metadata;
- track roles, gain, pan, polarity, timing/latency, mute/solo, groups, sends, sidechains, automation;
- bus topology and explicit routing;
- versioned parameter snapshots and non-destructive undo.

The engine may propose role-aware gain, pan, EQ, dynamics, sidechain, and master settings. Each proposal must include a reason, expected effect, confidence, preview, and rollback. Never silently overwrite source media or apply hidden loudness normalization. Automatic mastering is a constrained suggestion/render pipeline, not a claim that one target fits every genre or delivery platform.

## 7. Loudness, true peak, and export integrity

- Implement integrated loudness and true-peak measurement to the current ITU-R BS.1770 recommendation, not an RMS approximation or sample-peak proxy. As of December 2026, BS.1770-6 (12/2026) is listed by ITU as the in-force edition; record the exact edition used by the build and update this requirement when ITU revises it.
- Store momentary/short-term/integrated loudness as different metrics. State measurement standard/version and channel weighting.
- True-peak measurement requires the specified oversampling/interpolation procedure; a sample-peak clipper alone does not guarantee inter-sample compliance.
- Limiter ceiling, loudness target, and codec/delivery constraints must be separate settings.
- Dither belongs at final bit-depth reduction; select and document TPDF/noise-shaped mode. Dither is not a substitute for clipping prevention.
- Validate RIFF/RF64 limits, sample rate, frame count, bit depth, channel layout, byte rate, alignment, finite samples, and metadata before download.
- Export must not depend on monitor profile, UI analyser state, playback loop, or live bypass.
- Log render duration, frame count, source rate, output rate, channels, DSP snapshot hash, and output byte count.

## 8. Pink signal atlas / Obsidian-style workspace

The pink skeleton should evolve into a live, graph-backed studio map:
- Nodes represent actual source, track, bus, process, detector, tap, monitor, and export objects.
- Edges show audio flow separately from control/sidechain flow.
- Distinguish active, bypassed, monitor-only, read-only, latency-bearing, and offline-only nodes.
- Selecting a node opens its settings, meters, notes, and linked decisions.
- Persistent, searchable session notes link to tracks, graph nodes, parameter snapshots, issue/PR references, and render versions.
- Display CPU/load, latency, gain reduction, spectral history, stereo correlation, phase, and confidence only when measured.
- Respect reduced motion, keyboard navigation, contrast, responsive layouts, and non-color state indicators.
- Graph interaction changes an actual parameter only after an explicit user action; no decorative node may imply a processing stage that is absent from the audio graph.

## 9. Testing and release gates

### Signal fixtures
- Silence, DC offset, impulse, swept sine, broadband noise, correlated stereo, decorrelated stereo, dual-mono, side-only, left-only, right-only, polarity-inverted, clipped, transient-heavy, and low-frequency sine fixtures.
- Sample rates 44.1/48/88.2/96/192 kHz where supported; mono and stereo layouts; short and multi-minute files.
- Extreme but valid values, invalid parameters, empty/corrupt media, and near-limit exports.

### Required automated assertions
1. Crossover complex response, branch phase, sum ripple, and mono/side behaviour.
2. M/S round-trip error and energy preservation within numeric tolerance.
3. Linked denoise preserves relative L/R phase for each processed bin; M/S modes are tested separately.
4. Dynamic EQ gain ranges, envelope timing, stereo-link behavior, and stable transitions.
5. Sidechain control cannot create an audio feedback edge; lookahead latency is compensated or declared.
6. Repeated seeded renders are deterministic where promised.
7. Live and offline topology and parameter mapping agree.
8. Translation monitoring and A/B audition do not change export samples.
9. WAV headers and payload frame counts match the rendered AudioBuffer exactly.
10. No UI claim exceeds the measurements actually computed.

### Manual / release verification
- Browser AudioContext and OfflineAudioContext tests on supported browsers.
- DAW import checks for duration, channel layout, sample rate, and bit depth.
- Level-matched live/offline A/B and null/residual inspection.
- Independent standards-based loudness/true-peak validation.
- CPU, memory, latency, and long-session stability tests.
- Listening review across headphones, nearfields, mono, earbuds, laptop, car, and club translation references.

A passing source-level test suite is necessary but insufficient for release. Production status requires the runtime, response, import, measurement, and listening gates above.

## References

- [ITU-R BS.1770 — Algorithms to measure audio programme loudness and true-peak audio level](https://www.itu.int/rec/R-REC-BS.1770/en). Check and record the edition currently in force at implementation time.
- [W3C Web Audio API](https://www.w3.org/TR/webaudio/).
- [MDN: AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet) — custom processing runs in the audio rendering worklet context; use it for custom render-thread DSP rather than expensive main-thread timer callbacks.
