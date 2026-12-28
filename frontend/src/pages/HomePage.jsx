import { lazy } from "react";
import { Navbar } from "../components/home/Navbar";
import { Hero } from "../components/home/Hero";
import { FloatingActions } from "../components/home/FloatingActions";
import { PhulkariDivider } from "../components/common/PhulkariDivider";
import { LazySection } from "../components/common/LazySection";
import {
  AboutSkeleton,
  BookingSkeleton,
  FooterSkeleton,
  GallerySkeleton,
  MenuSectionSkeleton,
  ReviewsSkeleton,
  SignatureSkeleton,
  VisitSkeleton,
} from "../components/common/SectionSkeletons";

const SignatureDishes = lazy(() =>
  import("../components/home/SignatureDishes").then((m) => ({
    default: m.SignatureDishes,
  })),
);
const Menu = lazy(() =>
  import("../components/menu/Menu").then((m) => ({ default: m.Menu })),
);
const AboutSection = lazy(() =>
  import("../components/home/AboutSection").then((m) => ({
    default: m.AboutSection,
  })),
);
const BookingSection = lazy(() =>
  import("../components/home/BookingSection").then((m) => ({
    default: m.BookingSection,
  })),
);
const GallerySection = lazy(() =>
  import("../components/home/GallerySection").then((m) => ({
    default: m.GallerySection,
  })),
);
const ReviewsSection = lazy(() =>
  import("../components/home/ReviewsSection").then((m) => ({
    default: m.ReviewsSection,
  })),
);
const VisitSection = lazy(() =>
  import("../components/home/VisitSection").then((m) => ({
    default: m.VisitSection,
  })),
);
const Footer = lazy(() =>
  import("../components/home/Footer").then((m) => ({ default: m.Footer })),
);

export function HomePage({ cfg }) {
  return (
    <div className="home-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar cfg={cfg} />
      <div id="main-content">
        <Hero cfg={cfg} />

        <LazySection id="signature" fallback={<SignatureSkeleton />}>
          <SignatureDishes cfg={cfg} />
        </LazySection>

        <PhulkariDivider />

        <LazySection id="menu" fallback={<MenuSectionSkeleton />}>
          <Menu cfg={cfg} inContainer compact />
        </LazySection>

        <PhulkariDivider />

        <LazySection id="about" fallback={<AboutSkeleton />}>
          <AboutSection cfg={cfg} />
        </LazySection>

        <PhulkariDivider />

        <LazySection id="booking" fallback={<BookingSkeleton />}>
          <BookingSection cfg={cfg} />
        </LazySection>

        <PhulkariDivider />

        <LazySection id="gallery" fallback={<GallerySkeleton />}>
          <GallerySection />
        </LazySection>

        <PhulkariDivider />

        <LazySection id="reviews" fallback={<ReviewsSkeleton />}>
          <ReviewsSection />
        </LazySection>

        <PhulkariDivider />

        <LazySection id="visit" fallback={<VisitSkeleton />}>
          <VisitSection cfg={cfg} />
        </LazySection>
      </div>

      <LazySection fallback={<FooterSkeleton />}>
        <Footer cfg={cfg} />
      </LazySection>

      <FloatingActions cfg={cfg} />
    </div>
  );
}
