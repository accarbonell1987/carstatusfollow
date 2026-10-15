'use client';

import { useMemo, useState } from 'react';

import { helpTopics } from '../content';
import { searchHelpTopics } from '../help.types';

/** The help index's filter: the words typed and the topics and sections that hold them. */
export function useHelpSearch() {
  const [search, setSearch] = useState('');
  const results = useMemo(() => searchHelpTopics(helpTopics, search), [search]);
  const isSearching = search.trim() !== '';

  return { search, setSearch, results, isSearching };
}
