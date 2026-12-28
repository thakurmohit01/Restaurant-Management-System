import { SITE_SHOWCASE } from "../../data/siteShowcase";
import { useScrollReveal } from "../../hooks/useScrollReveal";

export function ReviewsSection() {
  const reveal = useScrollReveal();

  return (
    <section
      id="reviews"
      ref={reveal.ref}
      className={"container " + reveal.className}
    >
      <div className="section-head">
        <small>Guest love</small>
        <h2>What diners say</h2>
      </div>

      <div className="reviews-summary">
        <div className="rating-big">
          <span className="rating-score">{SITE_SHOWCASE.rating}</span>
          <div>
            <div className="rating-stars" aria-label="4.3 out of 5 stars">
              ★★★★★
            </div>
            <strong>{SITE_SHOWCASE.reviewCount} Google Reviews</strong>
          </div>
        </div>
        <div className="highlight-pills">
          {SITE_SHOWCASE.highlights.map((tag) => (
            <span className="highlight-pill" key={tag}>
              ✓ {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="reviews-grid">
        {SITE_SHOWCASE.sampleReviews.map((review) => (
          <div className="review-card" key={review.id}>
            <div className="rating-stars" aria-label={`${review.rating} stars`}>
              {"★".repeat(review.rating)}
            </div>
            <p>&ldquo;{review.summary}&rdquo;</p>
            <div className="review-meta">
              <span>{review.author}</span>
              <small>{review.tag}</small>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
