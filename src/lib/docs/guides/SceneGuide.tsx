import { Text, Window, createApp } from "@tarve/core";

// 7 numbers per copy: x, y, z, rx, ry, rz, scale
const stars: number[] = [];
for (let i = 0; i < 120; i++) {
  const angle = (i / 120) * Math.PI * 2;
  stars.push(Math.cos(angle) * 3, 0.3 + (i % 6) * 0.25, Math.sin(angle) * 3, 0, 0, 0, 1);
}

let selected = false;
let status = "Drag to orbit, wheel to zoom, right-drag to pan";

function App() {
  return (
    <Window title="Scene" width={720} height={520}>
      <scene style={{ flex: 1, radius: 12 }} background="#0f1117" ambient={{ intensity: 300 }}
        onError={({ message }) => { status = message; }}>
        <camera position={[0, 2, 6]} lookAt={[0, 0.5, 0]} orbit={{ autoRotate: 0.2 }} />
        <light type="directional" rotation={[-0.8, 0.4, 0]} intensity={8000} shadows />
        <mesh geometry={{ type: "plane", size: [10, 10] }} material={{ color: "#2a2f3a" }} />
        <group position={[0, 0.5, 0]} spin={[0, 0.6, 0]}>
          <mesh geometry={{ type: "box" }} material={{ color: selected ? "tomato" : "#8ab4ff", roughness: 0.4 }}
            position={[selected ? 1 : 0, 0, 0]} transition={{ duration: 300, easing: "ease-out" }}
            onClick={() => { selected = !selected; }} />
        </group>
        <instances geometry={{ type: "sphere", radius: 0.05 }} material={{ color: "#ffd166", emissive: "#ffd166" }}
          instances={stars} onClick={({ index }) => { status = `Star ${index}`; }} />
      </scene>
      <Text size={13} style={{ padding: 8 }}>{status}</Text>
    </Window>
  );
}

const app = createApp(App);
await app.closed;
