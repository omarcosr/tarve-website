export interface Message {
  id: string;
  from: string;
  subject: string;
  body: string;
  when: string;
  folder: "inbox" | "archive";
  unread: boolean;
  starred: boolean;
}

export const messages: Message[] = [
  {
    id: "notes",
    from: "Lena Ortiz",
    subject: "Release notes draft",
    body:
      "The draft is in the shared folder. Could you read the " +
      "section on packaging before Friday? I rewrote the part " +
      "about installers and left two questions in the margin.",
    when: "Today",
    folder: "inbox",
    unread: false,
    starred: false,
  },
  {
    id: "nightly",
    from: "Build",
    subject: "Nightly build finished",
    body:
      "Windows x64, Linux x64 and Android built without " +
      "errors. The installer and the Debian package are " +
      "attached to the run.",
    when: "Today",
    folder: "inbox",
    unread: true,
    starred: false,
  },
  {
    id: "contrast",
    from: "Priya Nair",
    subject: "Dark theme contrast",
    body:
      "Muted text on cards is hard to read in the dark theme. " +
      "Can we compare it with the light theme before we ship? " +
      "Switch the window theme below this one to see it.",
    when: "Yesterday",
    folder: "inbox",
    unread: false,
    starred: true,
  },
  {
    id: "keys",
    from: "Jonas Berg",
    subject: "Keyboard support",
    body:
      "Tab moves the focus through the folders, the list and " +
      "the buttons, and Enter or Space presses what has the " +
      "focus. The slider takes the arrow keys.",
    when: "Monday",
    folder: "inbox",
    unread: true,
    starred: false,
  },
  {
    id: "icons",
    from: "Sam Okafor",
    subject: "Icons for the sidebar",
    body:
      "The folder icons are in. They are drawn as vector " +
      "paths, so they stay sharp at any scale and take the " +
      "text colour of the theme.",
    when: "Monday",
    folder: "inbox",
    unread: false,
    starred: false,
  },
  {
    id: "review",
    from: "Mei Chen",
    subject: "Notes from the design review",
    body:
      "We keep the sidebar narrow, show previews only in the " +
      "wide layout and let the reader's text size follow the " +
      "slider.",
    when: "Last week",
    folder: "archive",
    unread: false,
    starred: false,
  },
];
