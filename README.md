Must-do (fixes the short-export bug):

Replace exportWavFile entirely (my version uses the real source length instead of duration = (60/bpm)*16)

Add buildOfflineChain + 
scheduleOfflineSynthStep
 inside OmniMasterEngine, before encode24BitWav

Fix the two pattern mismatches in scheduleOfflineSynthStep — chords on step % 16 ∈ {0, 6, 10} (not % 8), and sub-bass also on step % 16 === 15

Should-do (hardening):

try/catch around decodeAudioData and around exportWavFile body

Restart synth when BPM/key change while playing (custom-file mode shouldn't restart)

Reset transMonoGain.channelCount = 2 at the top of applyAllDSPParameters

Seed the hi-hat noise PRNG in scheduleOfflineSynthStep (deterministic exports)

navigator.clipboard.writeText with execCommand fallback on copy

Test after applying:

Load a ~60 s file → EXPORT MASTER → toast should say Exported 60.0s WAV (~20 MB), not 7.5 s

Synth mode → EXPORT MASTER → ~30 s arrangement

A/B the exported file against live playback — should sound identical now (mono-bass, 300 Hz / 3.5 kHz repair, warmth, air, ceiling all in the offline chain)

One thing I want back: after you paste it into the repo and it deploys, send me the new exportWavFile as it landed — if the GitHub merge mangled anything or the agents who worked in parallel changed the surrounding code, I want to see the actual shipped version before calling it done. And if the export is still short after the fix, add one line inside exportWavFile right after startRendering():

js
console.log('[export]', renderedBuffer.length, renderedBuffer.sampleRate, renderedBuffer.duration);
That tells us in one console line whether the render is the right length or the encoder is dropping samples — no more guessing.

"apply the exportWavFile / buildOfflineChain / scheduleOfflineSynthStep changes from the attached conversation."
