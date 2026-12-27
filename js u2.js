async function renderFull() {
  const oc = new OfflineAudioContext(srcBuffer.numberOfChannels, srcBuffer.length, srcBuffer.sampleRate);
  buildChainInto(oc);              // your existing graph builder
  const rendered = await oc.startRendering();
  return rendered;                 // rendered.length === srcBuffer.length
}