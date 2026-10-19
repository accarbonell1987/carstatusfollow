'use client';

import { LifeBuoyIcon } from 'lucide-react';

import { HelpTopicList } from './components';
import { useHelpSearch } from './hooks';

import { SearchInput } from '@/shared/components';

/** The help center's index: every topic, filtered by what the person types. */
export function HelpPage() {
  const help = useHelpSearch();

  return (
    <div className="container mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <div className="flex items-center gap-3">
        <LifeBuoyIcon className="text-primary h-8 w-8" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Ayuda</h1>
          <p className="text-muted-foreground text-sm">
            Cómo usar el sistema y cómo trabaja el taller, paso a paso.
          </p>
        </div>
      </div>
      <SearchInput
        value={help.search}
        onChange={help.setSearch}
        placeholder="¿Qué necesitás hacer? Ej.: turno, contraseña, QR"
        label="Buscar en la ayuda"
      />
      <HelpTopicList results={help.results} isSearching={help.isSearching} />
    </div>
  );
}
