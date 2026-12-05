import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Container, SectionTitle, useTitle } from "../components/ui";
import { EventsSection } from "./Events";
import { GallerySection } from "./Gallery";

/** Media: events and intakes, then the photo gallery (the old /events and /gallery pages). */
export default function Media() {
  useTitle("Media");
  const { hash } = useLocation();
  useEffect(() => {
    // This page loads after the route changes, so jump to #events or #gallery once it exists.
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  return (
    <Container className="tw:py-14">
      <SectionTitle as="h1" title="Media" subtitle="What's coming up at AHC, and photos from our classes and communities." />
      <EventsSection />
      <div className="tw:mt-24"><GallerySection /></div>
    </Container>
  );
}
