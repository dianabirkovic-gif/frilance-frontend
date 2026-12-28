import type { TDocumentDefinitions } from "pdfmake/interfaces";
import { saveFile } from "./saveFile/saveFile";

/**
 * Renders a pdfmake document and hands it to the person (a download, or the share sheet in the app). pdfmake and its
 * embedded Roboto (the only font in it that covers Cyrillic) weigh well over a
 * megabyte, so they are imported here, on the first export, rather than at the
 * top of a file — the screens that offer an export never pay for them until it
 * is used.
 */
export async function downloadPdf(definition: TDocumentDefinitions, filename: string): Promise<void> {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdfMake.addVirtualFileSystem(vfs);
  // Not pdfmake's own download(): inside the iPhone app a download link does nothing, so the
  // file goes through saveFile (a download on the site, the share sheet in the app).
  const blob = await pdfMake.createPdf(definition).getBlob();
  await saveFile(blob, filename);
}
