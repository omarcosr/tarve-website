import { Camera, Group, Light, Mesh, Scene } from "@tarve/core";

let tilted = false;

<Scene style={{ width: 400, height: 260, radius: 12 }} background="#0f1117" ambient={{ intensity: 300 }}
  onClick={() => { tilted = !tilted; }}>
  <Camera position={[0, 2, 5]} lookAt={[0, 0.5, 0]} />
  <Light type="directional" rotation={[-0.8, 0.4, 0]} intensity={7000} />
  <Group position={[0, 0.5, 0]} spin={[0, 0.5, 0]}>
    <Mesh geometry={{ type: "sphere", radius: 0.5 }} material={{ color: "#ffd166" }} />
    <Group rotation={[0, 0, tilted ? 0.6 : 0]} transition={{ duration: 300, easing: "ease-out" }}>
      <Mesh geometry={{ type: "box", size: [0.3, 0.3, 0.3] }} position={[1.4, 0, 0]} material={{ color: "#8ab4ff" }} />
    </Group>
  </Group>
</Scene>;
