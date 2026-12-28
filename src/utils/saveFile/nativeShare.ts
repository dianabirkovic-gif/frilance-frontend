import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

/** The file's bytes as base64, which is what Capacitor's Filesystem writes. */
async function toBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** A name the phone's file system takes: no slashes, nothing empty. */
function safeName(name: string, index: number): string {
  const cleaned = name.replace(/[/\\:]/g, "-").trim();
  return cleaned || `vedy-${index + 1}`;
}

/**
 * iPhone app only: writes the files into the app's cache (the system clears it when it needs the
 * room) and opens the share sheet with them. Pictures and videos get «Зберегти N фото/відео»,
 * a PDF «Зберегти у Файли»; cancelling the sheet is not an error.
 */
export async function shareFilesNatively(files: File[], dialogTitle?: string): Promise<void> {
  const folder = `share-${Date.now()}`;
  const uris: string[] = [];
  for (const [index, file] of files.entries()) {
    const written = await Filesystem.writeFile({
      path: `${folder}/${safeName(file.name, index)}`,
      data: await toBase64(file),
      directory: Directory.Cache,
      recursive: true,
    });
    uris.push(written.uri);
  }
  try {
    await Share.share({ files: uris, dialogTitle });
  } catch (error) {
    // The person closed the sheet without choosing anything.
    if (error instanceof Error && /cancel/i.test(error.message)) return;
    throw error;
  }
}
