import { Window, createApp } from "@tarve/core";

const W = 600, H = 300;
let dpr = 1;

function App() {
  return (
    <Window title="Chart" width={640} height={340}>
      <canvas id="chart" width={Math.round(W * dpr)} height={Math.round(H * dpr)} style={{ width: W, height: H }} />
    </Window>
  );
}

const app = createApp(App);
await app.ready;
dpr = (await app.inspect()).scale;
app.update();

const ctx = app.canvas("chart").getContext("2d");
app.requestAnimationFrame(function frame(time) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // then draw in CSS px
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(W / 2 - 10 + Math.sin(time / 300) * 200, H / 2 - 10, 20, 20);
  app.requestAnimationFrame(frame);
});
