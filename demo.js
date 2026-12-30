"use strict";

function createDemo() {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");

  function gradient(y, end, stops) {
    const fill = ctx.createLinearGradient(0, y, 0, end);
    for (const [position, color] of stops) fill.addColorStop(position, color);
    return fill;
  }

  function polygon(fill, points) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fill();
  }

  let seed = 420;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  ctx.fillStyle = gradient(0, 378, [[0, "#20243e"], [.48, "#584c7b"], [.8, "#ad7490"], [1, "#f3b18d"]]);
  ctx.fillRect(0, 0, 900, 380);
  const glow = ctx.createRadialGradient(672, 222, 19, 672, 222, 176);
  glow.addColorStop(0, "#ffd69580");
  glow.addColorStop(1, "#ffc39900");
  ctx.fillStyle = glow;
  ctx.fillRect(490, 46, 370, 327);
  ctx.fillStyle = "#ffdeb1";
  ctx.beginPath();
  ctx.arc(672, 222, 46, 0, Math.PI * 2);
  ctx.fill();

  for (let index = 0; index < 85; index++) {
    const x = random() * 900;
    const y = random() * 240;
    if (Math.hypot(x - 672, y - 222) < 52) continue;
    ctx.fillStyle = index % 4 === 0 ? "#f8dbbd90" : "#c2a8be60";
    ctx.fillRect(x, y, index % 4 === 0 ? 2 : 1, index % 4 === 0 ? 2 : 1);
  }

  for (const [x, y, w, h] of [[48, 166, 305, 23], [405, 102, 244, 13], [575, 262, 270, 18], [95, 254, 348, 28]]) {
    polygon("#be839469", [[x, y + h], [x + w * .18, y + h * .55], [x + w * .4, y], [x + w * .72, y + h * .35], [x + w, y + h]]);
  }
  ctx.fillStyle = gradient(344, 630, [[0, "#9b7189"], [.26, "#486079"], [.64, "#284b5e"], [1, "#222d44"]]);
  ctx.fillRect(0, 344, 900, 286);

  for (let index = 0; index < 670; index++) {
    const y = 351 + random() * 280;
    const x = random() * 900;
    const reflection = Math.abs(x - 672) < 17 + (y - 351) * .32;
    const colors = reflection ? ["#d9a09c91", "#ffc69892", "#b688a08a"] : ["#435f748d", "#73849b66", "#212e466d"];
    ctx.fillStyle = colors[index % colors.length];
    const distance = (y - 340) / 290;
    ctx.fillRect(x, y, 3 + random() * 45 * distance, 1 + random() * 3 * distance);
  }

  polygon("#434366", [[0, 339], [103, 329], [196, 312], [255, 321], [282, 302], [352, 319], [400, 313], [460, 335], [496, 349], [0, 359]]);
  polygon("#303751", [[900, 310], [857, 308], [828, 319], [786, 326], [753, 347], [900, 363]]);
  polygon("#34384c", [[0, 395], [144, 379], [293, 368], [380, 376], [410, 390], [346, 411], [254, 421], [202, 442], [0, 457]]);
  polygon("#20293d", [[0, 431], [187, 420], [254, 402], [355, 397], [398, 388], [379, 411], [320, 420], [284, 439], [197, 445], [0, 474]]);

  function house(x, y, w, h, color) {
    polygon("#3b2e44", [[x + w, y + h], [x + w + 23, y + h - 9], [x + w + 23, y - 6], [x + w, y + 3]]);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    polygon("#403147", [[x - 9, y + 6], [x + w * .47, y - 48], [x + w + 10, y + 6]]);
    polygon("#78475b", [[x + w * .47, y - 48], [x + w * .47 + 28, y - 54], [x + w + 31, y - 5], [x + w + 10, y + 6]]);
    ctx.fillStyle = "#342d40";
    ctx.fillRect(x + w * .55, y + h - 27, 16, 27);
    for (let column = 14; column < w - 13; column += 26) {
      ctx.fillStyle = "#553945";
      ctx.fillRect(x + column - 3, y + 17, 15, 20);
      ctx.fillStyle = (column % 3 === 1) ? "#ffcc83" : "#eca46d";
      ctx.fillRect(x + column, y + 20, 9, 14);
      ctx.fillStyle = "#8b5657";
      ctx.fillRect(x + column + 4, y + 20, 1, 14);
    }
  }

  house(324, 336, 46, 49, "#8c5a67");
  house(245, 320, 70, 71, "#9b626b");
  house(165, 303, 74, 97, "#ad7771");
  house(63, 326, 90, 91, "#886274");
  polygon("#493743", [[149, 434], [274, 418], [394, 462], [372, 473], [251, 444], [162, 453]]);
  polygon("#ae776c", [[149, 434], [274, 418], [399, 458], [379, 464], [251, 436], [160, 444]]);
  for (const [x, y] of [[172, 440], [218, 436], [272, 435], [320, 446], [371, 460]]) {
    ctx.fillStyle = "#3e3042";
    ctx.fillRect(x, y, 5, 23);
    ctx.fillStyle = "#b28c80";
    ctx.fillRect(x, y - 6, 5, 7);
  }

  ctx.strokeStyle = "#332c43";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(536, 490);
  ctx.lineTo(533, 276);
  ctx.lineTo(638, 488);
  ctx.moveTo(484, 488);
  ctx.lineTo(533, 276);
  ctx.stroke();
  polygon(gradient(298, 470, [[0, "#dfb598"], [1, "#b47f81"]]), [[527, 304], [520, 378], [531, 455], [457, 451], [472, 416], [495, 367]]);
  polygon(gradient(313, 448, [[0, "#e7bfa4"], [1, "#c98f88"]]), [[539, 314], [542, 449], [608, 441], [582, 395], [558, 355]]);
  polygon("#bc6778", [[531, 277], [573, 285], [536, 295]]);
  polygon("#342c43", [[448, 469], [481, 483], [593, 479], [653, 455], [635, 490], [610, 505], [497, 508], [465, 496]]);
  polygon("#b5796d", [[456, 474], [496, 488], [605, 483], [645, 467], [637, 478], [604, 492], [494, 498]]);
  polygon("#201f32", [[0, 519], [98, 510], [149, 528], [185, 555], [253, 568], [304, 607], [345, 630], [0, 630]]);
  polygon("#24273c", [[900, 517], [843, 526], [820, 551], [780, 562], [744, 583], [716, 630], [900, 630]]);

  function palm(x, y, scale, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * tilt, scale);
    ctx.strokeStyle = "#232538";
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-31, -88, 18, -173);
    ctx.stroke();
    ctx.translate(18, -173);
    for (const angle of [-1.6, -1.02, -.48, .1, .6, 1.24, 1.84]) {
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = angle < 0 ? "#2a3945" : "#242f40";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(49, -42, 113, 24);
      ctx.quadraticCurveTo(76, 8, 63, 12);
      ctx.lineTo(72, 4);
      ctx.lineTo(41, 5);
      ctx.lineTo(51, -4);
      ctx.quadraticCurveTo(30, 2, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  palm(58, 584, 1.5, 1);
  palm(856, 617, 1.38, -1);
  palm(814, 602, .85, -1);
  for (let index = 0; index < 125; index++) {
    const x = random() * 900;
    const y = 562 + random() * 68;
    if (x > 168 + (y - 562) * 2 && x < 820 - (y - 562)) continue;
    ctx.fillStyle = index % 2 ? "#424157" : "#33364b";
    ctx.fillRect(x, y, random() * 13 + 2, random() * 4 + 1);
  }

  return canvas;
}
