const test = require('node:test');
const assert = require('node:assert/strict');
const Music = require('../static/music.js');

const field = {
  nodes: [
    { id: 0, x: .1, y: .1, mass: .5, r: 1 },
    { id: 1, x: .9, y: .9, mass: 2, r: 3 },
    { id: 2, x: .1, y: .9, mass: 1, r: 2 },
    { id: 3, x: .9, y: .1, mass: 2, r: 3 },
    { id: 4, x: 1, y: .5, mass: 1, r: 2 },
  ],
  stars: [{ id: 1 }, { id: 3 }, { id: 0 }, { id: 2 }, { id: 4 }],
};
const score = { bpm: 120, voice: 'glass', scale: 'major', key: 48, route: [0, 1, 0, 2] };
const notes = Music.notes(field, score);

test('the same star repeats the same pitch, positioning and dynamics', () => {
  assert.deepEqual(notes[0], notes[2]);
  assert.ok(notes[0].midi > notes[1].midi);
  assert.ok(notes[0].pan < notes[1].pan);
  assert.ok(notes[0].velocity < notes[1].velocity);
  assert.ok(notes[0].sustain < notes[1].sustain);
  assert.equal(Music.name(69), 'A4');
  for (const scale of ['major', 'minor', 'dorian', 'lydian', 'pentatonic', 'whole']) {
    assert.equal(Music.noteFor({ ...field.nodes[0], y: 0 }, { ...score, scale }).midi, 72);
    assert.equal(Music.noteFor({ ...field.nodes[0], y: 1 }, { ...score, scale }).midi, 48);
  }
});

test('patterns visit each named star once, even with an odd number of stars', () => {
  assert.deepEqual(Music.pattern(field, 'orbit'), [0, 3, 4, 1, 2]);
  assert.deepEqual(Music.pattern(field, 'weave'), [0, 1, 3, 2, 4]);
  assert.deepEqual(Music.pattern(field, 'mass'), [1, 3, 0, 2, 4]);
});

test('share codec accepts intentional repeats and empty drafts, and rejects invalid references', () => {
  for (const route of [[], [0], score.route, Array(24).fill(2)]) {
    const draft = { ...score, route };
    assert.deepEqual(Music.decode(Music.encode(draft), 5), draft);
  }
  for (const text of [
    '120.48.major.glass.5', '0.52.major.harp.2', '120.48.major.glass.-1',
    '120.48.major.bad.1', '120.48.constructor.glass.2', '120.48.major.glass.',
    Music.encode({ ...score, route: Array(25).fill(1) }),
  ]) assert.equal(Music.decode(text, 5), null);
});

test('synthesis produces finite stereo samples, an exact loop length and distinct instruments', () => {
  const voices = ['glass', 'harp', 'halo'];
  const hashes = new Set();
  for (const voice of voices) {
    const pcm = Music.synthesize(notes, score.bpm, voice);
    assert.equal(pcm.left.length, 64000);
    assert.equal(pcm.left.length, pcm.right.length);
    assert.notDeepEqual(pcm.left, pcm.right);
    let peak = 0;
    for (const sample of pcm.left) peak = Math.max(peak, Math.abs(sample));
    assert.ok(peak > .01 && peak < 1);
    hashes.add(pcm.left[600]);
  }
  assert.equal(hashes.size, 3);
  const pcm = Music.synthesize(notes.slice(0, 1), 180, 'halo');
  assert.equal(pcm.left.length, Math.round(pcm.sampleRate / 3));
  assert.deepEqual(pcm, Music.synthesize(notes.slice(0, 1), 180, 'halo'));
});

test('WAV export is interleaved stereo 16-bit PCM', () => {
  const pcm = Music.synthesize(notes, score.bpm, score.voice);
  const bytes = Music.wav(pcm);
  const view = new DataView(bytes.buffer);
  assert.equal(Buffer.from(bytes.subarray(0, 4)).toString(), 'RIFF');
  assert.equal(view.getUint32(4, true), bytes.length - 8);
  assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint32(24, true), pcm.sampleRate);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(view.getUint32(40, true), pcm.left.length * 4);
  assert.equal(view.getInt16(44, true), Math.round(pcm.left[0] * 32767));
  assert.equal(view.getInt16(46, true), Math.round(pcm.right[0] * 32767));
});

test('format 0 MIDI stores tempo, panning, note-on and note-off for each beat', () => {
  const midi = Buffer.from(Music.midi(notes, score.bpm, score.voice));
  assert.equal(midi.subarray(0, 4).toString(), 'MThd');
  assert.equal(midi.readUInt16BE(8), 0);
  assert.equal(midi.readUInt16BE(12), 96);
  assert.equal(midi.readUInt32BE(18), midi.length - 22);
  assert.equal(midi.readUIntBE(26, 3), 500000);
  for (const [i, note] of notes.entries()) {
    const j = 32 + 12 * i;
    assert.deepEqual([...midi.subarray(j, j + 12)], [
      0, 0xb0, 10, Math.round(note.pan * 127),
      0, 0x90, note.midi, note.velocity,
      96, 0x80, note.midi, 0,
    ]);
  }
  assert.deepEqual([...midi.subarray(-4)], [0, 0xff, 0x2f, 0]);
});
