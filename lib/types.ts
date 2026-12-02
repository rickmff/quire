export type ComponentType = { id: string; name: string; family: string; re: RegExp };

export const TYPES: ComponentType[] = [
  { id: "sidebar", name: "Sidebar", family: "Navigation", re: /\bside ?bar|side ?nav/i },
  { id: "toc", name: "Table of contents", family: "Navigation", re: /\btoc\b|table of contents/i },
  { id: "scroll-progress", name: "Scroll progress", family: "Navigation", re: /scroll ?progress|reading progress/i },
  { id: "dock", name: "Dock", family: "Navigation", re: /\bdock\b/i },
  { id: "navbar", name: "Navbar", family: "Navigation", re: /\bnav(bar|igation)?\b|\bheader\b|\bmenu ?bar\b/i },
  { id: "tabs", name: "Tabs", family: "Navigation", re: /\btabs?\b|segmented/i },
  { id: "breadcrumb", name: "Breadcrumb", family: "Navigation", re: /breadcrumb/i },
  { id: "pagination", name: "Pagination", family: "Navigation", re: /paginat/i },
  { id: "command", name: "Command menu", family: "Navigation", re: /command ?(menu|palette)|\bcmdk\b|spotlight/i },

  { id: "theme", name: "Theme switcher", family: "Input", re: /\btheme|dark ?mode|light ?mode|color scheme/i },

  { id: "otp", name: "OTP input", family: "Input", re: /\botp\b|one.?time|verification code|pin input/i },
  { id: "password", name: "Password input", family: "Input", re: /password/i },
  { id: "picker", name: "Date & time picker", family: "Input", re: /picker|calendar|\bdate\b|duration|\btime\b/i },
  { id: "file-upload", name: "File upload", family: "Input", re: /upload|dropzone|file input/i },
  { id: "combobox", name: "Combobox", family: "Input", re: /combo ?box/i },
  { id: "autocomplete", name: "Autocomplete", family: "Input", re: /autocomplete/i },
  { id: "select", name: "Select", family: "Input", re: /\bselect\b|dropdown(?! menu)/i },
  { id: "checkbox", name: "Checkbox", family: "Input", re: /checkbox/i },
  { id: "radio", name: "Radio", family: "Input", re: /\bradio/i },
  { id: "switch", name: "Switch", family: "Input", re: /\bswitch\b/i },
  { id: "toggle", name: "Toggle", family: "Input", re: /toggle/i },
  { id: "slider", name: "Slider", family: "Input", re: /\brange\b|\bslider\b(?!.*(image|carousel))/i },
  { id: "form", name: "Form", family: "Input", re: /\bform\b|login|log in|sign ?(in|up)|contact form|newsletter/i },
  { id: "button", name: "Button", family: "Input", re: /button|\bbtn\b/i },
  { id: "input", name: "Text input", family: "Input", re: /\binput|text ?field|textarea|search bar/i },

  { id: "toast", name: "Toast", family: "Feedback", re: /toast|snackbar|sonner/i },
  { id: "notification", name: "Notification", family: "Feedback", re: /notification|\bbell\b|\bbadge\b|\balert\b/i },
  { id: "reaction", name: "Reaction", family: "Feedback", re: /reaction|emoji|\blike\b|tapback/i },
  { id: "loader", name: "Loader", family: "Feedback", re: /loader|loading|spinner|skeleton|shimmer/i },
  { id: "progress", name: "Progress & steps", family: "Feedback", re: /progress|stepper|\bsteps?\b/i },
  { id: "hover-card", name: "Hover card", family: "Overlay", re: /hover ?card/i },
  { id: "tooltip", name: "Tooltip", family: "Feedback", re: /tooltip/i },

  { id: "drawer", name: "Drawer", family: "Overlay", re: /drawer|\bsheet\b|bottom ?sheet/i },
  { id: "dialog", name: "Dialog", family: "Overlay", re: /modal|dialog|lightbox/i },
  { id: "menu", name: "Menu", family: "Overlay", re: /context ?menu|dropdown ?menu|radial ?menu/i },
  { id: "popover", name: "Popover", family: "Overlay", re: /popover/i },

  {
    id: "ai",
    name: "AI interface",
    family: "AI",
    re: /\bai\b|\bchat|prompt|assistant|\bagent|\bllm\b|web ?search|thinking/i,
  },

  { id: "hero", name: "Hero", family: "Section", re: /\bhero/i },
  { id: "pricing", name: "Pricing", family: "Section", re: /pricing/i },
  { id: "testimonial", name: "Testimonial", family: "Section", re: /testimonial|review/i },
  { id: "footer", name: "Footer", family: "Section", re: /footer/i },
  { id: "features", name: "Features", family: "Section", re: /\bfeatures?\b|bento/i },
  { id: "cta", name: "Call to action", family: "Section", re: /\bcta\b|call to action/i },
  { id: "accordion", name: "Accordion", family: "Section", re: /accordion/i },
  { id: "collapsible", name: "Collapsible", family: "Section", re: /collapsible/i },
  { id: "faq", name: "FAQ", family: "Section", re: /\bfaq/i },

  { id: "code", name: "Code block", family: "Data", re: /code ?block|\bcode\b|terminal|snippet|syntax/i },
  { id: "chart", name: "Chart", family: "Data", re: /chart|graph|heat ?map|activity|sparkline|contribution/i },
  { id: "table", name: "Table", family: "Data", re: /\btable\b|data ?grid/i },
  { id: "counter", name: "Counter", family: "Data", re: /counter|number|ticker|odometer|countdown/i },
  { id: "list", name: "List & tasks", family: "Data", re: /\blist\b|\btasks?\b|todo|checklist|kanban/i },
  { id: "timeline", name: "Timeline", family: "Data", re: /timeline|changelog/i },
  { id: "avatar", name: "Avatar", family: "Data", re: /avatar|profile/i },
  { id: "card", name: "Card", family: "Data", re: /\bcards?\b/i },

  { id: "player", name: "Media player", family: "Media", re: /player|audio|voice|video|music|waveform/i },
  {
    id: "carousel",
    name: "Carousel & marquee",
    family: "Media",
    re: /carousel|marquee|gallery|slideshow|image slider/i,
  },
  { id: "device", name: "Device mockup", family: "Media", re: /mockup|iphone|android|safari|browser frame/i },

  {
    id: "text-effect",
    name: "Text effect",
    family: "Effect",
    re: /\btext|headline|letters?|typewriter|typing|heading|\bwords?\b|font|glyph/i,
  },
  { id: "orb", name: "Orb & shader", family: "Effect", re: /\borb\b|blob|sphere|shader|webgl|fluid/i },
  {
    id: "background",
    name: "Background",
    family: "Effect",
    re: /background|gradient|\bgrid\b|beams?|particles|aurora|noise|dots|stars|meteor/i,
  },
  { id: "3d", name: "3D", family: "Effect", re: /\b3d\b|three|globe/i },
  { id: "cursor", name: "Cursor", family: "Effect", re: /cursor|pointer|magnetic/i },
  {
    id: "motion",
    name: "Motion",
    family: "Effect",
    re: /animat|motion|hover|scroll|parallax|spring|reveal|transition/i,
  },
];

export const OTHER: ComponentType = { id: "other", name: "Other", family: "Other", re: /$^/ };

const ABOUT: Record<string, string> = {
  sidebar: "Keep an app's sections in a column beside the content.",
  toc: "List a page's headings and mark the one in view.",
  "scroll-progress": "Show how far someone has read down the page.",
  dock: "Launch apps or pages from a row of icons that react to the pointer.",
  navbar: "Group a site's main links in a bar at the top.",
  tabs: "Switch between related panels with one tab selected at a time.",
  breadcrumb: "Show where a page sits in the site and link to each level above it.",
  pagination: "Move between pages of results.",
  command: "Search commands, run actions, and jump to pages from one box.",
  theme: "Switch between light and dark themes.",
  otp: "Enter a one-time code, one character per box.",
  password: "Enter a password and show or hide it.",
  picker: "Choose a date, a time, or a range.",
  "file-upload": "Choose, drop, or paste files.",
  combobox: "Search a list of options and choose one or several.",
  autocomplete: "Suggest text while someone types, without limiting what they enter.",
  select: "Choose one value or several from a popup list.",
  checkbox: "Choose one or more options, one box each.",
  radio: "Choose one option from a group.",
  switch: "Turn a setting on or off.",
  toggle: "Keep a button pressed, alone or in a group.",
  slider: "Adjust a number or a range by dragging.",
  form: "Collect details such as a sign-in, a sign-up, or a message.",
  button: "Run an action.",
  input: "Enter a line or several lines of text.",
  toast: "Show a short notice that goes away by itself.",
  notification: "Tell someone that something new needs their attention.",
  reaction: "Respond to something with an emoji or a like.",
  loader: "Show that content is on its way.",
  progress: "Show how far a task or a set of steps has gone.",
  tooltip: "Name a control or add a short hint on hover and focus.",
  "hover-card": "Preview a link on hover or focus.",
  drawer: "Slide a panel in from an edge of the screen.",
  dialog: "Open a focused task over the page.",
  menu: "Choose actions from a button or a right-click.",
  popover: "Edit or explore something beside its trigger.",
  ai: "Chat with a model, show its answers, and take a prompt.",
  hero: "Open a page with its main message.",
  pricing: "Compare plans and their prices.",
  testimonial: "Quote what customers say.",
  footer: "Close a page with links and small print.",
  features: "Lay out what a product does in blocks.",
  cta: "Ask the reader to take the next step.",
  accordion: "Show and hide sections of content from their headings.",
  collapsible: "Show and hide one panel.",
  faq: "Answer common questions, one at a time.",
  code: "Show code with highlighting and a copy button.",
  chart: "Draw numbers as a chart.",
  table: "Show rows of data in columns.",
  counter: "Count a number up, down, or to a moment in time.",
  list: "Show items in order, such as tasks or a feed.",
  timeline: "Show dated events in order.",
  avatar: "Show a person's picture, or a fallback.",
  card: "Hold one item's content in a framed block.",
  player: "Play audio or video.",
  carousel: "Page through slides, or scroll items in a loop.",
  device: "Frame a screenshot in a phone, a laptop, or a browser.",
  "text-effect": "Animate the letters or words of a heading.",
  orb: "Render a shader, a blob, or an orb.",
  background: "Fill the space behind content with a pattern or an animation.",
  "3d": "Show a 3D scene or object.",
  cursor: "Change how the pointer looks or what follows it.",
  motion: "Animate an element on scroll, on hover, or as it enters.",
};

const ALIAS: Record<string, string> = { modal: "dialog" };

export const canonicalType = (id: string) => ALIAS[id] ?? id;

export const typeAbout = (id: string | undefined) => ABOUT[canonicalType(id ?? "")];

const BY_ID = new Map([...TYPES, OTHER].map((t) => [t.id, t]));

export const typeById = (id: string | undefined) => BY_ID.get(canonicalType(id ?? "")) ?? OTHER;

export function classify(input: { title?: string; name?: string; category?: string; description?: string }): string {
  const tiers = [
    [input.title, input.name].filter(Boolean).join(" "),
    input.category ?? "",
    input.description ?? "",
  ].map((s) => s.replace(/[-_/]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2"));
  for (const text of tiers) {
    if (!text.trim()) continue;
    const t = TYPES.find((x) => x.re.test(text));
    if (t) return t.id;
  }
  return OTHER.id;
}
