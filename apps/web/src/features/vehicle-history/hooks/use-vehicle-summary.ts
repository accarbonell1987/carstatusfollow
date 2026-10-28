'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useBrowserSpeech } from '@/hooks/use-browser-speech';
import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { AssistantSettings, VehicleSummary } from '@/types/entities';

/**
 * "Resumir" and "Escuchar": the assistant's summary of the vehicle's history, and its reading
 * aloud by the shop's voice provider or, without one, by the phone's own voice.
 */
export function useVehicleSummary(vehicleId: string) {
  const { assistant, vehicles } = useDomainServices();
  const [settings, setSettings] = useState<AssistantSettings | null>(null);
  const [summary, setSummary] = useState<VehicleSummary | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const browserSpeech = useBrowserSpeech();

  useEffect(() => {
    let isCurrent = true;
    Promise.all([assistant.getSettings(), vehicles.getSummary(vehicleId)])
      .then(([loadedSettings, loadedSummary]) => {
        if (isCurrent) {
          setSettings(loadedSettings);
          setSummary(loadedSummary);
          setIsLoaded(true);
        }
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      });
    return () => {
      isCurrent = false;
      audioRef.current?.pause();
    };
  }, [assistant, vehicles, vehicleId]);

  const stop = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
    browserSpeech.stop();
  };

  const summarize = async () => {
    stop();
    setIsSummarizing(true);
    try {
      setSummary(await vehicles.summarize(vehicleId));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSummarizing(false);
    }
  };

  const playFromProvider = async () => {
    setIsLoadingAudio(true);
    try {
      const { url } = await vehicles.getSummaryAudio(vehicleId);
      audioRef.current?.pause();
      const audio = new Audio(url);
      audio.onended = () => {
        setIsPlaying(false);
      };
      audioRef.current = audio;
      await audio.play();
      setIsPlaying(true);
      setSummary((current) => (current ? { ...current, hasAudio: true } : current));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsLoadingAudio(false);
    }
  };

  const listen = () => {
    if (!summary) {
      return;
    }
    if (settings?.speech.isConfigured) {
      void playFromProvider();
      return;
    }
    browserSpeech.speak([summary.text, ...summary.alerts].join(' '));
  };

  const canListen = settings?.speech.isConfigured === true || browserSpeech.isSupported;

  return {
    isLoaded,
    /** Null while it loads. */
    isConfigured: settings?.summary.isConfigured ?? null,
    summary,
    isSummarizing,
    isLoadingAudio,
    isListening: isPlaying || browserSpeech.isSpeaking,
    canListen,
    summarize,
    listen,
    stop,
  };
}
