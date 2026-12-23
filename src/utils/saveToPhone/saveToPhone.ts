/**
 * Saving a post's pictures and videos from the client cabinet to the client's phone, untouched:
 * the bytes are the files the agency uploaded, fetched as they are.
 *
 * On a phone the system share sheet takes the files (on an iPhone «Зберегти N фото/відео» puts
 * them in Photos, a carousel in one go). Where the browser can't share files, they download.
 */

export interface SaveItem {
  url: string;
  name: string;
}

/** Fetches every file of the post, in order, as File objects with their own names and types. */
export async function fetchFiles(items: SaveItem[]): Promise<File[]> {
  return Promise.all(
    items.map(async (item) => {
      const response = await fetch(item.url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      return new File([blob], item.name, { type: blob.type });
    }),
  );
}

/** True where the browser can hand these files to the share sheet (phones, mostly). */
export function canShareFiles(files: File[]): boolean {
  return typeof navigator !== "undefined" && typeof navigator.canShare === "function" && navigator.canShare({ files });
}

export function shareFiles(files: File[]): Promise<void> {
  return navigator.share({ files });
}

/** The fallback for computers: each file downloads with its own name. */
export function downloadFiles(files: File[]): void {
  for (const file of files) {
    const href = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = href;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Give the browser time to start the download before the address goes away.
    setTimeout(() => URL.revokeObjectURL(href), 60_000);
  }
}

/** Copies text; the old selection trick covers browsers without the clipboard API. */
export async function copyText(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) {
    throw new Error("copy failed");
  }
}
