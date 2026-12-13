import { Camera, Light, Mesh, Model, Scene } from "@tarve/core";

<Scene style={{ width: 400, height: 260, radius: 12 }} background="#1b1f2a" ambient={{ intensity: 250 }}>
  <Camera position={[3.2, 2.2, 4.2]} lookAt={[0, 0.8, 0]} fov={45} orbit={{ target: [0, 0.8, 0] }} />
  <Light type="directional" intensity={6000} rotation={[-0.9, 0.6, 0]} shadows />
  <Mesh geometry={{ type: "plane", size: [14, 14] }} material={{ color: "#2b3242", roughness: 0.9 }} />
  <Model src="models/Fox.glb" scale={0.02} animation={{ clip: "Survey", speed: 1 }}
    onLoad={({ clips }) => console.log(clips)}
    onError={({ message }) => console.error(message)} />
</Scene>;
