/** Copies text, and says whether that worked. */
export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Browsers leave out the modern way on plain http, such as `pnpm phone` over Wi-Fi.
    return copyFromField(text);
  }
}

/** The way from before that: put the text in a field, select it, and tell the browser to copy. */
function copyFromField(text: string): boolean {
  const before = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  // Otherwise a phone would open its keyboard.
  field.readOnly = true;
  // Out of sight, and where it can't make the page scroll.
  Object.assign(field.style, { position: 'fixed', top: '0', opacity: '0' });

  document.body.append(field);
  field.select();
  const isCopied = document.execCommand('copy');
  field.remove();
  if (before instanceof HTMLElement) before.focus({ preventScroll: true });
  return isCopied;
}
