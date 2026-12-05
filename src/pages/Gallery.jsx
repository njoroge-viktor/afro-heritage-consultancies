import { useEffect, useEffectEvent, useRef, useState } from "react";
import { IcChevronLeft, IcChevronRight, IcX } from "../components/icons";
import { cx } from "../components/ui";
import { MEDIA, GALLERY, GALLERY_SECTION_NAMES } from "../lib/media";
import { Photo } from "../components/media";

/**
 * Full-size view of one photo in a native modal <dialog>: the page behind is inert,
 * Esc closes it and focus returns to the photo that opened it. ← and → (or the
 * buttons) move through the photos in the current filter.
 */
function Lightbox({ items, index, onIndex, onClose }) {
  const ref = useRef(null);
  const item = items[index];
  const m = MEDIA[item.name];
  const step = (d) => onIndex((index + d + items.length) % items.length);
  const onKey = useEffectEvent((e) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
  const close = useEffectEvent(() => onClose());
  useEffect(() => {
    const d = ref.current;
    const opener = document.activeElement;
    d.showModal();
    const onCancel = (e) => {
      e.preventDefault();
      close();
    };
    const keydown = (e) => onKey(e);
    d.addEventListener("cancel", onCancel);
    d.addEventListener("keydown", keydown);
    return () => {
      d.removeEventListener("cancel", onCancel);
      d.removeEventListener("keydown", keydown);
      if (d.open) d.close();
      opener?.focus?.();
    };
  }, []);
  const ctl = "tw:flex tw:h-12 tw:w-12 tw:items-center tw:justify-center tw:rounded-full tw:bg-white/10 tw:text-2xl tw:text-white tw:hover:bg-white/25";
  return (
    <dialog ref={ref} aria-label="Photo viewer"
      className="tw:m-0 tw:h-dvh tw:max-h-none tw:w-full tw:max-w-none tw:bg-black/95 tw:p-0 tw:text-white tw:backdrop:bg-black/80">
      <div className="tw:grid tw:h-full tw:grid-rows-[auto_1fr_auto] tw:gap-3 tw:p-3 tw:sm:p-6">
        <div className="tw:flex tw:items-center tw:justify-between tw:gap-4">
          <p className="tw:text-sm tw:text-white/80" aria-live="polite">{index + 1} of {items.length}</p>
          <button type="button" autoFocus onClick={onClose} aria-label="Close photo viewer" className={ctl}><IcX /></button>
        </div>
        <figure className="tw:grid tw:min-h-0 tw:place-items-center" onClick={(e) => e.target === e.currentTarget && onClose()}>
          <picture className="tw:contents">
            <source type="image/webp" srcSet={m.srcset} sizes="100vw" />
            <img src={m.jpg} alt={m.alt} width={m.width} height={m.height} decoding="async" className="tw:max-h-full tw:w-auto tw:max-w-full tw:object-contain" />
          </picture>
        </figure>
        <div className="tw:flex tw:items-center tw:justify-between tw:gap-4">
          <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className={ctl}><IcChevronLeft /></button>
          <p className="tw:max-w-2xl tw:text-center tw:text-sm tw:text-white/90 tw:sm:text-base">{m.alt}</p>
          <button type="button" onClick={() => step(1)} aria-label="Next photo" className={ctl}><IcChevronRight /></button>
        </div>
      </div>
    </dialog>
  );
}

/** Photo gallery with a full-size viewer: the second half of the Media page. */
export function GallerySection() {
  const [section, setSection] = useState("All");
  const [open, setOpen] = useState(null);
  const items = section === "All" ? GALLERY : GALLERY.filter((g) => g.section === section);
  return (
    <section id="gallery" aria-labelledby="media-gallery" className="tw:scroll-mt-28">
      <h2 id="media-gallery" className="display-2">Gallery</h2>
      <p className="tw:mb-8 tw:mt-4 tw:max-w-3xl tw:text-lg tw:text-ink/75">Classes, community visits, milestones and friends from around the world. Select a photo to see it full size.</p>
      <div role="group" aria-label="Show photos from" className="tw:mb-8 tw:flex tw:flex-wrap tw:gap-2">
        {["All", ...GALLERY_SECTION_NAMES].map((s) => (
          <button key={s} type="button" aria-pressed={section === s} onClick={() => setSection(s)}
            className={cx("tw:rounded-full tw:px-4 tw:py-2 tw:text-sm tw:font-semibold tw:transition", section === s ? "tw:bg-ink tw:text-cream" : "tw:bg-surface tw:text-ink/75 tw:ring-1 tw:ring-ink/10 tw:hover:ring-rust")}>
            {s}
          </button>
        ))}
      </div>
      {/* Masonry with CSS columns: photos keep their own shapes and stay in reading order. */}
      <ul className="tw:columns-1 tw:gap-4 tw:sm:columns-2 tw:lg:columns-3">
        {items.map((g, i) => (
          <li key={g.name} className="tw:mb-4 tw:break-inside-avoid">
            <button type="button" onClick={() => setOpen(i)} aria-label={`View full size: ${MEDIA[g.name].alt}`}
              className="tw:block tw:w-full tw:overflow-hidden tw:rounded-2xl tw:bg-sage-200">
              <Photo name={g.name} sizes="(min-width: 1024px) 23rem, (min-width: 640px) 50vw, 100vw" imgClassName="tw:h-auto tw:w-full" alt="" />
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </section>
  );
}
