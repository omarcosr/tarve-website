export type Shot = { src: string; alt: string };

export type ShowcaseApp = {
  name: string;
  kind: string;
  body: string;
  tags: string[];
  shots: Shot[];
  links: { label: string; href: string }[];
  run?: string;
};

// Every picture is a frame Tarve rendered itself (app.capture), not a mock-up.
export const apps: ShowcaseApp[] = [
  {
    name: "Termio",
    kind: "SSH terminal",
    body:
      "An SSH client for slow and distant links: hosts and jump hosts, split panes, SFTP, port forwarding, an encrypted keychain and sync. Ships for Windows, Linux and Android from one TSX code base.",
    tags: ["Terminal grid", "Split panes", "Secure storage", "Android"],
    shots: [
      { src: "/showcase/termio.webp", alt: "Termio host list with a sidebar of hosts, snippets, keychain and forwarding" },
      { src: "/showcase/termio-split.webp", alt: "Termio with two PowerShell sessions side by side" },
    ],
    links: [{ label: "Source", href: "https://github.com/omarcosr/Termio" }],
  },
  {
    name: "YouTube Music",
    kind: "Music player",
    body:
      "Home feed, search, albums, playlists, a play queue, synced lyrics and Google sign-in. Streams audio with <audio>, answers the media keys and keeps playing from the tray. Also written in Go against the same runtime.",
    tags: ["<audio>", "Media keys", "Tray", "Installer", "Go port"],
    shots: [{ src: "/showcase/youtube-music.webp", alt: "YouTube Music client showing Quick picks and an Autumn shelf of album covers" }],
    links: [
      { label: "Download", href: "https://github.com/omarcosr/youtube-music/releases/latest" },
      { label: "TSX source", href: "https://github.com/omarcosr/youtube-music" },
      { label: "Go source", href: "https://github.com/omarcosr/youtube-music/tree/main/go" },
    ],
  },
];
