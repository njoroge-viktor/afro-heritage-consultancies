import manifest from "../../public/images/site/images-manifest.json";

/**
 * The client's photos and video, read from public/images/site/images-manifest.json
 * (the source of truth for size and alt text). Keys are the file names without
 * extension, e.g. MEDIA["hero-01-classroom-ai-lesson"].
 *
 * The photos are already sized, colour-corrected and watermarked (bottom-right).
 * Never re-crop or re-compress them, and keep overlays out of the bottom-right ~20%.
 */
const BASE = "/images/site/";
const key = (file) => file.split("/").pop().replace(/\.\w+$/, "");

/**
 * Widths of the resized WebP copies made by scripts/build-image-sizes.mjs
 * ("npm run images"; keep the two lists in step). The original is the largest size.
 */
export const SIZES = [480, 800, 1200];

/** srcset of a photo's WebP copies plus the original, e.g. "…-480w.webp 480w, …, ….webp 1600w". */
const srcset = (webp, width) =>
  [...SIZES.filter((w) => w < width).map((w) => `${webp.replace(/\.webp$/, `-${w}w.webp`)} ${w}w`), `${webp} ${width}w`].join(", ");

export const MEDIA = Object.fromEntries(
  manifest
    .filter((m) => m.fallback)
    .map((m) => [key(m.file), { alt: m.alt, width: m.width, height: m.height, webp: BASE + m.file, srcset: srcset(BASE + m.file, m.width), jpg: BASE + m.fallback }]),
);

/** Gallery sections, by the folder each photo sits in. */
const GALLERY_SECTIONS = {
  "01-hero": "In class",
  "04-tuition-and-digital-skills": "In class",
  "02-director-portraits": "Our Director",
  "03-director-in-action": "In the community",
  "05-community-programs": "In the community",
  "06-milestones-and-partners": "Milestones & friends",
  "07-international-partners-and-visitors": "Milestones & friends",
};
export const GALLERY = manifest
  .filter((m) => m.fallback && GALLERY_SECTIONS[m.file.split("/")[0]])
  .map((m) => ({ name: key(m.file), section: GALLERY_SECTIONS[m.file.split("/")[0]] }));
export const GALLERY_SECTION_NAMES = [...new Set(GALLERY.map((g) => g.section))];

const video = manifest.find((m) => m.file.endsWith(".mp4"));
export const TESTIMONIAL_VIDEO = { src: BASE + video.file, poster: BASE + video.poster, width: video.width, height: video.height, label: video.alt };

/**
 * Photos still awaiting client confirmation (who is shown, caption, consent).
 * Any listed here appear only on the local dev server, marked "Awaiting client
 * confirmation", and are left out of production builds. Consent for all current
 * photos was confirmed at collection, so the list is empty.
 */
export const UNCONFIRMED = new Set([]);
export const SHOW_UNCONFIRMED = import.meta.env.DEV;

/** Program card / detail photo for each program slug (programs without one use a coloured panel). */
export const PROGRAM_PHOTOS = {
  "english-tuition": "tuition-01-learners-on-phones",
  "cbe-844-tuition": "tuition-02-two-learners-smiling",
  "spoken-english-adults": "tuition-03-adult-learners-desks",
  "digital-marketing": "digital-skills-04-video-presenting",
  photography: "hero-02-youth-media-session",
};

/** Programs whose detail page shows the learner video testimonial. */
export const TESTIMONIAL_PROGRAMS = new Set(["english-tuition", "cbe-844-tuition"]);

/**
 * Impact figures shown beside the book-donation photo, e.g. ["1,200", "books donated"].
 * TODO(client): supply real figures. The block stays hidden while this is empty.
 */
export const IMPACT = [];

/**
 * Object positions that keep the bottom-right watermark in frame when a 3:2 photo
 * is shown in a different shape. Watermark sits ~3% in from the right/bottom edges.
 */
export const KEEP_WATERMARK = {
  wider: "50% 85%", // 3:2 shown wider (16:9): trims mostly from the top
  narrower: "85% 50%", // 3:2 shown narrower (4:3): trims mostly from the left
};
