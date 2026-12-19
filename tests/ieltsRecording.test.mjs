import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoiceRecorder } from '../src/speaking/recording.js';

test('IELTS recording supports a complete speaking simulation beyond the shared60-second default', async () => {
  let time = 0, stopped = 0, result;
  const timers = [];
  const track = { stop() { stopped++; } };
  class Recorder {
    static isTypeSupported() { return true; }
    constructor() { this.mimeType = 'audio/webm'; this.state = 'inactive'; }
    start() { this.state = 'recording'; }
    stop() { this.state = 'inactive'; queueMicrotask(() => { this.ondataavailable?.({ data: new Blob(['speaking simulation']) }); this.onstop?.(); }); }
  }
  const env = {
    navigator: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [track] }) } },
    MediaRecorder: Recorder, Blob, URL: { createObjectURL: () => 'blob:simulation', revokeObjectURL() {} },
    performance: { now: () => time }, setTimeout(fn, ms) { timers.push({ fn, ms }); return timers.length; }, clearTimeout() {},
  };
  const recorder = createVoiceRecorder({ env, maxDurationSeconds: 900, maxBytes: 32 * 1024 * 1024, onRecorded: value => { result = value; } });
  await recorder.start();
  assert.equal(timers.at(-1).ms, 900000);
  time = 720000;
  recorder.stop();
  await Promise.resolve();
  assert.equal(result.duration, 720);
  assert.equal(recorder.getStatus(), 'ready');
  assert.ok(stopped > 0);
  recorder.dispose();
});
