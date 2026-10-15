'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { getErrorMessage, saveFile } from '@/shared';

/** Downloads a file the API generates for a record, remembering which one is on its way. */
export function useFileDownload<T extends { id: string }>(
  fetchFile: (item: T) => Promise<Blob>,
  fileNameOf: (item: T) => string
) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const download = async (item: T) => {
    setDownloadingId(item.id);
    try {
      saveFile(await fetchFile(item), fileNameOf(item));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDownloadingId(null);
    }
  };

  return { download, downloadingId };
}
