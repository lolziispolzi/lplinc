/**
 * Everything the page says about Fahim lives here — edit this file, not the
 * components, to change copy. Items marked TODO are placeholders to confirm.
 */

export const person = {
  name: "Fahim Shariar",
  nickname: "Reyan",
  location: "Selangor, Malaysia",
  summary:
    "Software Engineering student at Taylor's University, building in Java and C++ and looking for internships where I can design and ship real software.",
};

export const contact = {
  email: "shariarreyan@gmail.com",
  phoneMy: "+60 11-2364 8025",
  phoneMyHref: "tel:+601123648025",
  phoneBd: "+880 1715-198668",
  whatsapp: "https://wa.me/8801715198668",
  linkedin: "https://www.linkedin.com/in/fahim-shariar-549050390/",
  github: "https://github.com/lolziispolzi",
  cv: "fahim-shariar-cv.docx",
};

export const nav = [
  { label: "Work", href: "#work" },
  { label: "Experience", href: "#experience" },
  { label: "Life", href: "#life" },
  { label: "Journal", href: "#journal" },
  { label: "Contact", href: "#contact" },
];

/** The figures band under the hero. */
export const stats = [
  { value: "2028", unit: "BSc", label: "Software Engineering", note: "Taylor's University" },
  { value: "04", unit: "builds", label: "Projects shipped", note: "AI, web and macOS" },
  { value: "100", unit: "%", label: "Application success", note: "15–20 students advised" },
  { value: "6", unit: "As", label: "CAIE O Levels", note: "Dean's List at Taylor's" },
];

/** What I do — the three cards under the figures. */
export const disciplines = [
  {
    kind: "Design",
    title: "Software design",
    body: "Turning a loose brief into a structure: requirements, components and the data that moves between them, before the first line of code.",
    tags: ["Requirements", "System design", "UI"],
  },
  {
    kind: "Build",
    title: "Development in Java & C++",
    body: "Object-oriented code that stays readable — coursework, team projects and the tools I build for myself.",
    tags: ["Java", "C++", "OOP"],
  },
  {
    kind: "Ship",
    title: "AI, web & macOS products",
    body: "From a weather forecaster and a support chatbot to a live client site and a native Mac app — ideas taken all the way to something people use.",
    tags: ["AI", "Web", "Swift"],
  },
];

/** One line in my own words, shown on the experience section. */
export const motto = "Discipline on the pitch taught me how to work in a team under pressure. I bring the same thing to every line of code.";

export const education = [
  { name: "Taylor's University", detail: "BSc Software Engineering (Hons) · 2028" },
  { name: "HKUST PLACE Summer Camp", detail: "Guangzhou & Hong Kong · 2026" },
  { name: "CAIE A Levels", detail: "BAF Shaheen English Medium College · 2024" },
  { name: "CAIE O Levels", detail: "6 As, 1 C · 2022" },
];

export const experience = [
  {
    title: "University placement consultant",
    meta: "BAF SEMC, Dhaka · Sep–Dec 2023",
    body: "Advised 15–20 students on university choice, ran their applications end to end and matched scholarships — 100% application success.",
  },
  {
    title: "Subroto Cup International",
    meta: "Bangladesh Air Force · 2022",
    body: "Represented the Bangladesh Air Force on an international stage at the Subroto Cup International Football Tournament.",
  },
  {
    title: "Awards & recognition",
    meta: "2022 – now",
    body: "Dean's List at Taylor's, the Daily Star Award and the Chief of Air Staff Award for academic results.",
  },
];

/** Smaller things built on the side, listed under the main projects. */
export const sideProjects = [
  {
    name: "NotchIsland",
    kind: "macOS app",
    summary:
      "A Dynamic Island for the MacBook notch, in native Swift. Hover the notch for music with synced lyrics, weather, calendar, live scores, notes and a file drop zone.",
    tags: ["Swift", "SwiftUI", "macOS", "Open source"],
    href: "https://github.com/lolziispolzi/notchisland",
  },
];

/** "part" lines are TODO: replace with exactly what you built. */
export const projects = [
  {
    id: "weather",
    name: "WEather",
    kind: "AI weather forecast",
    part: "Designed and developed the forecasting app — data pipeline, model integration and the interface that turns predictions into something readable.",
    tags: ["AI", "Forecasting", "App"],
    href: "",
  },
  {
    id: "mindful",
    name: "Mindful chat",
    kind: "AI chatbot for mental-health support",
    part: "Built the conversational flow and the safety-first design of a chatbot that offers a calm first point of contact and signposts real help.",
    tags: ["AI", "Chatbot", "Wellbeing"],
    href: "",
  },
  {
    id: "styledc",
    name: "styledc.org",
    kind: "Website for a construction company",
    part: "Designed and developed the company's public site — structure, layout and build — to present its services and projects to clients.",
    tags: ["Web", "Design", "Client work"],
    href: "https://styledc.org",
    linkLabel: "Visit site",
  },
  {
    id: "notchisland",
    name: "NotchIsland",
    kind: "macOS app · open source",
    part: "Designed and built the whole app in native Swift and SwiftUI — the notch overlay, music with synced lyrics, weather, calendar, live scores, notes and a file drop zone — with unit tests and CI builds on GitHub.",
    tags: ["Swift", "SwiftUI", "macOS"],
    href: "https://github.com/lolziispolzi/notchisland",
    linkLabel: "View code",
    role: "Solo build",
  },
];
