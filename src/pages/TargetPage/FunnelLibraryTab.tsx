import { Fragment, useMemo, useState } from "react";
import { FUNNEL_NICHES, type Funnel, type NicheIcon } from "../../data/funnelLibrary";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { usePageFab } from "../../templates/AppShell/PageFabContext";
import { usePageHeader } from "../../templates/AppShell/PageHeaderContext";
import { pluralForm } from "../../utils/plural";
import styles from "./FunnelLibrary.module.css";
import { funnelPeriodText } from "./funnelPeriod";
import { useCampaigns } from "./useTargetAds";
import type { Campaign } from "../../api/targetAds";

interface Usage {
  count: number;
  worked: number;
  /** The campaigns that ran it, newest verdict first. */
  history: Campaign[];
}

/**
 * The Воронки tab: the funnel library. First a card for each niche; opening one
 * draws each of its funnels as a row of blocks joined by arrows, with when to
 * use it, the budget it needs and what to measure. Under a funnel the agency
 * sees how many of its campaigns use it and how many of those worked.
 */
export function FunnelLibraryTab() {
  const { t, locale } = useLocale();
  const [nicheKey, setNicheKey] = useState<string | null>(null);
  const { data } = useCampaigns(null);

  usePageFab(null);
  usePageHeader({ title: t.targetPage.title, subtitle: t.funnelLibrary.subtitle });

  const usage = useMemo(() => {
    const byKey = new Map<string, Usage>();
    for (const campaign of data?.campaigns ?? []) {
      if (!campaign.funnelKey) continue;
      const entry = byKey.get(campaign.funnelKey) ?? { count: 0, worked: 0, history: [] };
      entry.count += 1;
      if (campaign.funnelOutcome === "WORKED") entry.worked += 1;
      entry.history.push(campaign);
      byKey.set(campaign.funnelKey, entry);
    }
    for (const entry of byKey.values()) {
      entry.history.sort((a, b) => (b.funnelTo ?? "").localeCompare(a.funnelTo ?? ""));
    }
    return byKey;
  }, [data]);

  const niche = FUNNEL_NICHES.find((candidate) => candidate.key === nicheKey);

  if (!niche) {
    return (
      <section className={styles.library}>
        <p className={styles.intro}>{t.funnelLibrary.intro}</p>
        <ul className={styles.nicheGrid}>
          {FUNNEL_NICHES.map((candidate) => (
            <li key={candidate.key}>
              <button type="button" className={styles.nicheCard} onClick={() => setNicheKey(candidate.key)}>
                <span className={styles.nicheIcon} aria-hidden="true">
                  <NicheGlyph icon={candidate.icon} />
                </span>
                <span className={styles.nicheTitle}>{candidate.title[locale]}</span>
                <span className={styles.nicheCount}>
                  {interpolate(pluralForm(candidate.funnels.length, t.funnelLibrary.funnelCount, locale), {
                    count: candidate.funnels.length,
                  })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section className={styles.library}>
      <div className={styles.nicheHead}>
        <button type="button" className={styles.back} onClick={() => setNicheKey(null)}>
          ← {t.funnelLibrary.back}
        </button>
        <h2 className={styles.nicheHeading}>
          <span className={styles.nicheIconSmall} aria-hidden="true">
            <NicheGlyph icon={niche.icon} />
          </span>
          {niche.title[locale]}
        </h2>
      </div>
      <ul className={styles.funnelList}>
        {niche.funnels.map((funnel) => (
          <FunnelCard key={funnel.key} funnel={funnel} usage={usage.get(funnel.key)} />
        ))}
      </ul>
    </section>
  );
}

function FunnelCard({ funnel, usage }: { funnel: Funnel; usage: Usage | undefined }) {
  const { t, locale } = useLocale();
  return (
    <li className={styles.funnelCard}>
      <h3 className={styles.funnelTitle}>{funnel.title[locale]}</h3>
      <ol className={styles.diagram}>
        {funnel.steps.map((step, index) => (
          <Fragment key={index}>
            {index > 0 && (
              <li className={styles.arrow} aria-hidden="true">
                →
              </li>
            )}
            <li className={styles.block}>
              <span className={styles.blockNumber}>{index + 1}</span>
              {step[locale]}
            </li>
          </Fragment>
        ))}
      </ol>
      <dl className={styles.facts}>
        <div>
          <dt>{t.funnelLibrary.when}</dt>
          <dd>{funnel.when[locale]}</dd>
        </div>
        <div>
          <dt>{t.funnelLibrary.budget}</dt>
          <dd>{t.funnelLibrary.budgetLabels[funnel.budget]}</dd>
        </div>
        <div>
          <dt>{t.funnelLibrary.measure}</dt>
          <dd>{funnel.measure[locale]}</dd>
        </div>
      </dl>
      {usage && (
        <div className={styles.history}>
          <p className={styles.usage}>
            {interpolate(t.funnelLibrary.usedTemplate, { count: usage.count, worked: usage.worked })}
          </p>
          <ul>
            {usage.history.map((campaign) => (
              <li key={campaign.id}>
                {interpolate(t.funnelLibrary.historyTemplate, {
                  campaign: campaign.name,
                  client: campaign.clientName,
                  period:
                    campaign.funnelFrom && campaign.funnelTo
                      ? funnelPeriodText(campaign.funnelFrom, campaign.funnelTo, t, locale)
                      : "—",
                  outcome: campaign.funnelOutcome ? t.funnelOutcome[campaign.funnelOutcome] : t.campaignDrawer.outcomeNotYet,
                })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

/** Small line icons for the niches, drawn in the current text colour. */
function NicheGlyph({ icon }: { icon: NicheIcon }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (icon) {
    case "layers":
      return (
        <svg {...common}>
          <path d="M12 3 3 8l9 5 9-5-9-5Z" />
          <path d="m3 13 9 5 9-5" />
        </svg>
      );
    case "box":
      return (
        <svg {...common}>
          <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
          <path d="m3 8 9 5 9-5M12 13v8" />
        </svg>
      );
    case "graduation":
      return (
        <svg {...common}>
          <path d="M2 9l10-5 10 5-10 5L2 9Z" />
          <path d="M6 11v5c2 2 10 2 12 0v-5M22 9v5" />
        </svg>
      );
    case "cup":
      return (
        <svg {...common}>
          <path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Z" />
          <path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3" />
        </svg>
      );
    case "shop":
      return (
        <svg {...common}>
          <path d="M4 10v10h16V10M3 6l2-3h14l2 3v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0V6Z" />
          <path d="M10 20v-5h4v5" />
        </svg>
      );
    case "scissors":
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <path d="M8.5 7.5 20 18M8.5 16.5 20 6" />
        </svg>
      );
    case "bed":
      return (
        <svg {...common}>
          <path d="M3 18V6M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-7v6" />
          <circle cx="7" cy="10" r="2" />
        </svg>
      );
    case "house":
      return (
        <svg {...common}>
          <path d="M3 11 12 4l9 7" />
          <path d="M5 10v10h14V10M10 20v-6h4v6" />
        </svg>
      );
  }
}
