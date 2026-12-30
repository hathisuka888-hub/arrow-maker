const state = {
  direction: '↑',
  style: 'solid',
  size: 80,
  weight: 4,
  color: '#3b82f6',
  head: 'normal',
};

const EMOJI_MAP = {
  '↑': '⬆️', '↓': '⬇️', '←': '⬅️', '→': '➡️',
  '↖': '↖️', '↗': '↗️', '↙': '↙️', '↘': '↘️',
};

const ANGLE_MAP = {
  '↑': -90, '↓': 90, '←': 180, '→': 0,
  '↖': -135, '↗': -45, '↙': 135, '↘': 45,
};

// 通常の矢頭では、線の丸い端が先端からはみ出さないよう線を手前で止める（線の太さに対する倍率）
const HEAD_INSET = 2;

function buildSvg() {
  const svg = document.getElementById('arrowSvg');
  const W = 320, H = 200;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';

  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

  if (state.head !== 'none') {
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'arrowhead');
    marker.setAttribute('markerWidth', '10');
    marker.setAttribute('markerHeight', '7');
    marker.setAttribute('refX', state.head === 'open' ? 5 : 10 - HEAD_INSET);
    marker.setAttribute('refY', '3.5');
    marker.setAttribute('orient', 'auto');

    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    if (state.head === 'open') {
      poly.setAttribute('points', '0 0, 10 3.5, 0 7');
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', state.color);
      poly.setAttribute('stroke-width', '1.5');
    } else {
      poly.setAttribute('points', '0 0, 10 3.5, 0 7');
      poly.setAttribute('fill', state.color);
    }
    marker.appendChild(poly);
    defs.appendChild(marker);
  }

  svg.appendChild(defs);

  const cx = W / 2, cy = H / 2;
  const half = state.size / 2;
  const angle = ANGLE_MAP[state.direction] ?? 0;
  const rad = (angle * Math.PI) / 180;

  const x1 = cx - Math.cos(rad) * half;
  const y1 = cy - Math.sin(rad) * half;
  const end = half - (state.head === 'normal' ? HEAD_INSET * state.weight : 0);
  const x2 = cx + Math.cos(rad) * end;
  const y2 = cy + Math.sin(rad) * end;

  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', x1);
  line.setAttribute('y1', y1);
  line.setAttribute('x2', x2);
  line.setAttribute('y2', y2);
  line.setAttribute('stroke', state.color);
  line.setAttribute('stroke-width', state.weight);
  line.setAttribute('stroke-linecap', 'round');

  if (state.style === 'dashed') line.setAttribute('stroke-dasharray', `${state.weight * 4} ${state.weight * 2}`);
  else if (state.style === 'dotted') line.setAttribute('stroke-dasharray', `${state.weight} ${state.weight * 2}`);
  else if (state.style === 'double') line.setAttribute('stroke-dasharray', `${state.weight * 6} ${state.weight}`);

  if (state.head !== 'none') line.setAttribute('marker-end', 'url(#arrowhead)');

  svg.appendChild(line);
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 1800);
}

function getSvgString() {
  const svg = document.getElementById('arrowSvg');
  return new XMLSerializer().serializeToString(svg);
}

// 表示中の SVG を背景透過の PNG に変換する（高解像度用に PNG_SCALE 倍で描画）
const PNG_SCALE = 4;

async function renderPng() {
  const svg = document.getElementById('arrowSvg').cloneNode(true);
  const { width, height } = svg.viewBox.baseVal;
  const canvas = document.createElement('canvas');
  canvas.width = width * PNG_SCALE;
  canvas.height = height * PNG_SCALE;

  // width/height がないと SVG を画像として描画できないブラウザがある
  svg.setAttribute('width', canvas.width);
  svg.setAttribute('height', canvas.height);

  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await img.decode();
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png');
  });
}

document.querySelectorAll('.dir-btn[data-dir]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.dir-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.direction = btn.dataset.dir;
    buildSvg();
  });
});

document.getElementById('styleSelect').addEventListener('change', e => {
  state.style = e.target.value;
  buildSvg();
});

document.getElementById('sizeRange').addEventListener('input', e => {
  state.size = +e.target.value;
  document.getElementById('sizeValue').textContent = `${state.size}px`;
  buildSvg();
});

document.getElementById('weightRange').addEventListener('input', e => {
  state.weight = +e.target.value;
  document.getElementById('weightValue').textContent = `${state.weight}px`;
  buildSvg();
});

document.getElementById('colorPicker').addEventListener('input', e => {
  state.color = e.target.value;
  buildSvg();
});

document.getElementById('headSelect').addEventListener('change', e => {
  state.head = e.target.value;
  buildSvg();
});

document.getElementById('copySvgBtn').addEventListener('click', () => {
  navigator.clipboard.writeText(getSvgString()).then(() => showToast('SVG コピーしたべ！'));
});

document.getElementById('copyEmojiBtn').addEventListener('click', () => {
  const emoji = EMOJI_MAP[state.direction] ?? '➡️';
  navigator.clipboard.writeText(emoji).then(() => showToast(`${emoji} コピーしたべ！`));
});

document.getElementById('downloadBtn').addEventListener('click', async () => {
  try {
    const url = URL.createObjectURL(await renderPng());
    const a = document.createElement('a');
    a.href = url;
    a.download = 'arrow.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('ダウンロードしたべ！');
  } catch (err) {
    console.error(err);
    showToast('PNG を作れなかったべ…');
  }
});

buildSvg();
