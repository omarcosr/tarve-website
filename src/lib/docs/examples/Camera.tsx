import { Camera, Light, Mesh, Scene } from "@tarve/core";

<Scene style={{ width: 400, height: 260, radius: 12 }} background="#0f1117" ambient={{ intensity: 400 }}>
  <Camera projection="perspective" fov={40} position={[3, 2.5, 4]} lookAt={[0, 0.5, 0]}
    orbit={{ target: [0, 0.5, 0], minDistance: 2, maxDistance: 10 }} />
  <Light type="directional" rotation={[-0.8, 0.4, 0]} intensity={6000} />
  <Mesh geometry={{ type: "torus", radius: 0.7, tube: 0.25 }} position={[0, 0.5, 0]}
    material={{ color: "#ff6b5b", metallic: 0.2, roughness: 0.35 }} />
</Scene>;
