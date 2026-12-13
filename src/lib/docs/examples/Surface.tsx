import { Icon, Row, Surface, Text } from "@tarve/core";

// A player, game engine or plugin presents into the box, e.g. app.surface("player").present(pixels, width, height).
let status = "Waiting for a producer";

<Surface id="player" style={{ width: 420, height: 236, radius: 12, padding: 16, justify: "end", background: "linear-gradient(135deg, #312e81, #0f172a)" }}
  onSurface={({ type, width, height, handleType }) => {
    if (type === "ready") status = `${handleType}: render at ${width}×${height} px`;
    else if (type === "resize") status = `Resized to ${width}×${height} px`;
  }}>
  <Row style={{ align: "center", gap: 8, padding: { left: 12, right: 12, top: 8, bottom: 8 }, radius: 8, background: "#00000099" }}>
    <Icon name="play" size={16} color="#ffffff" />
    <Text size={13} color="#ffffff">{status}</Text>
  </Row>
</Surface>;
