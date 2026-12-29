import { Fragment, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getLegalOwner } from "../../api/legal";
import { BrandMark } from "../../atoms/BrandMark/BrandMark";
import { BRAND_NAME } from "../../config/brand";
import { useLocale } from "../../i18n/useLocale";
import { fillOwner, PRIVACY_UK, TERMS_UK } from "./legalText";
import styles from "./LegalPage.module.css";

type Block =
  { kind: "h2"; text: string } | { kind: "p"; text: string } | { kind: "ul"; items: string[] };

/** Parses the small markdown subset `legalText.ts` is written in. */
export function parseLegalText(source: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of source.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("## ")) {
      blocks.push({ kind: "h2", text: line.slice(3) });
    } else if (line.startsWith("- ")) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(line.slice(2));
      else blocks.push({ kind: "ul", items: [line.slice(2)] });
    } else {
      blocks.push({ kind: "p", text: line });
    }
  }
  return blocks;
}

/** `**bold**` is the only inline markup the text uses. */
function inline(text: string): ReactNode {
  return text
    .split(/(\*\*[^*]+\*\*)/)
    .map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    );
}

interface LegalPageProps {
  document: "terms" | "privacy";
}

/**
 * The public terms of use (/terms) and privacy policy (/privacy), linked from
 * the sign-up consent line. Signed out or in, anyone may read them. The text
 * exists in Ukrainian only for now; the English UI says so above it.
 */
export function LegalPage({ document }: LegalPageProps) {
  const { t, locale } = useLocale();
  const title = document === "terms" ? t.legalPage.termsTitle : t.legalPage.privacyTitle;
  const { data: owner } = useQuery({
    queryKey: ["legal-owner"],
    queryFn: getLegalOwner,
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
  const blocks = parseLegalText(
    fillOwner(document === "terms" ? TERMS_UK : PRIVACY_UK, owner, "уточнюється"),
  );

  return (
    <div className={styles.page}>
      <article className={styles.card}>
        <div className={styles.brand}>
          <BrandMark size={24} />
          {BRAND_NAME}
        </div>
        <h1 className={styles.title}>{title}</h1>
        {locale !== "uk" && <p className={styles.note}>{t.legalPage.ukrainianOnly}</p>}
        {blocks.map((block, i) =>
          block.kind === "h2" ? (
            <h2 key={i} className={styles.heading}>
              {block.text}
            </h2>
          ) : block.kind === "ul" ? (
            <ul key={i} className={styles.list}>
              {block.items.map((item, j) => (
                <li key={j}>{inline(item)}</li>
              ))}
            </ul>
          ) : (
            <p key={i} className={styles.text}>
              {inline(block.text)}
            </p>
          ),
        )}
        <nav className={styles.links}>
          {document === "terms" ? (
            <Link to="/privacy">{t.legalPage.privacyTitle}</Link>
          ) : (
            <Link to="/terms">{t.legalPage.termsTitle}</Link>
          )}
          <Link to="/register">{t.legalPage.backToSignUp}</Link>
        </nav>
      </article>
    </div>
  );
}
