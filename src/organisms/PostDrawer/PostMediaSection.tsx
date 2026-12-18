import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  deletePostMedia,
  getPostMediaContent,
  MAX_POST_MEDIA,
  uploadPostMedia,
  type PostMedia,
} from "../../api/contentPlan";
import { CREATIVE_ACCEPT, creativeKindOf, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "../../api/targetAds";
import { CloseIcon } from "../../atoms/icons/icons";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import styles from "./PostMediaSection.module.css";

type Loaded = { status: "loading" } | { status: "error" } | { status: "ready"; url: string };

/**
 * The file behind a bearer-protected URL as an object URL. Revoked on unmount,
 * so opening one post after another does not keep every file in memory.
 */
function useMediaObjectUrl(postId: string, mediaId: string, enabled: boolean): Loaded {
  const [state, setState] = useState<Loaded>({ status: "loading" });

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let objectUrl: string | null = null;
    setState({ status: "loading" });
    getPostMediaContent(postId, mediaId)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setState({ status: "ready", url: objectUrl });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [postId, mediaId, enabled]);

  return state;
}

/** An image shows itself; a video waits for a click, so a drawer never pulls 100 MB just by opening. */
function MediaThumb({
  postId,
  media,
  disabled,
  onRemove,
}: {
  postId: string;
  media: PostMedia;
  disabled: boolean;
  onRemove: () => void;
}) {
  const { t } = useLocale();
  const [requested, setRequested] = useState(false);
  const enabled = media.kind === "IMAGE" || requested;
  const loaded = useMediaObjectUrl(postId, media.id, enabled);

  return (
    <li className={styles.item}>
      <div className={styles.preview}>
        {!enabled && (
          <button type="button" className={styles.play} onClick={() => setRequested(true)}>
            {t.postDrawer.media.play}
          </button>
        )}
        {enabled && loaded.status === "loading" && <span>{t.postDrawer.media.loading}</span>}
        {enabled && loaded.status === "error" && <span role="alert">{t.postDrawer.media.loadError}</span>}
        {enabled &&
          loaded.status === "ready" &&
          (media.kind === "IMAGE" ? (
            <img src={loaded.url} alt={media.name} />
          ) : (
            <video src={loaded.url} controls autoPlay aria-label={media.name} />
          ))}
      </div>
      <div className={styles.meta}>
        <span className={styles.name} title={media.name}>
          {media.name}
        </span>
        <button
          type="button"
          className={styles.remove}
          onClick={onRemove}
          disabled={disabled}
          aria-label={interpolate(t.postDrawer.media.removeTemplate, { name: media.name })}
        >
          <CloseIcon />
        </button>
      </div>
    </li>
  );
}

interface PostMediaSectionProps {
  /** Null while creating: files need a post to belong to. */
  postId: string | null;
  initialMedia: PostMedia[];
  /** Called after every upload or removal, so the plan behind the drawer refreshes. */
  onChanged?: () => void;
}

/**
 * Photos and videos on a post. Each file is saved the moment it is picked, not
 * with the form's «Зберегти» — an upload can take a while, and losing it to a
 * closed drawer would be worse than having it saved early.
 */
export function PostMediaSection({ postId, initialMedia, onChanged }: PostMediaSectionProps) {
  const { t } = useLocale();
  const [media, setMedia] = useState<PostMedia[]>(initialMedia);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // A drawer reopened for another post starts from that post's files.
  useEffect(() => {
    setMedia(initialMedia);
    setError(null);
  }, [postId, initialMedia]);

  if (!postId) {
    return (
      <div className={styles.section}>
        <span className={styles.label}>{t.postDrawer.media.label}</span>
        <span className={styles.hint}>{t.postDrawer.media.saveFirst}</span>
      </div>
    );
  }

  const full = media.length >= MAX_POST_MEDIA;

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!postId || files.length === 0) return;
    setError(null);
    setBusy(true);
    let count = media.length;
    let changed = false;
    try {
      for (const file of files) {
        if (count >= MAX_POST_MEDIA) {
          setError(t.postDrawer.media.limitReached);
          break;
        }
        const kind = creativeKindOf(file.name);
        if (!kind) {
          setError(t.postDrawer.media.unsupported);
          continue;
        }
        if (file.size > (kind === "IMAGE" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES)) {
          setError(interpolate(t.postDrawer.media.tooLargeTemplate, { name: file.name }));
          continue;
        }
        try {
          const saved = await uploadPostMedia(postId, file);
          setMedia((current) => [...current, saved]);
          count += 1;
          changed = true;
        } catch (uploadError) {
          setError(apiErrorMessage(uploadError, t));
        }
      }
    } finally {
      setBusy(false);
      if (changed) onChanged?.();
    }
  }

  async function handleRemove(item: PostMedia) {
    if (!postId) return;
    setError(null);
    setBusy(true);
    try {
      await deletePostMedia(postId, item.id);
      setMedia((current) => current.filter((existing) => existing.id !== item.id));
      onChanged?.();
    } catch (removeError) {
      setError(apiErrorMessage(removeError, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.section}>
      <span className={styles.label}>{t.postDrawer.media.label}</span>
      {media.length > 0 && (
        <ul className={styles.grid}>
          {media.map((item) => (
            <MediaThumb
              key={item.id}
              postId={postId}
              media={item}
              disabled={busy}
              onRemove={() => void handleRemove(item)}
            />
          ))}
        </ul>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={CREATIVE_ACCEPT}
        multiple
        hidden
        data-testid="post-media-input"
        onChange={(event) => void handleFiles(event)}
      />
      <button
        type="button"
        className={styles.add}
        disabled={busy || full}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? t.postDrawer.media.uploading : t.postDrawer.media.add}
      </button>
      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
      <span className={styles.hint}>{full ? t.postDrawer.media.limitReached : t.postDrawer.media.hint}</span>
    </div>
  );
}
