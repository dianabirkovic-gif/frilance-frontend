import { IS_NATIVE_APP } from "../../config/platform";

/**
 * Hands one or more files to the person: on the site a browser download, in the iPhone app the
 * system share sheet («Зберегти у Файли», «Зберегти N фото», AirDrop, Telegram…). Inside the app
 * a download link does nothing — the web view has no downloads — so every export and «Завантажити»
 * goes through here.
 *
 * The app's half is imported only in the app build (`IS_NATIVE_APP` is a build-time constant), so
 * the site's bundle carries none of Capacitor.
 */
export async function saveFiles(files: File[], dialogTitle?: string): Promise<void> {
  if (files.length === 0) return;
  if (IS_NATIVE_APP) {
    const { shareFilesNatively } = await import("./nativeShare");
    await shareFilesNatively(files, dialogTitle);
    return;
  }
  downloadInBrowser(files);
}

export function saveFile(blob: Blob, filename: string, dialogTitle?: string): Promise<void> {
  return saveFiles([new File([blob], filename, { type: blob.type })], dialogTitle);
}

function downloadInBrowser(files: File[]): void {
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
