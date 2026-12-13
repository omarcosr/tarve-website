import { Camera, Light, Mesh, Scene } from "@tarve/core";

<Scene style={{ width: 400, height: 260, radius: 12 }} background="#0f1117" ambient={{ intensity: 300 }}>
  <Camera position={[0, 2, 5]} lookAt={[0, 0.5, 0]} orbit={{ autoRotate: 0.2 }} />
  <Light type="directional" rotation={[-0.8, 0.4, 0]} intensity={8000} shadows />
  <Mesh geometry={{ type: "plane", size: [8, 8] }} material={{ color: "#2a2f3a" }} />
  <Mesh geometry={{ type: "box" }} position={[0, 0.5, 0]} spin={[0, 0.6, 0]} material={{ color: "#8ab4ff", roughness: 0.4 }} />
</Scene>;
