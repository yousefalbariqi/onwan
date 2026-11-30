// Saves a generated image (data URL). iOS Safari ignores <a download> on data
// URLs, so where the share sheet takes files we hand it the image there
// ("Save Image" puts it in Photos); elsewhere a blob link downloads it.
export async function saveImage(dataUrl: string, fileName: string): Promise<void> {
  const blob = await (await fetch(dataUrl)).blob();
  const file = new File([blob], fileName, { type: blob.type || 'image/png' });
  const touch = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (error) { if ((error as Error)?.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
