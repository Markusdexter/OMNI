function encodeWavFull(channels, sampleRate) {
  const numCh = channels.length;
  const numFrames = channels[0].length;        // FULL length
  const bytesPerSample = 3;                    // 24-bit
  const blockAlign = numCh * bytesPerSample;
  const dataSize = numFrames * blockAlign;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);                 // PCM
  view.setUint16(22, numCh, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);   // byte rate
  view.setUint16(32, blockAlign, true);                // block align
  view.setUint16(34, 24, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);          // BYTES, not frames

  let o = 44;
  for (let i = 0; i < numFrames; i++) {        // loops ALL frames
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      let v = Math.round(s * 8388607);
      if (v < 0) v += 0x1000000;
      view.setUint8(o,     v & 0xff);
      view.setUint8(o + 1, (v >> 8) & 0xff);
      view.setUint8(o + 2, (v >> 16) & 0xff);
      o += 3;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}