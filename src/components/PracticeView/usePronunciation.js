import { useCallback, useEffect, useRef, useState } from 'react';
import { apiJson } from '../../lib/vocabulary.js';

const idle = { recording: false, checking: false, result: null, error: '' };

// Records one word and asks the API how clearly it was recognised. `reset` drops anything in flight.
export function usePronunciation(onResult) {
  const [state, setState] = useState(idle);
  const recorderRef = useRef(null);
  const attemptRef = useRef(0);

  const reset = useCallback(() => {
    attemptRef.current += 1;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    setState(idle);
  }, []);

  useEffect(() => reset, [reset]);

  const check = async (audio, target, attempt) => {
    setState({ ...idle, checking: true });
    const form = new FormData();
    form.append('audio', audio, audio.type.includes('mp4') ? 'pronunciation.m4a' : 'pronunciation.webm');
    form.append('target', target);
    try {
      const result = await apiJson('/api/pronunciation/check', { method: 'POST', body: form });
      if (attempt !== attemptRef.current) return;
      setState({ ...idle, result });
      onResult(result);
    } catch (error) {
      if (attempt === attemptRef.current) setState({ ...idle, error: error.message || 'Could not check this recording. Please try again.' });
    }
  };

  const start = async (target) => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setState({ ...idle, error: 'Audio recording is not supported in this browser. Try the latest version of Chrome.' });
      return;
    }
    const attempt = attemptRef.current + 1;
    attemptRef.current = attempt;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (attempt !== attemptRef.current) { release(); return; }
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        release();
        if (attempt !== attemptRef.current) return;
        recorderRef.current = null;
        const audio = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (audio.size) void check(audio, target, attempt);
        else setState({ ...idle, error: 'No audio was captured. Please try recording again.' });
      };
      recorder.start();
      setState({ ...idle, recording: true });
    } catch (error) {
      setState({ ...idle, error: error.name === 'NotAllowedError'
        ? 'Allow microphone access in your browser, then try again.'
        : 'Could not start the microphone. Check that it is connected and try again.' });
    }
  };

  const stop = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  };

  return { ...state, start, stop, reset };
}
