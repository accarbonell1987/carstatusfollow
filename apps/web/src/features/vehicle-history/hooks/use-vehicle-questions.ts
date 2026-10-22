'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useSpeechDictation } from '@/hooks/use-speech-dictation';
import { appendDictation, getErrorMessage } from '@/shared';
import type { VehicleAnswer } from '@/types/entities';

/** The API's limit on a question. */
export const MAX_QUESTION_LENGTH = 300;

/**
 * "Preguntale al historial": questions typed or dictated, answered by the shop's assistant.
 * The answers stay on screen while the page is open, newest first; nothing is kept.
 */
export function useVehicleQuestions(vehicleId: string) {
  const { vehicles } = useDomainServices();
  const [question, setQuestion] = useState('');
  const [answers, setAnswers] = useState<VehicleAnswer[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const dictation = useSpeechDictation((phrase) => {
    setQuestion((current) => appendDictation(current, phrase).slice(0, MAX_QUESTION_LENGTH));
  });

  const ask = async () => {
    const asked = question.trim();
    if (asked === '') {
      return;
    }
    dictation.stop();
    setIsAsking(true);
    try {
      const answer = await vehicles.ask(vehicleId, asked);
      setAnswers((current) => [answer, ...current]);
      setQuestion('');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsAsking(false);
    }
  };

  return { question, setQuestion, answers, isAsking, ask, dictation };
}
