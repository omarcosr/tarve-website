import { Path2D } from "@tarve/core";

const check = new Path2D("M108 100l14 14 28-32");

<canvas width={320} height={200} ariaLabel="Release badge" onDraw={(ctx) => {
  const sky = ctx.createLinearGradient(0, 0, 320, 200);
  sky.addColorStop(0, "#1e3a8a");
  sky.addColorStop(1, "#9333ea");
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.roundRect(10, 10, 300, 180, 16);
  ctx.fill();

  ctx.shadowColor = "#00000080";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(check);

  ctx.font = "600 24px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText("Shipped", 160, 160);
}} />;
