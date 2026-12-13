import { Camera, Column, Instances, Light, Scene, Text } from "@tarve/core";

// 7 numbers per copy: x, y, z, rx, ry, rz, scale
const grid: number[] = [];
for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) grid.push(x * 0.6, 0, z * 0.6, 0, 0, 0, 0.4);
let picked: number | undefined;

<Column gap={8}>
  <Scene style={{ width: 400, height: 240, radius: 12 }} background="#0f1117" ambient={{ intensity: 300 }}>
    <Camera position={[0, 4, 5]} lookAt={[0, 0, 0]} orbit />
    <Light type="directional" rotation={[-0.9, 0.4, 0]} intensity={7000} />
    <Instances geometry={{ type: "box" }} material={{ color: "#8ab4ff" }} instances={grid}
      spin={[0, 0.3, 0]} onClick={({ index }) => { picked = index; }} />
  </Scene>
  <Text>{picked === undefined ? "Click a cube" : `Cube ${picked}`}</Text>
</Column>;
