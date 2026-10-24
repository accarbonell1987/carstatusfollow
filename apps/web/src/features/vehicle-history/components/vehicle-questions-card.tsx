'use client';

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Spinner,
} from '@core/ui';
import { MessageCircleQuestionIcon } from 'lucide-react';
import Link from 'next/link';

import { appendDictation, routes, type DictationControls } from '@/shared';
import { DictationIcon, dictationLabel } from '@/shared/components';
import type { VehicleAnswer } from '@/types/entities';

interface VehicleQuestionsCardProps {
  question: string;
  maxLength: number;
  answers: VehicleAnswer[];
  isAsking: boolean;
  dictation: DictationControls;
  onQuestionChange: (question: string) => void;
  onAsk: () => void;
}

/** "Preguntale al historial": a question about the vehicle, answered with the orders it read. */
export function VehicleQuestionsCard({
  question,
  maxLength,
  answers,
  isAsking,
  dictation,
  onQuestionChange,
  onAsk,
}: VehicleQuestionsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Preguntale al historial</CardTitle>
        <CardDescription>
          Por ejemplo: ¿qué aceite usa?, ¿cuándo se cambió la correa? El asistente responde con lo
          que dicen las órdenes y te dice cuáles.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            onAsk();
          }}
        >
          <Input
            value={
              dictation.interim === '' ? question : appendDictation(question, dictation.interim)
            }
            readOnly={dictation.isListening}
            maxLength={maxLength}
            disabled={isAsking}
            placeholder="Escribí o dictá tu pregunta"
            aria-label="Pregunta"
            onChange={(event) => {
              onQuestionChange(event.target.value);
            }}
          />
          <div className="flex gap-2">
            {dictation.isSupported ? (
              <Button
                type="button"
                variant={dictation.isListening ? 'secondary' : 'outline'}
                disabled={isAsking || dictation.isTranscribing}
                onClick={dictation.isListening ? dictation.stop : dictation.start}
              >
                <DictationIcon dictation={dictation} />
                {dictationLabel(dictation)}
              </Button>
            ) : null}
            <Button type="submit" disabled={isAsking || question.trim() === ''}>
              {isAsking ? <Spinner /> : <MessageCircleQuestionIcon />}
              {isAsking ? 'Buscando…' : 'Preguntar'}
            </Button>
          </div>
        </form>
        {answers.map((answer, index) => (
          <div
            key={`${String(answers.length - index)}-${answer.question}`}
            className="flex flex-col gap-1 border-t pt-3 text-sm"
          >
            <p className="text-muted-foreground">{answer.question}</p>
            <p className="leading-relaxed">{answer.answer}</p>
            {answer.orders.length ? (
              <p className="text-muted-foreground flex flex-wrap gap-x-3 text-xs">
                Según:
                {answer.orders.map((order) => (
                  <Link key={order.id} href={routes.serviceOrder(order.id)} className="underline">
                    {`Orden #${String(order.number)}`}
                  </Link>
                ))}
              </p>
            ) : null}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
