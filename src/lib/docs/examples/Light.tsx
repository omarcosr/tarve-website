import { Camera, Light, Mesh, Scene } from "@tarve/core";

<Scene style={{ width: 400, height: 260, radius: 12 }} background="#0b0d12" ambient={{ intensity: 40 }}>
  <Camera position={[0, 2.2, 5]} lookAt={[0, 0.4, 0]} />
  <Light type="directional" color="#c8d4ff" intensity={1500} rotation={[-0.9, 0.5, 0]} />
  <Light type="point" color="#ffb36b" intensity={60000} range={8} position={[-1.2, 1.6, 1]} shadows />
  <Mesh geometry={{ type: "plane", size: [8, 8] }} material={{ color: "#2a2f3a", roughness: 0.9 }} />
  <Mesh geometry={{ type: "sphere", radius: 0.5 }} position={[0.4, 0.5, 0]} material={{ color: "#e5e7eb", roughness: 0.25 }} />
</Scene>;
