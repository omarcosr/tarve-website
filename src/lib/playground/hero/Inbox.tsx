import {
  Badge, Button, Column, Icon, Pressable, Progress, Row,
  Scroll, Sidebar, Slider, Switch, Tabs, Text, Toast, Window,
  createApp, theme, viewport, type ToastItem,
} from "@tarve/core";
import { messages, type Message } from "./messages";

const c = theme.colors;
const muted = c.mutedForeground;
const line = { borderColor: c.border };
const truncate = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

let folder = "inbox";
let filter = "all";
let openId = "notes";
let reading = false;
let collapsed: boolean | undefined;
let compact = false;
let textSize = 15;
let toasts: ToastItem[] = [];

function open(message: Message) {
  openId = message.id;
  message.unread = false;
  reading = true;
}

function archive(message: Message) {
  const from = message.folder;
  message.folder = from === "inbox" ? "archive" : "inbox";
  toasts = [{
    id: `${message.id}-${message.folder}`,
    title: from === "inbox" ? "Archived" : "Moved to Inbox",
    description: message.subject,
    action: {
      label: "Undo",
      onClick: () => {
        message.folder = from;
        toasts = [];
      },
    },
  }];
}

function MessageRow({ message }: { message: Message }) {
  const selected = message.id === openId;
  return (
    <Pressable
      control={{ role: "button", label: message.subject, selected }}
      onClick={() => open(message)}
      style={{
        gap: 3, radius: 6, padding: compact ? 7 : 10,
        background: selected ? c.muted : "#00000000",
        hover: { background: c.muted },
      }}
    >
      <Row gap={8} align="center">
        {message.unread ? (
          <Column style={{
            width: 7, height: 7, background: "#e4401c",
            dark: { background: "#ff5a30" },
          }} />
        ) : null}
        <Text weight={message.unread ? 700 : 500}
          style={{ flex: 1, ...truncate }}>{message.from}</Text>
        {message.starred ? <Icon name="star" size={13} /> : null}
        <Text size={12} color={muted}>{message.when}</Text>
      </Row>
      <Text size={13} style={truncate}>{message.subject}</Text>
      {compact ? null : (
        <Text size={12} color={muted} style={truncate}>
          {message.body}
        </Text>
      )}
    </Pressable>
  );
}

function Reader(props: { message: Message; back: boolean }) {
  const { message, back } = props;
  const star = () => (message.starred = !message.starred);
  return (
    <Column flex={1}
      style={{ minWidth: 0, borderWidth: { left: 1 }, ...line }}>
      <Row gap={6} padding={8}
        style={{ borderWidth: { bottom: 1 }, ...line }}>
        {back ? (
          <Button variant="ghost" size="sm"
            onClick={() => (reading = false)}>Back</Button>
        ) : null}
        <Button variant="outline" size="sm" onClick={star}>
          <Icon name="star" size={14} />
          {message.starred ? "Unstar" : "Star"}
        </Button>
        <Button variant="outline" size="sm"
          onClick={() => archive(message)}>
          {message.folder === "archive" ? "Move to Inbox" : "Archive"}
        </Button>
      </Row>
      <Scroll flex={1}>
        <Column gap={8} padding={18}>
          <Text size={18} weight={700}>{message.subject}</Text>
          <Text size={12} color={muted}>
            {message.from} · {message.when}
          </Text>
          <Text size={textSize}
            style={{ lineHeight: 1.55, margin: { top: 8 } }}>
            {message.body}
          </Text>
        </Column>
      </Scroll>
      <Row gap={12} align="center"
        padding={{ left: 18, right: 18, top: 8, bottom: 8 }}
        style={{ borderWidth: { top: 1 }, ...line }}>
        <Text size={12} color={muted}>Text size</Text>
        <Slider label="Text size" value={textSize}
          min={12} max={22} style={{ width: undefined, flex: 1 }}
          onValueChange={(size) => (textSize = size)} />
        <Text size={12} style={{ width: 36 }}>{textSize} px</Text>
      </Row>
    </Column>
  );
}

function App() {
  const wide = viewport().width >= 560;
  const inbox = messages.filter((m) => m.folder === "inbox");
  const unread = inbox.filter((m) => m.unread).length;
  const shown = messages.filter((m) =>
    folder === "starred" ? m.starred : m.folder === folder);
  const unreadShown = shown.filter((m) => m.unread);
  const listed = filter === "unread" ? unreadShown : shown;
  const current =
    shown.find((m) => m.id === openId) ?? shown[0];
  const count = (n: number) => (n ? ` ${n}` : "");
  const list = (
    <Scroll flex={1}>
      <Column gap={2} padding={{ right: 8 }}>
        {listed.map((m) => (
          <MessageRow key={m.id} message={m} />
        ))}
        {listed.length ? null : (
          <Text size={13} color={muted}>Nothing here.</Text>
        )}
      </Column>
    </Scroll>
  );

  return (
    <Window title="Mail" width={640} height={440}>
      <Row flex={1} align="stretch" style={{ minHeight: 0 }}>
        <Sidebar
          value={folder}
          collapsed={collapsed ?? !wide}
          width={176}
          header={<Text weight={700}>Mail</Text>}
          items={[
            {
              value: "inbox", label: "Inbox", icon: "mail",
              badge: unread ? <Badge>{unread}</Badge> : null,
            },
            { value: "starred", label: "Starred", icon: "star" },
            { value: "archive", label: "Archive", icon: "folder" },
          ]}
          footer={
            <Column gap={8} padding={6}>
              <Switch label="Compact list" checked={compact}
                onCheckedChange={(on) => (compact = on)} />
              <Text size={12} color={muted}>
                {inbox.length - unread} of {inbox.length} read
              </Text>
              <Progress label="Read" value={inbox.length - unread}
                max={Math.max(1, inbox.length)} />
            </Column>
          }
          onValueChange={(value) => {
            folder = value;
            reading = false;
          }}
          onCollapsedChange={(value) => (collapsed = value)}
        />
        {wide || !reading || !current ? (
          <Tabs
            value={filter}
            style={{
              flex: wide ? "0 0 236px" : 1, minWidth: 0, padding: 10,
            }}
            items={[
              {
                value: "all", content: list,
                label: `All${count(shown.length)}`,
              },
              {
                value: "unread", content: list,
                label: `Unread${count(unreadShown.length)}`,
              },
            ]}
            onValueChange={(value) => (filter = value)}
          />
        ) : null}
        {current && (wide || reading) ? (
          <Reader message={current} back={!wide} />
        ) : null}
      </Row>
      <Column portal gap={8} style={{
        position: "absolute", right: 12, bottom: 12,
        left: wide ? undefined : 12,
      }}>
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast}
            style={{ width: wide ? 320 : "100%" }}
            onDismiss={(id) => {
              toasts = toasts.filter((t) => t.id !== id);
            }} />
        ))}
      </Column>
    </Window>
  );
}

const app = createApp(App);
await app.ready;
await app.closed;
