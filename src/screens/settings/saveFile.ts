/**
 * Gives the user a file. On a phone this opens the share sheet, where it can be
 * saved to Files. On a laptop it downloads. Returns false if they cancelled.
 */
export async function saveFile(name: string, contents: string): Promise<boolean> {
  const file = new File([contents], name, { type: 'application/json' });
  const isTouch = matchMedia('(pointer: coarse)').matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      // Sharing is not available here after all, so download instead.
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return true;
}
