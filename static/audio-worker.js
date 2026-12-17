importScripts("/music.js");

self.onmessage = ({ data: { id, notes, bpm, voice } }) => {
  const pcm = Music.synthesize(notes, bpm, voice);
  self.postMessage({ id, pcm }, [pcm.left.buffer, pcm.right.buffer]);
};
