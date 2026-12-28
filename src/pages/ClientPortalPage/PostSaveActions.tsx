import { useState } from "react";
import { portalMediaUrl, type PortalPost } from "../../api/portal";
import { useLocale } from "../../i18n/useLocale";
import { canShareFiles, copyText, downloadFiles, fetchFiles, shareFiles } from "../../utils/saveToPhone/saveToPhone";
import { saveFiles } from "../../utils/saveFile/saveFile";
import { IS_NATIVE_APP } from "../../config/platform";
import styles from "./ClientPortalPage.module.css";

type SaveState = "idle" | "preparing" | "again" | "done" | "error";

/**
 * «Зберегти на телефон» and «Скопіювати текст» under a post in the client cabinet, for clients
 * who publish themselves. The files are the originals, not the previews.
 *
 * Phones only open the share sheet straight after a tap; fetching a long video can take longer
 * than that allows, so when the sheet is refused the button asks for a second tap, with the files
 * already in hand.
 */
export function PostSaveActions({ post, token }: { post: PortalPost; token: string }) {
  const { t } = useLocale();
  const copy = t.clientPortal.save;
  const [state, setState] = useState<SaveState>("idle");
  const [ready, setReady] = useState<File[] | null>(null);
  const [copied, setCopied] = useState<"idle" | "done" | "error">("idle");

  if (post.media.length === 0 && !post.caption) {
    return null;
  }

  async function hand(files: File[]) {
    // The iPhone app: its own share sheet («Зберегти N фото/відео»), not the web one.
    if (IS_NATIVE_APP) {
      try {
        await saveFiles(files);
        setReady(null);
        setState("done");
      } catch {
        setReady(files);
        setState("error");
      }
      return;
    }
    if (!canShareFiles(files)) {
      downloadFiles(files);
      setState("done");
      return;
    }
    try {
      await shareFiles(files);
      setReady(null);
      setState("done");
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      if (name === "AbortError") {
        // The client closed the sheet: nothing to report, and the files stay ready for another tap.
        setReady(files);
        setState("idle");
      } else if (name === "NotAllowedError") {
        setReady(files);
        setState("again");
      } else {
        setState("error");
      }
    }
  }

  async function save() {
    if (ready) {
      await hand(ready);
      return;
    }
    setState("preparing");
    try {
      const files = await fetchFiles(post.media.map((item) => ({ url: portalMediaUrl(token, item.id), name: item.name })));
      await hand(files);
    } catch {
      setState("error");
    }
  }

  async function copyCaption() {
    try {
      await copyText(post.caption ?? "");
      setCopied("done");
    } catch {
      setCopied("error");
    }
    setTimeout(() => setCopied("idle"), 2500);
  }

  const saveLabel =
    state === "preparing" ? copy.preparing : state === "again" ? copy.again : state === "done" ? copy.done : copy.button;

  return (
    <div className={styles.saveRow}>
      {post.media.length > 0 && (
        <button type="button" className={styles.secondary} onClick={save} disabled={state === "preparing"}>
          {saveLabel}
        </button>
      )}
      {post.caption && (
        <button type="button" className={styles.secondary} onClick={copyCaption}>
          {copied === "done" ? copy.copied : copy.copyText}
        </button>
      )}
      {state === "error" && (
        <p className={styles.saveError} role="alert">
          {copy.error}
        </p>
      )}
      {copied === "error" && (
        <p className={styles.saveError} role="alert">
          {copy.copyError}
        </p>
      )}
    </div>
  );
}
