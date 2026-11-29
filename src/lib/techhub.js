/**
 * AHC Tech Hub services, listed in the Tech Hub side panel and each given its own page
 * at /tech-hub/<slug>. Edit the list here; order is the order shown.
 * `photo` is a key from public/images/site/images-manifest.json.
 */
export const SERVICES = [
  {
    slug: "web-development",
    name: "Web & app development",
    short: "Websites, online shops and simple apps for businesses, schools and groups.",
    photo: "intl-04-mixed-class-group-work",
    intro: "We plan, design and build websites and simple web apps that work well on the phones your customers actually use, and we show you how to keep them up to date.",
    includes: ["Business and school websites", "Online shops and booking pages", "Simple web apps and dashboards", "Hosting, domain and email set-up", "Training so your team can update the site"],
    forWho: "Small businesses, schools, churches, community groups and start-ups in Ngong and beyond.",
  },
  {
    slug: "graphic-design",
    name: "Graphic design & branding",
    short: "Logos, posters, flyers and social media graphics that look like you.",
    photo: "tuition-03-adult-learners-desks",
    intro: "A clear identity makes people remember you. We design logos, colours and the everyday materials that carry them: flyers, posters, banners and social posts.",
    includes: ["Logo and brand colours", "Flyers, posters and banners", "Social media templates", "Certificates, menus and price lists", "Print-ready files for local printers"],
    forWho: "New businesses, events, churches, schools and anyone with a message to share.",
  },
  {
    slug: "digital-marketing",
    name: "Digital marketing",
    short: "Reach customers on WhatsApp, Facebook, Instagram, TikTok and Google.",
    photo: "digital-skills-04-video-presenting",
    intro: "We help you reach the people who are already looking for what you offer: a content plan, posts that get noticed, and simple ads with a clear budget.",
    includes: ["Social media set-up and content plans", "WhatsApp Business catalogues", "Google Business Profile", "Paid ads on a fixed budget", "Monthly results in plain language"],
    forWho: "Shops, salons, restaurants, farmers, freelancers and organisations growing online.",
  },
  {
    slug: "photography-video",
    name: "Photography & video",
    short: "Event coverage, product photos, promo videos and editing.",
    photo: "hero-02-youth-media-session",
    intro: "Our media team covers events, shoots product and portrait photos, and edits short videos ready for social media, presentations and websites.",
    includes: ["Event photography and video", "Product and portrait photos", "Short promo and social videos", "Video and photo editing", "Drone footage on request"],
    forWho: "Events, businesses, schools, families and organisations telling their story.",
  },
  {
    slug: "computer-coding-classes",
    name: "Computer & coding classes",
    short: "From first clicks to building websites, for young people and adults.",
    photo: "hero-01-classroom-ai-lesson",
    intro: "Hands-on classes in small groups: computer basics, office skills, safe use of AI tools, and coding for learners ready to build their own projects.",
    includes: ["Computer basics and typing", "Word, Excel and Google tools", "Using AI tools safely", "Coding: HTML, CSS and JavaScript", "Holiday tech camps for young people"],
    forWho: "School learners, school leavers, adults returning to learning and small business owners.",
  },
  {
    slug: "it-support",
    name: "IT support & repairs",
    short: "Laptop and phone help, set-up, networks and data recovery.",
    photo: "tuition-01-learners-on-phones",
    intro: "Bring us the laptop that's running slow, the printer that won't connect or the office that needs Wi-Fi. We fix it, set it up properly and explain what we did.",
    includes: ["Laptop and desktop servicing", "Software installation and updates", "Virus removal and backups", "Wi-Fi and small office networks", "Phone set-up and data transfer"],
    forWho: "Homes, students, small offices and schools around Ngong.",
  },
  {
    slug: "coworking",
    name: "Coworking & Wi-Fi",
    short: "A calm desk with 24 hr Wi-Fi at Kony House, Ngong.",
    photo: "intl-03-learners-helping-each-other",
    intro: "A quiet, connected place to work, study or meet clients, with reading space, a meeting space, and teas and coffees.",
    includes: ["Hot desks by the day or month", "24 hr Wi-Fi access", "Meeting space for clients", "Reading space", "Teas and coffees"],
    forWho: "Freelancers, remote workers, students and small teams.",
    link: { to: "/programs/coworking-space", label: "See coworking prices" },
  },
  {
    slug: "printing-cyber",
    name: "Printing & cyber services",
    short: "Printing, scanning, typing, online applications and e-citizen help.",
    photo: "tuition-02-two-learners-smiling",
    intro: "Everyday digital errands done quickly and carefully, with help on hand if you're not sure how to fill something in online.",
    includes: ["Printing, photocopying and scanning", "Typing and document formatting", "CVs and cover letters", "Online applications and registrations", "Help with e-Citizen and KRA services"],
    forWho: "Anyone in Ngong who needs a document printed or a form filled in online.",
  },
];

export const serviceBySlug = (slug) => SERVICES.find((s) => s.slug === slug);
