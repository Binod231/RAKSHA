"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { chunk, pickVoice, type VoicePick } from "@/lib/speak";

// One shared "who is speaking" value, so starting one Listen button stops and resets all the others.
let activeId: string | null = null;
const listeners = new Set<() => void>();
const setActive = (id: string | null) => {
  activeId = id;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export type SpeechState = {
  /** false when this browser has no speech at all, or no voice for the language */
  available: boolean;
  /** true when only a stand-in voice (Hindi for Nepali) exists */
  fallback: boolean;
  speaking: boolean;
  toggle: (text: string) => void;
  stop: () => void;
};

export function useSpeech(id: string, lang: "ne" | "en"): SpeechState {
  const [pick, setPick] = useState<VoicePick | null>(null);
  const [supported, setSupported] = useState(true);
  const current = useSyncExternalStore(subscribe, () => activeId, () => null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      // Browser support can only be known after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSupported(false);
      return;
    }
    const synth = window.speechSynthesis;
    // Voices load late on some browsers, so read them again when the list changes.
    const read = () => setPick(pickVoice(synth.getVoices(), lang));
    read();
    synth.addEventListener("voiceschanged", read);
    return () => synth.removeEventListener("voiceschanged", read);
  }, [lang]);

  useEffect(() => () => {
    if (activeId === id) {
      window.speechSynthesis?.cancel();
      setActive(null);
    }
  }, [id]);

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel();
    if (activeId === id) setActive(null);
  }, [id]);

  const toggle = useCallback(
    (text: string) => {
      const synth = window.speechSynthesis;
      if (!synth || !pick?.voice) return;
      if (activeId === id) return stop();
      synth.cancel();
      setActive(id);
      const parts = chunk(text);
      parts.forEach((p, i) => {
        const u = new SpeechSynthesisUtterance(p);
        u.voice = pick.voice;
        u.lang = pick.voice!.lang;
        u.rate = 0.9; // a little slower is easier to follow
        if (i === parts.length - 1) {
          u.onend = () => activeId === id && setActive(null);
        }
        u.onerror = () => activeId === id && setActive(null);
        synth.speak(u);
      });
    },
    [id, pick, stop],
  );

  return {
    available: supported && !!pick?.voice,
    fallback: !!pick?.voice && !pick.exact,
    speaking: current === id,
    toggle,
    stop,
  };
}
