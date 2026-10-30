/**
 * Everything the page says about Fahim lives here — edit this file, not the
 * components, to change copy. Items marked TODO are placeholders to confirm.
 */

export const person = {
  name: "fahim shariar",
  nickname: "reyan",
  id: "aka reyan",
  location: "Selangor, Malaysia",
  role: "Software Engineering student",
  summary:
    "Software Engineering student at Taylor's University, building in Java and C++ and looking for internships where I can design and ship real software.",
  personal:
    "Off the keyboard: football, travelling, and getting the job done — legally.",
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
  { label: "about", href: "#top" },
  { label: "work", href: "#work" },
  { label: "journey", href: "#journey" },
  { label: "journal", href: "#journal" },
  { label: "contact", href: "#contact" },
];

export const meta = [
  { icon: "flag-bd", label: "Bangladesh → Malaysia" },
  { icon: "spark", label: "software eng. _2028" },
  { icon: "spark", label: "Taylor's University" },
];

export const stats = [
  { label: "CGPA", value: "3.20" },
  { label: "Projects", value: "3" },
  { label: "Grad", value: "2028" },
];

export const skills = ["Software design", "Software development", "Java", "C++"];

/** "My part" lines are TODO: replace with exactly what you built. */
export const projects = [
  {
    no: "01",
    name: "WEather",
    kind: "AI weather forecast",
    part: "Designed and developed the forecasting app — data pipeline, model integration and the interface that turns predictions into something readable.",
    tags: ["AI", "Forecasting", "App"],
    href: "",
  },
  {
    no: "02",
    name: "Mindful chat",
    kind: "AI chatbot for mental-health support",
    part: "Built the conversational flow and the safety-first design of a chatbot that offers a calm first point of contact and signposts real help.",
    tags: ["AI", "Chatbot", "Wellbeing"],
    href: "",
  },
  {
    no: "03",
    name: "styledc.org",
    kind: "Website for a construction company",
    part: "Designed and developed the company's public site — structure, layout and build — to present its services and projects to clients.",
    tags: ["Web", "Design", "Client work"],
    href: "https://styledc.org",
  },
];

/** The journey timeline, oldest first. `plate` is the big figure on the card. */
export const journey = [
  {
    year: "2022",
    title: "O Levels",
    place: "BAF Shaheen English Medium College",
    body: "6 As and 1 C in CAIE O Levels — awarded the Chief of Air Staff Award and the Daily Star Award for academic achievement.",
    plate: "6A·1C",
    caption: "caie o levels",
  },
  {
    year: "2022",
    title: "Subroto Cup",
    place: "Bangladesh Air Force",
    body: "Represented the Bangladesh Air Force on an international stage at the Subroto Cup International Football Tournament.",
    plate: "INTL",
    caption: "subroto cup football",
  },
  {
    year: "2023",
    title: "Placement consultant",
    place: "University Placement Services, BAF SEMC",
    body: "Advised 15–20 students on university choice, ran their applications end to end and matched scholarships — 100% application success.",
    plate: "100%",
    caption: "application success",
  },
  {
    year: "2024",
    title: "A Levels",
    place: "BAF Shaheen English Medium College",
    body: "Completed CAIE A Levels in Dhaka, then moved to Malaysia to study software engineering.",
    plate: "2C·1D",
    caption: "caie a levels",
  },
  {
    // TODO: confirm the year you started at Taylor's.
    year: "2025",
    title: "Software Engineering",
    place: "Taylor's University, Subang Jaya",
    body: "Bachelor of Software Engineering (Honours). Current CGPA 3.20, Dean's List recipient.",
    plate: "BSE",
    caption: "taylor's university",
  },
  {
    year: "2026",
    title: "PLACE Summer Camp",
    place: "HKUST — Guangzhou & Hong Kong",
    body: "Completed the PLACE Summer Camp hosted by The Hong Kong University of Science and Technology.",
    plate: "HKUST",
    caption: "guangzhou · hong kong",
  },
  {
    year: "2028",
    title: "Graduation",
    place: "Taylor's University",
    body: "Finishing the degree — and looking for the internships and roles that come before and after it.",
    plate: "NEXT",
    caption: "expected graduation",
  },
];

export const offClock = [
  { label: "Football", note: "the main one", live: true },
  { label: "Travel", note: "new cities" },
  { label: "Boxing", note: "discipline" },
  { label: "Cycling", note: "long rides" },
  { label: "Running", note: "clear head" },
];
