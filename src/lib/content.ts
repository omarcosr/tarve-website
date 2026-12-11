import { orderedNames } from "./docs/catalog";
import counter from "./playground/hero/Counter.tsx?raw";
import inbox from "./playground/hero/Inbox.tsx?raw";
import messages from "./playground/hero/messages.ts?raw";

export const snippets = {
  counter: counter.replace(/\n$/, ""),
  inbox: [
    { name: "Inbox.tsx", code: inbox.replace(/\n$/, "") },
    { name: "messages.ts", code: messages.replace(/\n$/, "") },
  ],
  install: `bun add @tarve/core
bun add -d typescript @types/bun`,
  tsconfig: `{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "jsx": "react-jsx",
    "jsxImportSource": "@tarve/core",
    "types": ["bun", "@tarve/core/assets"]
  }
}`,
  run: `# runs the source directly, no build step
bun app.tsx`,
  build: `# Windows → .exe with the native runtime embedded
bun run tarve build app.tsx --outfile dist/App.exe

# cross-compile for Linux x64, no Rust toolchain needed
bun run tarve build app.tsx --target linux-x64 --outfile dist/App`,
  dev: `# hot reload while you edit
bunx tarve dev app.tsx`,
  package: `# installers and archives, written in TypeScript with no external tools
bunx tarve package dist/App --format deb,tar --version 1.2.0
bunx tarve package app.tsx --format zip,msix --version 1.2.0 --publisher "Acme Inc."`,
  style: `<Column style={{
  background: "linear-gradient(180deg, #fbfaf6, #ece8dc)",
  borderColor: "#15140f",
  borderWidth: 1,
  radius: 4,
  boxShadow: { y: 1, blur: 2, color: "#15140f1f" },
  hover: {
    transform: "translateY(-2px)",
    boxShadow: { y: 10, blur: 24, color: "#15140f2e" },
  },
  transition: { all: { duration: 180, easing: "easeOut" } },
}} />`,
};

export const componentCount = orderedNames.length;

export const spec = [
  { label: "Runtime", value: "Bun 1.4+, Node.js 26.10+, txiki.js, Go", note: "TypeScript and TSX run directly, no build step in development" },
  { label: "Platforms", value: "Windows x64, Linux x64, Android", note: "desktop runtimes ship inside the npm package; APK and AAB from tarve build" },
  { label: "Layout", value: "Taffy", note: "retained Flexbox and Grid, updated incrementally" },
  { label: "Text", value: "Parley", note: "shaping, selection, IME composition, Unicode editing" },
  { label: "Rendering", value: "D3D11 / DXGI, Vello / WGPU, vello_cpu", note: "chosen per machine, with fallbacks" },
  { label: "Accessibility", value: "AccessKit", note: "UI Automation on Windows, AT-SPI on Linux, TalkBack on Android" },
  { label: "Components", value: String(componentCount), note: "each with a reference page and a live example" },
  { label: "Frames while idle", value: "0", note: "nothing is presented until something changes" },
  { label: "Output", value: "One executable", note: "per target, runtime embedded, cross-compiled; deb, tar.gz, zip and MSIX via tarve package" },
  { label: "Tooling", value: "create-tarve, @tarve/router, @tarve/test", note: "scaffolding, navigation, headless tests and a visual inspector" },
  { label: "Not included", value: "Chromium, the DOM, a CSS engine, React", note: "" },
  { label: "License", value: "Apache-2.0", note: "" },
];

const specValue = (label: string) => spec.find((row) => row.label === label)!.value;
const platforms = specValue("Platforms").split(", ");
const runtimes = specValue("Runtime").split(", ");
const renderers = specValue("Rendering").split(", ");

/** The spec's countable facts, as figures. */
export const figures = [
  { value: componentCount, label: "components", note: "exported from @tarve/core" },
  { value: 0, label: "frames while idle", note: "nothing is presented until something changes" },
  { value: 1, label: "executable per target", note: "runtime embedded, cross-compiled" },
  { value: platforms.length, label: "platforms", note: platforms.join(", ") },
  { value: runtimes.length, label: "runtimes", note: runtimes.join(", ") },
  { value: renderers.length, label: "renderers", note: renderers.join(", ") },
];

export const pipeline = [
  { tag: "01", title: "TSX", where: "Bun", body: "A view is a function that returns TSX, compiled against Tarve's own JSX runtime. React is not involved." },
  { tag: "02", title: "Diff", where: "Bun", body: "The reconciler compares the new tree with the last one and keeps only the nodes that changed." },
  { tag: "03", title: "Bridge", where: "Bun → Rust", body: "The mutations cross to the native runtime once. Nothing polls; both sides sleep between events." },
  { tag: "04", title: "Layout", where: "Taffy", body: "Flexbox and Grid on a retained tree, so a changed label does not re-measure the whole window." },
  { tag: "05", title: "Text", where: "Parley", body: "Shaping, line breaking, selection and IME composition for every Text, Input and TextArea." },
  { tag: "06", title: "Paint", where: "D3D11 · Vello · CPU", body: "The damaged region is painted and presented. Then the window goes quiet again." },
];

/**
 * `examples` are docs examples (src/lib/docs/examples) that run live in the tile, several as tabs;
 * `themes` runs the example in lightTheme and darkTheme side by side instead of the page's theme;
 * `align: "start"` marks an example that is a whole window, drawn from the top left, and `stretch`
 * one that spans its window's width (a number: only its top rows, such as a title bar). `code` comes
 * from the linked page, `rows` from native/src/accessibility.rs. `href` is the page that explains
 * the feature, when there is one. The order fills the grid without holes at three and two columns
 * (styles.css, .bento), with tiles side by side of about the same height.
 */
export const features: {
  title: string;
  body: string;
  href?: string;
  size?: "large" | "wide";
  examples?: string[];
  themes?: boolean;
  align?: "start";
  stretch?: true | number;
  code?: { file: string; lang: "tsx" | "sh"; code: string }[];
  rows?: [string, string][];
}[] = [
  { title: "Long lists", body: "VirtualList and DataGrid render only the rows in view. This grid holds 5,000 of them, sortable, with multiple selection.", href: "/docs/components/DataGrid", size: "large", examples: ["DataGrid"], stretch: true },
  {
    title: "Development",
    body: "Error overlay inside the window, same-window remount under bun --hot, and a frame-time graph.",
    href: "/docs/tooling",
    code: [
      { file: "terminal", lang: "sh", code: "bunx tarve dev app.tsx      # Bun\nnpx tarve dev app.tsx       # Node.js 26.10+\nbunx tarve run app.tsx      # no hot reload" },
      { file: "app.tsx", lang: "tsx", code: "const app = createApp(App, { frameOverlay: true }); // or TARVE_FRAME_OVERLAY=1\napp.setFrameOverlay(false);" },
    ],
  },
  {
    title: "Testing",
    body: "@tarve/headless renders any view to pixels or queries it by role, with no window, GPU or native binary.",
    href: "/docs/testing",
    code: [
      {
        file: "app.test.tsx",
        lang: "tsx",
        code: 'test("counts clicks", async () => {\n  const view = await render(<App />);\n  await fireEvent.click(view.getByRole("button", { name: "Increment" }));\n  expect(view.getByTestId("count").text).toBe("Count: 1");\n});',
      },
    ],
  },
  { title: "Themes", body: "Light and dark token sets in the shape of shadcn/ui, swappable at runtime without recreating the window.", href: "/docs/components/Calendar", size: "wide", examples: ["Calendar"], themes: true },
  {
    title: "Accessibility",
    body: "Every control is exposed through AccessKit to UI Automation on Windows, AT-SPI on Linux and TalkBack on Android.",
    rows: [
      ["Button", "Button"],
      ["TextArea", "MultilineTextInput"],
      ['Input type="password"', "PasswordInput"],
      ["Checkbox", "CheckBox"],
      ["Switch", "Switch"],
      ["Slider", "Slider"],
      ["Tabs", "TabList"],
      ["DataGrid", "Grid"],
      ["TreeView", "Tree"],
      ["Modal", "Dialog"],
      ["Resizable", "Splitter"],
      ["TitleBar", "TitleBar"],
    ],
  },
  { title: "Desktop APIs", body: "Application menus, global hotkeys, native file dialogs, custom title bars, window positioning, close interception.", href: "/docs/system", examples: ["AppMenuBar"], align: "start", stretch: 36 },
  { title: "Text editing", body: "Selection, clipboard with text, files and images, IME composition, undo and redo, grapheme-aware cursor movement.", href: "/docs/components/TextArea", examples: ["TextArea"] },
  { title: "Rich content", body: "Markdown, syntax-highlighted Code and Diff are native leaves, so a 10,000-line file is one node, not 10,000.", href: "/docs/components/Diff", examples: ["Diff", "Code", "Markdown"] },
];

export const workflow = [
  { tag: "01", title: "Write", body: "Install the package and point TypeScript's JSX at it. A view is a function that returns TSX; Fig. 1 is a whole program.", file: "tsconfig.json", lang: "tsx" as const, code: snippets.tsconfig },
  { tag: "02", title: "Run", body: "Bun runs the TSX source as it is, with no build step. tarve dev adds hot reload.", file: "terminal", lang: "sh" as const, code: `${snippets.run}\n\n${snippets.dev}` },
  { tag: "03", title: "Build", body: "tarve build compiles the app into one executable with the native runtime embedded, for Windows or Linux from either machine.", file: "terminal", lang: "sh" as const, code: snippets.build },
  { tag: "04", title: "Package", body: "tarve package turns the executable into deb, tar.gz, zip or MSIX, from the tarve field of package.json.", file: "terminal", lang: "sh" as const, code: snippets.package },
];

/** Plain text; `backticks` mark code. */
export const limits = [
  { title: "Not a browser", body: "Chromium, the DOM, a CSS engine and React are not included. An existing web app does not run in Tarve; views are written against its components.", href: "/docs" },
  { title: "Not on macOS yet", body: "macOS is not a supported target: the TypeScript side exists, but it has not been run or signed on a real Mac and the npm package ships no macOS runtime.", href: "/docs/shipping#macos" },
  { title: "Not the desktop, in this page", body: "Fig. 1 runs the CPU paint path in WebAssembly, with Inter and JetBrains Mono standing in for system fonts. IME composition, file dialogs, accessibility and window chrome stay desktop-only.", href: "/docs" },
  { title: "Not the desktop, on Android", body: "No tray, desktop widgets, native menus, several windows, or window position and size. A TSX app runs on QuickJS-ng unless it is built with `--runtime bun`.", href: "/docs/android" },
];

/** Plain text; `backticks` mark code. */
export const faq = [
  { q: "Is this Electron, or a web view?", a: "Neither. There is no Chromium, no DOM and no web view: a Rust runtime lays the window out with Taffy, shapes text with Parley and paints with D3D11, Vello or the CPU. The one exception is `app.webSignIn` on Android, which opens a sign-in page in the system WebView." },
  { q: "Do I need Rust?", a: "No. The npm package carries the Windows x64 and Linux x64 runtimes, so either target builds from either machine without a Rust toolchain. Rust, C or Zig only come in if you write a plugin with a native library of its own." },
  { q: "Which platforms does it run on?", a: "Windows x64, Linux x64 and Android. Every feature is tested end to end on Windows; on Linux it builds and passes the unit tests, and a few desktop features have not been run on a Linux desktop yet. macOS is not a supported target." },
  { q: "Is it React?", a: "No. TSX compiles against Tarve's own JSX runtime (`jsxImportSource: \"@tarve/core\"`) and reconciler; React is not involved. The theme tokens follow the shape of shadcn/ui." },
  { q: "Which runtimes can run an app?", a: "Bun 1.4+ and Node.js 26.10+ run, develop and build apps. txiki.js/QuickJS-ng builds executables and APKs of a few MB. Go apps use no JavaScript at all." },
  { q: "How large is an executable?", a: "It carries its JavaScript runtime. `examples/counter` is 154.6 MB on Windows with Bun, 100.6 MB with `--trim` and 70.1 MB with `--aot --trim`; a txiki.js build is a few MB." },
];
