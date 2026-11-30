export const width = 960;
export const height = 540;

const palette = {
  background: '#101626',
  card: '#1a2437',
  edge: '#384764',
  ink: '#f1f5ff',
  muted: '#aebbd2',
  accent: '#7de0ce',
  alternate: '#e9aa72',
  danger: '#ff8c95',
};

const clamp = (value) => Math.min(1, Math.max(0, value));
const range = (time, start, end) => clamp((time - start) / (end - start));
const ease = (value) => value * value * (3 - 2 * value);
const blend = (start, end, value) => start + (end - start) * value;

function createDrawing(ctx, time, theme, media) {
  function box(x, y, w, h, fill, stroke, radius = 16) {
    if (w <= 0 || h <= 0) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2));
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function text(value, x, y, size = 23, color = theme.ink, align = 'left', maxWidth = 780) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${size}px "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", system-ui, sans-serif`;
    ctx.fillText(String(value ?? ''), x, y, maxWidth);
  }

  function line(points, color = theme.edge, weight = 2) {
    if (points.length < 2) return;
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function dot(x, y, radius, color = theme.accent) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function window(slot, x, y, w, h, color = theme.accent) {
    box(x, y, w, h, theme.background, theme.edge, 10);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 8);
    ctx.clip();
    const source = media[slot];
    const sw = source?.videoWidth || source?.naturalWidth || source?.width;
    const sh = source?.videoHeight || source?.naturalHeight || source?.height;
    if (sw && sh && (source.readyState === undefined || source.readyState >= 2)) {
      const scale = Math.min(w / sw, h / sh);
      ctx.drawImage(source, x + (w - sw * scale) / 2, y + (h - sh * scale) / 2, sw * scale, sh * scale);
    } else {
      const phase = time * (1.8 + slot * 0.16) + slot * 0.19;
      const points = Array.from({length: 25}, (_, i) => {
        const offset = i / 24;
        const ridge = Math.sin(offset * 6.3 + phase * 3) * 0.16;
        return [x + offset * w, y + h * (0.56 + ridge - offset * 0.17)];
      });
      ctx.globalAlpha *= 0.22;
      for (let i = 1; i < 5; i++) {
        line([[x, y + h * i / 5], [x + w, y + h * i / 5]], color, 1);
      }
      ctx.globalAlpha *= 3.5;
      line(points, color, 2);
      const point = points[Math.floor((phase % 1) * (points.length - 1))];
      dot(...point, 4, color);
    }
    ctx.restore();
  }

  return {ctx, box, text, line, dot, window, theme, time};
}

function grid(d, {labels, expandLast, clearFocus}) {
  const {box, text, window, theme, time} = d;
  const active = Math.min(labels.length - 1, Math.floor(range(time, 0.22, 0.76) * labels.length));
  labels.forEach((label, i) => {
    const x = 69 + i % 3 * 278;
    const y = 146 + Math.floor(i / 3) * 160 - (1 - ease(range(time, i * 0.035, 0.2 + i * 0.035))) * 18;
    const highlighted = i === active && time > 0.17 && (!clearFocus || time < 0.86);
    box(x, y, 266, 146, theme.card, highlighted ? theme.accent : theme.edge);
    window(i, x + 12, y + 12, 242, 97, highlighted ? theme.accent : theme.muted);
    text(label, x + 15, y + 126, 19, highlighted ? theme.accent : theme.ink, 'left', 236);
  });
  if (expandLast && time > 0.83) {
    const size = ease(range(time, 0.83, 0.98));
    const x = blend(69 + active % 3 * 278, 69, size);
    const y = blend(146 + Math.floor(active / 3) * 160, 146, size);
    const w = blend(266, 822, size);
    const h = blend(146, 305, size);
    box(x, y, w, h, theme.card, theme.accent);
    window(active, x + 12, y + 12, w - 24, h - 52);
    text(labels[active], x + 15, y + h - 20, 20, theme.accent, 'left', w - 30);
  }
}

function dual(d, {labels, equalWidths, textOnly}, blind = false) {
  const {box, text, window, time, theme} = d;
  const shift = blind ? 0.32 + ease(range(time, 0.36, 0.64)) * 0.68
    : ease(range(time, 0.35, 0.65));
  const emphasis = blind ? Math.sin(Math.PI * range(time, 0.13, 0.72)) * (shift < 0.5 ? 1 : -1)
    : 1 - 2 * shift;
  const leftWidth = 400 + 41 * emphasis;
  const reveal = blind && time >= 0.78;
  const compare = equalWidths;
  const widths = compare ? [400, 400] : [leftWidth, 800 - leftWidth];
  const showWindow = !textOnly;
  for (const i of [0, 1]) {
    const w = widths[i];
    const x = i === 0 ? 69 : 89 + widths[0];
    const focused = !compare && (i === 0 ? emphasis > 0.05 : emphasis < -0.05);
    box(x, 163, w, 253, theme.card, focused ? theme.accent : theme.edge);
    if (showWindow) window(i, x + 15, 178, w - 30, 184, i ? theme.alternate : theme.accent);
    text(labels[reveal ? i + 2 : i], x + 18, showWindow ? 389 : 290,
      showWindow ? 24 : 35, focused ? theme.accent : theme.ink, 'left', w - 36);
  }
  if (!blind && labels[2] && time > 0.56) text(labels[2], 480, 451, 20, theme.muted, 'center');
}

function pipeline(d, {labels, holdLabel}) {
  const {box, text, line, dot, theme, time} = d;
  const span = 820 / labels.length;
  const active = range(time, 0.08, 0.86) * (labels.length - 1);
  const y = 272;
  line([[69 + span / 2, y], [889 - span / 2, y]]);
  line([[69 + span / 2, y], [69 + span / 2 + span * active, y]], theme.accent, 3);
  labels.forEach((label, i) => {
    const x = 69 + i * span;
    const reached = i <= active + 0.1;
    const color = reached ? theme.accent : theme.muted;
    dot(x + span / 2, y, 7, color);
    box(x + 8, 304, span - 16, 78, theme.card, reached ? theme.accent : theme.edge);
    text(label, x + span / 2, 343, 22, color, 'center', span - 32);
  });
  if (holdLabel && time >= 0.28 && time < 0.69) {
    text(holdLabel, 480, 200, 24, theme.alternate, 'center');
  }
}

function workspace(d, {labels}) {
  const {box, text, window, time, theme} = d;
  box(69, 145, 820, 304, theme.card, theme.edge);
  window(0, 89, 167, 528, 260);
  text(labels[0], 644, 201, 24);
  labels.slice(1).forEach((label, i) => {
    const shown = time >= 0.13 + i * 0.21;
    box(644, 231 + i * 63, 219, 47, theme.background, shown ? theme.accent : theme.edge, 10);
    if (shown) text(label, 659, 254 + i * 63, 21, theme.accent, 'left', 182);
  });
}

function carousel(d, {labels}) {
  const {box, text, window, theme, time} = d;
  const focus = Math.min(2, Math.floor(range(time, 0.05, 0.91) * 3));
  for (const delta of [-1, 1, 0]) {
    const i = (focus + delta + 3) % 3;
    const x = 480 + delta * 290;
    const w = delta ? 236 : 380;
    const h = delta ? 187 : 250;
    box(x - w / 2, 295 - h / 2, w, h, theme.card, delta ? theme.edge : theme.accent);
    window(i, x - w / 2 + 12, 307 - h / 2, w - 24, h - 56);
    text(labels[i], x, 295 + h / 2 - 22, 21, delta ? theme.muted : theme.ink, 'center', w - 26);
  }
}

function numbers(d, {labels, values = [], units = []}, barMode = false) {
  const {box, text, line, theme, time} = d;
  const sharedMax = Math.max(1, ...values);
  if (barMode) {
    for (let i = 0; i <= 4; i++) {
      const x = 277 + 123 * i;
      line([[x, 193], [x, 398]]);
      text(Math.round(sharedMax * i / 4), x, 422, 16, theme.muted, 'center');
    }
  }
  const w = 820 / labels.length;
  labels.forEach((label, i) => {
    const value = values[i] ?? 0;
    const animated = value * ease(range(time, 0.14 + i * 0.13, 0.53 + i * 0.13));
    const color = i % 2 ? theme.alternate : theme.accent;
    if (barMode) {
      const y = 221 + i * 96;
      text(label, 74, y + 21, 24, theme.ink, 'left', 180);
      box(277, y, 492 * animated / sharedMax, 44, color, undefined, 8);
      text(Math.round(animated), 857, y + 22, 22, color, 'right');
    } else {
      const x = 69 + i * w;
      const unit = units[i] ?? '';
      box(x + 6, 184, w - 12, 222, theme.card, theme.edge);
      text(label, x + w / 2, 233, 23, theme.muted, 'center', w - 32);
      text(Math.round(animated) + unit, x + w / 2, 324, 71, color, 'center', w - 30);
    }
  });
}

function evidence(d, {labels, values = [], captionAt = 0.05}) {
  const {box, text, window, theme, time} = d;
  box(69, 165, 820, 255, theme.card, theme.edge);
  const amount = values[0];
  const heading = amount === undefined ? labels[0] : Math.round(amount * ease(range(time, 0.1, 0.69)));
  text(heading, 95, 265, amount === undefined ? 40 : 79, theme.accent, 'left', 278);
  if (time > 0.31) text(labels[1], 96, 331, 25, theme.ink, 'left', 270);
  window(0, 401, 183, 469, 182);
  if (time > captionAt) text(labels[2], 402, 389, 20, theme.muted, 'left', 465);
}

function strike(d, {labels}) {
  const {box, text, line, theme, time} = d;
  const split = labels.length === 3 ? 1 : Math.ceil(labels.length / 2);
  labels.forEach((label, i) => {
    const old = i < split;
    const x = old ? 69 : 497;
    const y = 169 + (old ? i : i - split) * 81;
    const changed = range(time, 0.22 + i * 0.035, 0.35 + i * 0.035);
    if (!old && time < 0.48 + (i - split) * 0.1) return;
    box(x, y, 391, 68, theme.card, old ? theme.edge : theme.accent);
    text(label, x + 17, y + 34, 23, old && changed > 0.85 ? theme.muted : theme.ink, 'left', 356);
    if (old && changed > 0) line([[x + 14, y + 34], [x + 14 + changed * 358, y + 34]], theme.danger, 3);
  });
}

function flip(d, {labels}) {
  const {ctx, box, text, line, theme, time} = d;
  const index = Math.min(labels.length - 1, Math.floor(time * labels.length));
  const progress = time === 1 ? 1 : (time * labels.length) % 1;
  const scale = index === 0 ? 1 : blend(0.08, 1, ease(range(progress, 0, 0.24)));
  ctx.save();
  ctx.translate(480, 260);
  ctx.scale(1, scale);
  box(-104, -95, 208, 190, theme.card, theme.accent);
  line([[-103, 0], [103, 0]], theme.edge);
  text(String(index + 1).padStart(2, '0'), 0, 3, 94, theme.accent, 'center');
  ctx.restore();
  text(labels[index], 480, 409, 29, theme.ink, 'center');
}

function review(d, {labels}) {
  const {box, text, window, line, dot, theme, time} = d;
  box(69, 145, 525, 310, theme.card, theme.edge);
  window(0, 85, 160, 493, 224);
  text(labels[0], 89, 408, 21);
  line([[88, 435], [572, 435]]);
  dot(89 + time * 482, 435, 5);
  labels.slice(1).forEach((label, i) => {
    const x = 617, y = 147 + i * 101;
    const shown = time >= 0.14 + i * 0.21;
    box(x, y, 272, 82, theme.card, shown ? theme.accent : theme.edge);
    if (shown) text(label, x + 16, y + 42, 23, theme.ink, 'left', 240);
  });
}

function ledger(d, {labels, values = []}) {
  const {box, text, theme, time} = d;
  const [left, right, ...items] = labels;
  const total = [0, 0];
  text(left, 627, 148, 19, theme.accent, 'right', 200);
  text(right, 847, 148, 19, theme.alternate, 'right', 200);
  items.forEach((label, i) => {
    const y = 173 + 62 * i;
    const shown = time >= i * 0.16;
    box(69, y, 820, 53, theme.card, theme.edge, 9);
    text(label, 90, y + 26, 22);
    for (const col of [0, 1]) {
      const value = values[i * 2 + col] ?? 0;
      total[col] += value;
      if (shown) text(`${value} 分钟`, 627 + col * 220, y + 26, 23,
        col ? theme.alternate : theme.accent, 'right');
    }
  });
  const y = 181 + 62 * items.length;
  if (time > 0.62) {
    box(69, y, 820, 59, theme.card, theme.accent, 9);
    text('合计', 90, y + 28, 23);
    total.forEach((value, i) => text(`${value} 分钟`, 627 + i * 220, y + 29, 24,
      i ? theme.alternate : theme.accent, 'right'));
  }
}

function parallel(d, {labels, focusSequence}) {
  const {box, text, window, theme, time} = d;
  const active = Math.min(labels.length - 1, Math.floor(time * labels.length));
  const columns = labels.length === 4 ? 2 : labels.length;
  const w = (820 - (columns - 1) * 12) / columns;
  const h = columns === 2 && labels.length > 2 ? 145 : 250;
  labels.forEach((label, i) => {
    const x = 69 + (i % columns) * (w + 12);
    const y = 151 + Math.floor(i / columns) * (h + 11);
    const focused = focusSequence && active === i;
    const color = i % 2 === 0 ? theme.accent : theme.alternate;
    box(x, y, w, h, theme.card, focused ? color : theme.edge);
    window(i, x + 12, y + 12, w - 24, h - 62, color);
    const amount = ease(range(time, i * 0.06, 0.62 + i * 0.12));
    text(label, x + 12, y + h - 33, 20, focused ? color : theme.ink, 'left', w - 24);
    box(x + 12, y + h - 15, w - 24, 4, theme.edge);
    box(x + 12, y + h - 15, (w - 24) * amount, 4, color);
  });
}

function badge(d, {labels}) {
  const {box, text, window, theme, time} = d;
  window(0, 69, 145, 820, 311);
  if (labels[0]) {
    box(655, 161, 214, 44, theme.card, theme.accent, 10);
    text(labels[0], 762, 182, 19, theme.accent, 'center', 193);
  }
  if (labels.length > 1) {
    const steps = labels.slice(1);
    const index = Math.min(steps.length - 1, Math.floor(time * steps.length));
    box(89, 161, 211, 44, theme.card, theme.edge, 10);
    text(steps[index], 105, 182, 19, theme.ink, 'left', 177);
  }
}

function reveal(d, {labels}) {
  const {box, text, theme, time} = d;
  const w = 820 / labels.length;
  labels.forEach((label, i) => {
    const arrived = time >= 0.12 + i * 0.17;
    const x = 69 + i * w;
    box(x + 6, 196, w - 12, 196, theme.card, arrived ? theme.accent : theme.edge);
    if (arrived) text(label, x + w / 2, 294, 26, theme.ink, 'center', w - 32);
  });
}

function paths(d, {labels, twoArcs}) {
  const {line, text, dot, time, theme} = d;
  const start = 123, end = 837, y = 326;
  const amount = ease(range(time, 0.1, 0.93));
  line([[start, y], [end, y]], theme.edge, 3);
  line([[start, y], [blend(start, end, amount), y]], theme.accent, 3);
  const arc = (r, direction) => [blend(start, end, r), y + direction * Math.sin(r * Math.PI) * 125];
  const drawArc = (direction, startTime, color) => {
    const fraction = ease(range(time, startTime, 0.92));
    const points = Array.from({length: 40}, (_, i) => arc(fraction * i / 39, direction));
    if (fraction > 0) {
      line(points, color, 3);
      dot(...points.at(-1), 5, color);
    }
  };
  drawArc(-1, 0.28, theme.alternate);
  if (twoArcs) {
    drawArc(1, 0.39, theme.accent);
    [labels[1], labels[2]].forEach((label, i) =>
      text(label, 480, i ? 468 : 181, 23, i ? theme.accent : theme.alternate, 'center'));
  } else {
    labels.slice(1, -1).forEach((label, i) => {
      const x = blend(start, end, (i + 1) / (labels.length - 1));
      dot(x, y, 4);
      text(label, x, y + 34, 21, theme.muted, 'center', 128);
    });
  }
  for (const [i, x] of [[0, start], [labels.length - 1, end]]) {
    dot(x, y, 7);
    text(labels[i], x, y + 44, 22, theme.ink, 'center', 145);
  }
}

function mapping(d, {labels, shiftLinks}) {
  const {box, text, line, dot, theme, time} = d;
  const n = Math.floor(labels.length / 2);
  const w = 820 / n;
  const swap = shiftLinks && time > 0.55;
  for (let i = 0; i < n; i++) {
    const x = 69 + i * w, center = x + w / 2;
    const target = swap ? (i + 1) % n : i;
    const targetCenter = 69 + target * w + w / 2;
    const shown = time >= 0.17 + i * 0.14;
    line([[center, 242], [center, 278], [targetCenter, 299], [targetCenter, 339]],
      shown ? theme.accent : theme.edge, 2);
    if (shown) dot(targetCenter, 339, 4);
  }
  labels.forEach((label, i) => {
    const x = 69 + i % n * w, y = i < n ? 159 : 339;
    box(x + 6, y, w - 12, 82, theme.card, theme.edge);
    text(label, x + w / 2, y + 41, 22, theme.ink, 'center', w - 30);
  });
}

function tree(d, {labels}) {
  const {box, text, line, theme, time} = d;
  box(69, 240, 247, 90, theme.card, theme.accent);
  text(labels[0], 192, 286, 25, theme.ink, 'center', 211);
  labels.slice(1).forEach((label, i) => {
    const y = 154 + i * 96;
    const shown = time > 0.14 + i * 0.2;
    if (shown) line([[316, 285], [365, 285], [365, y + 36], [425, y + 36]], theme.accent, 2);
    box(425, y, 464, 72, theme.card, shown ? theme.accent : theme.edge);
    if (shown) text(label, 450, y + 37, 24, theme.ink, 'left', 412);
  });
}

function inset(d, {labels}) {
  const {box, text, window, time, theme} = d;
  box(69, 148, 820, 312, theme.card, theme.edge);
  window(0, 82, 160, 794, 258);
  text(labels[0], 86, 439, 20);
  if (time > 0.18) {
    const x = blend(906, 558, ease(range(time, 0.18, 0.41)));
    box(x, 260, 308, 150, theme.card, theme.accent);
    window(1, x + 9, 269, 290, 105, theme.alternate);
    text([labels[1], labels[2]].filter(Boolean).join(' · '), x + 12, 392, 17, theme.ink, 'left', 278);
  }
}

function rows(d, {labels, values = []}, style) {
  const {box, text, dot, theme, time} = d;
  const h = Math.min(77, 304 / labels.length);
  labels.forEach((label, i) => {
    const y = 148 + i * h;
    const shown = time >= i * 0.12;
    box(69, y, 820, h - 8, theme.card, shown ? theme.edge : theme.background, 11);
    if (!shown) return;
    text(style === 'letters' ? String.fromCharCode(65 + i) : i + 1,
      96, y + (h - 8) / 2, 21, theme.accent);
    text(label, 133, y + (h - 8) / 2, 24, theme.ink, 'left', 530);
    if (style === 'ranking') {
      text(`+ ${values[i * 2] ?? 0}`, 724, y + (h - 8) / 2, 23, theme.accent, 'right');
      text(`累计 ${values[i * 2 + 1] ?? 0}`, 865, y + (h - 8) / 2, 21, theme.muted, 'right');
    } else if (style === 'toggles') {
      box(799, y + (h - 36) / 2, 63, 28, theme.accent);
      dot(847, y + (h - 8) / 2, 10, theme.background);
    }
  });
}

function timeline(d, {labels}) {
  const {box, text, line, dot, theme, time} = d;
  const first = 139, last = 821;
  const current = ease(range(time, 0.12, 0.9));
  line([[first, 302], [last, 302]]);
  line([[first, 302], [blend(first, last, current), 302]], theme.accent, 3);
  labels.forEach((label, i) => {
    const ratio = labels.length === 1 ? 0 : i / (labels.length - 1);
    const x = blend(first, last, ratio), y = i % 2 ? 333 : 210;
    const reached = ratio <= current + 0.05;
    dot(x, 302, 6, reached ? theme.accent : theme.edge);
    if (reached) {
      box(x - 70, y, 140, 59, theme.card, theme.edge);
      text(label, x, y + 30, 19, theme.ink, 'center', 122);
    }
  });
}

function orbit(d, {labels}) {
  const {ctx, box, text, window, theme, time} = d;
  window(0, 294, 167, 372, 244);
  text(labels[0], 480, 437, 23, theme.ink, 'center');
  const outward = ease(range(time, 0.52, 0.9));
  const inward = 1 - ease(range(time, 0.02, 0.29));
  labels.slice(1).forEach((label, i, list) => {
    const angle = i / list.length * Math.PI * 2 - 0.6;
    const x = 480 + Math.cos(angle) * (307 + 118 * inward + 260 * outward);
    const y = 285 + Math.sin(angle) * (127 + 30 * inward + 100 * outward);
    ctx.save();
    ctx.globalAlpha = (1 - inward) * (1 - outward);
    ctx.translate(x, y);
    ctx.rotate((i % 2 ? -1 : 1) * 0.065);
    box(-75, -25, 150, 50, theme.card, theme.accent, 10);
    text(label, 0, 0, 17, theme.ink, 'center', 130);
    ctx.restore();
  });
}

function wireframe(d, {labels, values = []}) {
  const {ctx, line, text, theme, time} = d;
  const points = [[159, 250], [359, 168], [562, 241], [361, 327], [159, 250]];
  const layer = (offset, fraction) => {
    for (let i = 0; i < 4; i++) {
      const [x, y] = points[i], [a, b] = points[i + 1];
      const p = clamp(fraction * 4 - i);
      if (p > 0) line([[x, y + offset], [blend(x, a, p), blend(y, b, p) + offset]], theme.accent, 3);
    }
  };
  layer(94, ease(range(time, 0.06, 0.37)));
  layer(0, ease(range(time, 0.27, 0.57)));
  const support = ease(range(time, 0.32, 0.62));
  points.slice(0, 4).forEach(([x, y]) => line([[x, y + 94], [x, y + 94 * (1 - support)]], theme.edge));
  const amount = clamp((values[0] ?? 0) / 100) * ease(range(time, 0.45, 0.86));
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(744, 297, 67, 0, Math.PI * 2);
  ctx.strokeStyle = theme.edge;
  ctx.stroke();
  if (amount > 0) {
    ctx.beginPath();
    ctx.arc(744, 297, 67, -Math.PI / 2, Math.PI * (amount * 2 - 0.5));
    ctx.strokeStyle = theme.alternate;
    ctx.stroke();
  }
  text(`${Math.round(amount * 100)}%`, 744, 298, 37, theme.ink, 'center');
  text(labels[0], 360, 452, 21, theme.muted, 'center');
  text(labels[1], 744, 396, 21, theme.muted, 'center');
}

function reskin(d, {labels}) {
  const {ctx, box, line, dot, text, window, time, theme} = d;
  const colors = [theme.muted, theme.accent, theme.alternate, theme.danger];
  const index = Math.min(3, Math.floor(time * 4));
  const positions = Array.from({length: 23}, (_, i) => {
    const x = 189 + i * 24;
    return [x, 309 - Math.sin(time * Math.PI * 4 + i * 0.22) * 69];
  });
  box(69, 149, 820, 292, theme.card, colors[index]);
  window(0, 88, 166, 782, 214, colors[index]);
  ctx.save();
  ctx.globalAlpha = 0.8;
  line(positions, colors[index], index ? 6 : 2);
  dot(...positions[Math.floor(time * (positions.length - 1))], 9, colors[index]);
  ctx.restore();
  text(labels[index], 480, 409, 25, colors[index], 'center');
}

function pairing(d, {labels}) {
  const {box, text, line, theme, time} = d;
  const midway = 0.42;
  const inputColors = [theme.accent, theme.alternate, theme.danger];
  labels.slice(0, 3).forEach((label, i) => {
    const x = 170 + i * 310;
    const shown = time > 0.08 + i * 0.1;
    box(x - 88, 153, 176, 58, theme.card, shown ? inputColors[i] : theme.edge);
    if (shown) text(label, x, 184, 22, inputColors[i], 'center', 155);
  });
  labels.slice(3, 6).forEach((label, i) => {
    const x = 170 + i * 310;
    if (time < midway + i * 0.1) return;
    const left = 170 + i * 310;
    const right = 170 + ((i + 1) % 3) * 310;
    line([[left, 211], [x, 300]], inputColors[i], 2);
    line([[right, 211], [x, 300]], inputColors[(i + 1) % 3], 2);
    box(x - 88, 301, 176, 112, theme.card, inputColors[i]);
    text(label, x, 356, 22, theme.ink, 'center', 153);
  });
}

const recipes = {
  grid, dual, pipeline, workspace, carousel, bars: (drawing, scene) => numbers(drawing, scene, true), metrics: numbers,
  evidence, strike, flip, review, ledger, parallel, badge, reveal, paths,
  mapping, tree, inset, blind: (drawing, item) => dual(drawing, item, true),
  rank: (drawing, scene) => rows(drawing, scene, 'ranking'),
  switches: (drawing, scene) => rows(drawing, scene, 'toggles'),
  checklist: (drawing, scene) => rows(drawing, scene, 'letters'),
  timeline, orbit, wireframe,
  reskin, pairing,
};

/** Draw a single frame. Progress is normalized from 0 to 1. */
export function renderFrame(ctx, scene, progress) {
  if (!Number.isFinite(progress)) throw new TypeError('Progress must be a finite number.');
  const {layout, title = '', labels, media = [], theme: colors} = scene;
  if (!Object.hasOwn(recipes, layout)) throw new RangeError('Unknown layout.');
  if (!Array.isArray(labels) || labels.length === 0) throw new TypeError('Supply at least one label.');
  const theme = {...palette, ...colors};
  const draw = createDrawing(ctx, clamp(progress), theme, media);
  ctx.save();
  try {
    ctx.setTransform(ctx.canvas.width / width, 0, 0, ctx.canvas.height / height, 0, 0);
    draw.box(0, 0, width, height, theme.background, undefined, 0);
    draw.text(title, 69, 78, 38, theme.ink);
    draw.line([[69, 112], [889, 112]]);
    recipes[layout](draw, scene);
  } finally {
    ctx.restore();
  }
}
