import { Link } from "react-router-dom";
import { BrandMark } from "../../atoms/BrandMark/BrandMark";
import { BRAND_NAME } from "../../config/brand";
import { useLocale } from "../../i18n/useLocale";
import {
  CabinetPicture,
  MoneyPicture,
  PlanPicture,
  ReportPicture,
  TelegramPicture,
  WeekPicture,
} from "./LandingPictures";
import "./LandingPage.css";

const FEATURE_PICTURES = {
  cabinet: CabinetPicture,
  plan: PlanPicture,
  meetings: TelegramPicture,
  report: ReportPicture,
  money: MoneyPicture,
};

/**
 * The public front page. Signed-out visitors land here from the root address (Instagram links
 * point there); a signed-in person goes straight to the app. Rewritten Dec 29 around the
 * everyday pains of working with clients in chats (Diana: «це вже може продати»), with small
 * drawings of the real screens. Plain `vl-` class names, not a CSS module, so the same styles
 * make the static preview she looks at before it goes live.
 */
export function LandingPage() {
  const { t } = useLocale();
  const copy = t.landing;
  return (
    <div className="vl-page">
      <header className="vl-hero">
        <div className="vl-wrap">
          <nav className="vl-nav">
            <Link to="/welcome" className="vl-brand">
              <BrandMark size={32} />
              <span>{BRAND_NAME}</span>
            </Link>
            <div className="vl-links">
              <a href="#vl-features">{copy.nav.features}</a>
              <a href="#vl-who">{copy.nav.who}</a>
              <a href="#vl-price">{copy.nav.price}</a>
            </div>
            <Link to="/login" className="vl-login">
              {copy.login}
            </Link>
          </nav>
          <div className="vl-hero-grid">
            <div>
              <p className="vl-for">{copy.forWho}</p>
              <h1 className="vl-title">{copy.title}</h1>
              <p className="vl-lead">{copy.lead}</p>
              <div className="vl-cta">
                <Link to="/register" className="vl-primary">
                  {copy.tryFree}
                </Link>
                <small>{copy.noCard}</small>
              </div>
            </div>
            <div>
              <WeekPicture label={copy.features[1].title} />
              <p className="vl-sample">{copy.sample}</p>
            </div>
          </div>
        </div>
      </header>

      <section className="vl-scenes" aria-labelledby="vl-scenes-title">
        <div className="vl-wrap">
          <h2 id="vl-scenes-title" className="vl-h2">
            {copy.scenesTitle}
          </h2>
          <div className="vl-scene-grid">
            {copy.scenes.map((scene) => (
              <div key={scene.pain} className="vl-scene">
                <p>{scene.pain}</p>
                <span>{scene.fix}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div id="vl-features">
        {copy.features.map((feature, index) => {
          const Picture = FEATURE_PICTURES[feature.id];
          return (
            <section
              key={feature.id}
              className={index % 2 === 1 ? "vl-feat vl-feat-flip" : "vl-feat"}
              aria-labelledby={`vl-${feature.id}`}
            >
              <div className="vl-wrap vl-feat-grid">
                <div>
                  <h2 id={`vl-${feature.id}`} className="vl-h3">
                    {feature.title}
                  </h2>
                  <p className="vl-text">{feature.text}</p>
                  {feature.points.length > 0 && (
                    <ul className="vl-points">
                      {feature.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="vl-pic" aria-hidden="true">
                  <Picture />
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <section className="vl-who" id="vl-who" aria-labelledby="vl-who-title">
        <div className="vl-wrap">
          <h2 id="vl-who-title" className="vl-h2">
            {copy.whoTitle}
          </h2>
          <div className="vl-who-grid">
            {copy.who.map((item) => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="vl-price" id="vl-price" aria-labelledby="vl-price-title">
        <div className="vl-wrap">
          <h2 id="vl-price-title" className="vl-h2">
            {copy.pricesTitle}
          </h2>
          <div className="vl-big">{copy.price}</div>
          <p>{copy.priceText}</p>
          <Link to="/register" className="vl-primary vl-primary-dark">
            {copy.finalCta}
          </Link>
        </div>
      </section>

      <footer className="vl-footer">
        <div className="vl-wrap">
          <span>© 2027 {BRAND_NAME}</span>
          <Link to="/terms">{copy.terms}</Link>
          <Link to="/privacy">{copy.privacy}</Link>
          <span>vedy.support@gmail.com</span>
          <span>Telegram: @vedy_ua_bot</span>
        </div>
      </footer>
    </div>
  );
}
