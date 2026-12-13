import { Camera, Light, Mesh, Scene } from "@tarve/core";

let picked = "";

<Scene style={{ width: 400, height: 220, radius: 12 }} background="#0f1117" ambient={{ intensity: 300 }}>
  <Camera position={[0, 1.2, 6]} lookAt={[0, 0, 0]} />
  <Light type="directional" rotation={[-0.7, 0.5, 0]} intensity={7000} />
  <Mesh id="sphere" geometry={{ type: "sphere", radius: 0.7 }} position={[-2, 0, 0]}
    material={{ color: picked === "sphere" ? "tomato" : "#8ab4ff", roughness: 0.3 }}
    onClick={({ id }) => { picked = id; }} />
  <Mesh id="cylinder" geometry={{ type: "cylinder", radius: 0.6, height: 1.2 }}
    material={{ color: picked === "cylinder" ? "tomato" : "#2ecc9a", metallic: 0.6 }}
    onClick={({ id }) => { picked = id; }} />
  <Mesh id="capsule" geometry={{ type: "capsule", radius: 0.4, length: 0.8 }} position={[2, 0, 0]}
    material={{ color: picked === "capsule" ? "tomato" : "#d4a017", emissive: "#d4a017", emissiveIntensity: 0.4 }}
    onClick={({ id }) => { picked = id; }} />
</Scene>;
