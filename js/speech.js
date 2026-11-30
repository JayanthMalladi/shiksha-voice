/**
 * js/speech.js
 * SpeechRecognition + speechSynthesis wrappers with test hooks.
 *
 * Test hooks (always present, harmless):
 *   window.__sv.simulateTranscript(text) → behaves like a final recognition result
 *   window.__sv.ttsLog → array of spoken chunk strings
 *   ?mute=1 in URL → skip audio but still fire chunk events on a timer
 */

const MUTE = typeof location !== 'undefined' && location.search.includes('mute=1');

export function createSpeechEngine() {
  let recognition = null;
  let synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  let currentUtterance = null;
  let speaking = false;
  let muteInterval = null;
  const listeners = {};
  const ttsLog = [];

  // Expose test hooks
  if (typeof window !== 'undefined') {
    window.__sv = window.__sv || {};
    window.__sv.ttsLog = ttsLog;
    window.__sv.simulateTranscript = (text) => {
      fire('final', { text, confidence: 1.0, alternatives: [] });
      fire('end');
    };
  }

  function on(evt, fn) {
    if (!listeners[evt]) listeners[evt] = [];
    listeners[evt].push(fn);
  }
  function off(evt, fn) {
    if (listeners[evt]) listeners[evt] = listeners[evt].filter(f => f !== fn);
  }
  function fire(evt, data) {
    if (listeners[evt]) listeners[evt].forEach(fn => fn(data));
  }

  // ── Speech Recognition ──
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const hasRecognition = !!SpeechRecognition;

  function startListening({ lang = 'hi-IN', interim = true, continuous = false } = {}) {
    if (!hasRecognition) {
      fire('error', { code: 'not-supported', message: 'SpeechRecognition not available' });
      return;
    }
    if (MUTE) {
      // In mute mode, simulate a short silence then fire end
      setTimeout(() => fire('end'), 500);
      return;
    }

    if (recognition) {
      try { recognition.abort(); } catch (e) {}
    }

    recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.interimResults = interim;
    recognition.continuous = continuous;
    recognition.maxAlternatives = 3;

    recognition.onresult = (event) => {
      let interimText = '';
      let finalText = '';
      const alternatives = [];

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText = result[0].transcript;
          for (let j = 0; j < result.length; j++) {
            alternatives.push(result[j].transcript);
          }
        } else {
          interimText += result[0].transcript;
        }
      }

      if (interimText) fire('interim', { text: interimText });
      if (finalText) {
        fire('final', {
          text: finalText,
          confidence: event.results[0]?.[0]?.confidence ?? 1.0,
          alternatives
        });
      }
    };

    recognition.onerror = (event) => {
      fire('error', { code: event.error, message: event.message });
      if (event.error === 'no-speech' || event.error === 'aborted') {
        fire('end');
      }
    };

    recognition.onend = () => {
      fire('end');
    };

    try {
      recognition.start();
    } catch (e) {
      fire('error', { code: 'start-failed', message: e.message });
    }
  }

  function stopListening() {
    if (recognition) {
      try { recognition.abort(); } catch (e) {}
      recognition = null;
    }
  }

  // ── Speech Synthesis ──
  function getHindiVoice() {
    if (!synth) return null;
    const voices = synth.getVoices();
    // Try to find a Hindi voice
    return voices.find(v => v.lang.startsWith('hi')) ||
           voices.find(v => v.lang.includes('Hindi')) ||
           null; // fallback: use lang attribute only
  }

  // Pre-load voices (async)
  if (synth) {
    synth.onvoiceschanged = () => {};
    synth.getVoices();
  }

  function speak(chunks, { rate = 0.95, onChunkStart, onDone, onError } = {}) {
    if (!chunks || chunks.length === 0) {
      if (onDone) onDone();
      return;
    }

    // Cancel any ongoing speech
    if (muteInterval) { clearInterval(muteInterval); muteInterval = null; }
    if (synth && !MUTE) synth.cancel();
    ttsLog.length = 0;

    if (MUTE) {
      // Simulate speaking with timed chunks
      let i = 0;
      muteInterval = setInterval(() => {
        if (i >= chunks.length) {
          clearInterval(muteInterval);
          muteInterval = null;
          speaking = false;
          if (onDone) onDone();
          return;
        }
        ttsLog.push(chunks[i]);
        if (onChunkStart) onChunkStart(i, chunks[i]);
        i++;
      }, 600);
      speaking = true;
      return { cancel: () => { if (muteInterval) clearInterval(muteInterval); muteInterval = null; speaking = false; } };
    }

    let idx = 0;

    function speakNext() {
      if (idx >= chunks.length) {
        speaking = false;
        if (onDone) onDone();
        return;
      }

      const chunk = chunks[idx];
      currentUtterance = new SpeechSynthesisUtterance(chunk);
      currentUtterance.lang = 'hi-IN';
      currentUtterance.rate = rate;

      const voice = getHindiVoice();
      if (voice) currentUtterance.voice = voice;

      currentUtterance.onstart = () => {
        ttsLog.push(chunk);
        if (onChunkStart) onChunkStart(idx, chunk);
      };

      currentUtterance.onend = () => {
        idx++;
        speakNext();
      };

      currentUtterance.onerror = (e) => {
        if (onError) onError(e);
        idx++;
        speakNext();
      };

      speaking = true;
      synth.speak(currentUtterance);
    }

    speakNext();

    return {
      cancel: () => {
        synth.cancel();
        speaking = false;
        currentUtterance = null;
      }
    };
  }

  function stopSpeaking() {
    synth.cancel();
    speaking = false;
    currentUtterance = null;
  }

  function isSpeaking() {
    return speaking;
  }

  return {
    on, off, fire,
    startListening, stopListening,
    speak, stopSpeaking, isSpeaking,
    get hasRecognition() { return hasRecognition; },
    get hasSynth() { return !!synth; }
  };
}

export default createSpeechEngine;
