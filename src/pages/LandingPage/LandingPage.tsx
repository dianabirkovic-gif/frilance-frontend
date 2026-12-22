import { Link } from "react-router-dom";
import { BrandMark } from "../../atoms/BrandMark/BrandMark";
import { BRAND_NAME } from "../../config/brand";
import { useLocale } from "../../i18n/useLocale";
import "./LandingPage.css";

/**
 * The public front page: what Vedy is, what it costs and the way in. Signed-out visitors land
 * here from the root address (Instagram links point there); a signed-in person goes straight to
 * the app. Plain class names under `vl-`, not a CSS module, so the same markup and styles make
 * the static preview the owner looks at before it goes live.
 */
export function LandingPage() {
  const { t } = useLocale();
  const copy = t.landing;
  return (
    <div className="vl-page">
      <header className="vl-top">
        <Link to="/welcome" className="vl-brand">
          <BrandMark size={34} />
          <span>{BRAND_NAME}</span>
        </Link>
        <Link to="/login" className="vl-login">
          {copy.login}
        </Link>
      </header>

      <section className="vl-hero">
        <p className="vl-kicker">{copy.kicker}</p>
        <h1 className="vl-title">{copy.title}</h1>
        <p className="vl-lead">{copy.lead}</p>
        <div className="vl-actions">
          <Link to="/register" className="vl-primary">
            {copy.tryFree}
          </Link>
          <span className="vl-note">{copy.noCard}</span>
        </div>
      </section>

      <section className="vl-section" aria-labelledby="vl-features">
        <h2 id="vl-features" className="vl-h2">
          {copy.featuresTitle}
        </h2>
        <div className="vl-grid">
          {copy.features.map((feature) => (
            <article key={feature.title} className="vl-card">
              <span className="vl-icon" aria-hidden="true">
                {feature.icon}
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="vl-section vl-band" aria-labelledby="vl-flow">
        <h2 id="vl-flow" className="vl-h2">
          {copy.flowTitle}
        </h2>
        <ol className="vl-steps">
          {copy.flow.map((step, index) => (
            <li key={step}>
              <span className="vl-step-no">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="vl-section" aria-labelledby="vl-prices">
        <h2 id="vl-prices" className="vl-h2">
          {copy.pricesTitle}
        </h2>
        <div className="vl-prices">
          {copy.plans.map((plan) => (
            <article
              key={plan.name}
              className={plan.featured ? "vl-plan vl-plan-featured" : "vl-plan"}
            >
              <h3>{plan.name}</h3>
              <p className="vl-price">
                <strong>{plan.price}</strong> {copy.perMonth}
              </p>
              <p className="vl-plan-for">{plan.for}</p>
              <ul>
                {plan.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <Link to="/register" className={plan.featured ? "vl-primary" : "vl-secondary"}>
                {copy.tryFree}
              </Link>
            </article>
          ))}
        </div>
        <p className="vl-bonus">{copy.bonus}</p>
      </section>

      <section className="vl-final">
        <h2 className="vl-h2">{copy.finalTitle}</h2>
        <Link to="/register" className="vl-primary">
          {copy.tryFree}
        </Link>
      </section>

      <footer className="vl-footer">
        <span>© 2027 {BRAND_NAME}</span>
        <Link to="/terms">{copy.terms}</Link>
        <Link to="/privacy">{copy.privacy}</Link>
      </footer>
    </div>
  );
}
