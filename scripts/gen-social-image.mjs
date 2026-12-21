// Static previews rendered from the pinned GGG export. Run with Node 26.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { normalizeEdges } from '../src/data/treeGraph.ts';
import { spritesForNode } from '../src/render/frameForNode.ts';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const treeDir = publicDir + 'trees/1.0.0/';
const json = async path => JSON.parse(await readFile(treeDir + path + '.json', 'utf8'));
const tree = await json('data');
const atlases = {};
for (const name of ['frame', 'skills', 'skills-disabled', 'mastery-effect-active', 'mastery-effect-disabled']) {
  const { frames, meta } = await json('assets/' + name);
  const image = await sharp(treeDir + 'assets/' + meta.image).ensureAlpha().raw().toBuffer();
  atlases[name] = { frames, image, scale: Number(meta.scale),
    raw: { width: meta.size.w, height: meta.size.h, channels: 4 } };
}

// Highlight the route around Chaos Inoculation. Keep the keystone in the
// middle so square crops of the large card still show the destination.
const focus = tree.nodes['56349'];
const witchStart = '54447';
const active = new Set([
  // Follow the Witch start to the crop. The link from 25557 to 4059
  // crosses the lower-left edge of the wide card.
  witchStart, '44871', '56216', '9485', '60685', '42736',
  '4203', '49046', '8569', '46034', '41029', '25557',
  '4059', '10382', '48736', '61403', '56349', // travel into Chaos Inoculation
  '41645', '43964', '14082', '8831', // Tempered Mind
  '45377', '14310', '32340', '24721', // Brain Freeze
  '17602', '59798', '5335', // Shimmering Mirage
  '64705', '1022', '17236', '36776', // Veil Beyond Death
  '14446', '50121', '22713', '4959', // Heavy Frost
  '58022', '26762', '35380', '44373', // Wither Away
]);

// Check the entire route before cropping away the class start.
const connected = new Set([witchStart]);
for (const key of connected) {
  const node = tree.nodes[key];
  for (const next of [...node.in, ...node.out]) {
    if (active.has(next)) connected.add(next);
  }
}
for (const key of active) {
  if (!connected.has(key)) throw new Error(`Preview node ${key} is disconnected from the Witch start`);
}

const nodes = Object.fromEntries(Object.entries(tree.nodes).filter(([, n]) =>
  !n.ascendancyId && !n.isMastery && !n.unlockConstraint && (n.icon || n.isJewelSocket) &&
  Math.abs(n.x - focus.x) < 3000 && Math.abs(n.y - focus.y) < 2300));
const edges = normalizeEdges(tree).filter(e => nodes[e.from] && nodes[e.to]);

// Follow the minor arc for orbit links, as in the canvas.
function segment(edge, a, b) {
  const { orbitX: x, orbitY: y } = edge;
  let command = 'L';
  if (x !== undefined && y !== undefined) {
    const r = Math.hypot(a.x - x, a.y - y);
    const clockwise = (a.x - x) * (b.y - y) > (b.x - x) * (a.y - y);
    command = 'A' + r + ' ' + r + ' 0 0 ' + Number(clockwise) + ' ';
  }
  return 'M' + a.x + ' ' + a.y + command + b.x + ' ' + b.y;
}

function sprite({ atlas, key }, scale) {
  const sheet = atlases[atlas];
  const { x: left, y: top, w: width, h: height } = sheet.frames[key].frame;
  return sharp(sheet.image, { raw: sheet.raw }).extract({ left, top, width, height })
    .resize(Math.round(width * scale / sheet.scale));
}

async function centered(image, x, y) {
  const { data, info } = await image.png().toBuffer({ resolveWithObject: true });
  return { input: data, left: Math.round(x - info.width / 2), top: Math.round(y - info.height / 2) };
}

// Match drawMasteries: a linked notable lights the pattern, which sits behind
// the connections. Mastery anchors never appear in the traversable graph.
async function clusterArtwork(width, height, zoom, centerY) {
  const layers = [];
  for (const n of Object.values(tree.nodes)) {
    if (!n.isMastery || n.ascendancyId || !n.activeEffectImage) continue;
    if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) continue;
    const x = width / 2 + (n.x - focus.x) * zoom;
    const y = centerY + (n.y - focus.y) * zoom;
    const lit = [...n.in, ...n.out].some(key => tree.nodes[key]?.isNotable && active.has(key));
    const atlas = lit ? 'mastery-effect-active' : 'mastery-effect-disabled';
    const key = (lit ? 'masteryEffectActive:' : 'masteryEffectInactive:') + n.activeEffectImage;
    const sheet = atlases[atlas];
    const { w, h } = sheet.frames[key].frame;
    const halfWidth = w * zoom / (2 * sheet.scale);
    const halfHeight = h * zoom / (2 * sheet.scale);
    if (x < -halfWidth || x > width + halfWidth || y < -halfHeight || y > height + halfHeight) continue;
    const pattern = sprite({ atlas, key }, zoom);
    if (lit) pattern.linear([1, 1, 1, .6], [0, 0, 0, 0]);
    layers.push(await centered(pattern, x, y));
  }
  return layers;
}

async function render(width, height, zoom, centerY = height / 2) {
  const square = width === height;
  const emphasis = square ? 1.2 : 1;
  const idle = { brightness: square ? .85 : 1.2 };
  // Give the enlarged keystone clearance from the Shade Damage node below it.
  const keystone = square ? { ...focus, x: focus.x - 46, y: focus.y - 20 } : focus;
  const position = key => nodes[key] === focus ? keystone : nodes[key];
  const connection = edge => segment(edge, position(edge.from), position(edge.to));
  const svg = body => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <g transform="translate(${width / 2} ${centerY}) scale(${zoom}) translate(${-focus.x} ${-focus.y})">${body}</g>
  </svg>`);
  const route = edges.filter(e => active.has(e.from) && active.has(e.to)).map(connection).join('');
  const lights = [];
  const layers = [];
  for (const key of Object.keys(nodes)) {
    const n = position(key);
    const cx = width / 2 + (n.x - focus.x) * zoom;
    const cy = centerY + (n.y - focus.y) * zoom;
    if (cx < -150 || cx > width + 150 || cy < -150 || cy > height + 150) continue;
    const lit = active.has(key);
    const scale = zoom * (n === keystone ? 1.81 * emphasis : lit ? 1.29 : 1.12);
    if (lit) {
      const r = (n === keystone ? 99 : n.isNotable ? 69 : 46) * scale / zoom;
      lights.push(`<circle cx="${n.x}" cy="${n.y}" r="${r}"/>`);
    }
    const { icon, frame } = spritesForNode(n, lit ? 'allocated' : 'idle');
    for (const part of [icon, frame].filter(Boolean)) {
      const image = sprite(part, scale)
        .modulate(lit ? { brightness: 1.12, saturation: 1.1 } : idle)
        .sharpen({ sigma: .65 });
      layers.push(await centered(image, cx, cy));
    }
  }

  const background = svg(`
    <defs>
      <radialGradient id="sky" r="43%">
        <stop stop-color="#227398"/><stop offset=".18" stop-color="#0f384c"/>
        <stop offset=".48" stop-color="#081523"/><stop offset="1" stop-color="#03060f"/>
      </radialGradient>
    </defs>
    <g transform="translate(${focus.x} ${focus.y})">
      <rect x="-2100" y="-2100" width="4200" height="4200" fill="url(#sky)"/>
    </g>
  `);
  const connections = svg(`<path fill="none" d="${edges.map(connection).join('')}" stroke="#645c4e" stroke-width="6"/>`);
  const glow = async (color, thickness, blur) => {
    const shape = svg(`<g stroke="${color}" stroke-width="${thickness}" fill="none">
      <path d="${route}"/>${lights.join('')}</g>`);
    return { input: await sharp(shape).blur(zoom * blur).png().toBuffer(), blend: 'screen' };
  };
  const path = svg(`
    <path fill="none" d="${route}" stroke="#ffae34" stroke-width="18"/>
    <path fill="none" d="${route}" stroke="#fffad5" stroke-width="9"/>
  `);
  return sharp(background).composite([
    ...await clusterArtwork(width, height, zoom, centerY),
    { input: connections },
    await glow('#d14303', 75, 70),
    await glow('#ff9704', 32, 15),
    { input: path }, ...layers,
  ]).removeAlpha().png().toBuffer();
}

// Leave room at the top and bottom for platforms cropping the card to 2:1.
const card = await render(1200, 630, .286, 353);
const square = await render(1200, 1200, .645);
const jpeg = { quality: 92, chromaSubsampling: '4:4:4' };
await sharp(card).jpeg(jpeg).toFile(publicDir + 'passive-tree.jpg');
await sharp(square).jpeg(jpeg).toFile(publicDir + 'passive-tree-square.jpg');

// Preserve the previous URLs for older embeds.
await writeFile(publicDir + 'social-preview.png', card);
await writeFile(publicDir + 'og-image.png', card);
console.log('Wrote wide and square passive tree previews and both legacy PNGs');
