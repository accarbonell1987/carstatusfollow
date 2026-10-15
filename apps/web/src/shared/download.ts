/** Hands a file the app received to the browser, which saves it with this name. */
export function saveFile(file: Blob, fileName: string): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // The click starts the download synchronously; the URL is no longer needed after it.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}
