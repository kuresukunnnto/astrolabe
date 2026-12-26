// アイコンを描く。使い方: node tools/icons.cjs  (Playwright の Chromium で PNG にする)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), out = path.join(__dirname, '../icons/');
const P = (r, a, cx = 256, cy = 272) => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)].map(v => +v.toFixed(1));
/** 四方に光る星 */
const star = (x, y, r, f = '#fffaf0') => { const k = r * .2; return `<path d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z" fill="${f}"/>`; };
const R = 176, SKY = [[0, 122, 25], [60, 122, 19], [120, 122, 19], [180, 122, 25], [240, 122, 19], [300, 122, 19]];
function svg(kind) {
  const round = kind === 'any' ? 112 : 0, s = kind === 'mask' ? .86 : .97, small = kind === 'small';
  const ticks = small ? '' : Array.from({ length: 36 }, (_, i) => { const [a, b] = P(R - (i % 3 ? 6 : 11), i * 10), [c, d] = P(R + (i % 3 ? 6 : 11), i * 10); return `<path d="M${a} ${b}L${c} ${d}" stroke="#0d1138" stroke-width="${i % 3 ? 3 : 5}"/>`; }).join('');
  const [ax, ay] = P(150, 38), [bx, by] = P(150, 218), n = 38 * Math.PI / 180, w = small ? 15 : 11, ox = +(w * Math.cos(n)).toFixed(1), oy = +(w * Math.sin(n)).toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<radialGradient id="n" cx=".5" cy=".36" r=".8"><stop offset="0" stop-color="#29357d"/><stop offset=".55" stop-color="#141a4c"/><stop offset="1" stop-color="#070921"/></radialGradient>
<linearGradient id="g" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fbe7ae"/><stop offset=".45" stop-color="#dfb25a"/><stop offset="1" stop-color="#a8762b"/></linearGradient>
<linearGradient id="p" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9d0f2"/></linearGradient>
<clipPath id="c"><circle cx="256" cy="272" r="${R - 11}"/></clipPath></defs>
<rect width="512" height="512" rx="${round}" fill="url(#n)"/>
<g transform="translate(256 256) scale(${s}) translate(-256 -256)">
<circle cx="256" cy="54" r="${small ? 20 : 19}" fill="none" stroke="url(#g)" stroke-width="${small ? 14 : 10}"/>
<path d="M214 104Q236 96 240 76H272Q276 96 298 104Z" fill="url(#g)"/>
<g clip-path="url(#c)" fill="none" stroke="#e8c37a" stroke-width="2.5" opacity="${small ? 0 : .42}"><path d="M256 90V454M74 272H438"/><circle cx="256" cy="216" r="150"/><circle cx="256" cy="200" r="62"/><circle cx="256" cy="420" r="196"/></g>
<circle cx="256" cy="272" r="${R}" fill="none" stroke="url(#g)" stroke-width="${small ? 34 : 24}"/>${ticks}
<circle cx="256" cy="244" r="${small ? 0 : 100}" fill="none" stroke="url(#g)" stroke-width="9"/>
<path d="M${ax} ${ay}L${256 + ox} ${272 + oy}L${bx} ${by}L${256 - ox} ${272 - oy}Z" fill="url(#p)"/>
${small ? [[300, 92], [120, 92]].map(([a, r]) => star(...P(r, a), 46, '#ffe9b0')).join('') : SKY.map(([a, r, z], i) => { const [x, y] = P(r - (i === 0 ? 0 : 0), a); return star(x, y, z + 5); }).join('')}
<circle cx="256" cy="272" r="${small ? 24 : 17}" fill="url(#g)"/>${small ? '' : '<circle cx="256" cy="272" r="6" fill="#141a4c"/>'}
</g></svg>`;
}
(async () => {
  fs.writeFileSync(out + 'astrolabe.svg', svg('any'));
  const b = await chromium.launch(), p = await b.newPage();
  for (const [n, k, z] of [['192', 'any', 192], ['512', 'any', 512], ['apple-180', 'sq', 180], ['maskable-512', 'mask', 512], ['48', 'any', 48]]) {
    let s = svg(k); if (z === 48) s = svg('small').replace('rx="0"', 'rx="112"');
    await p.setViewportSize({ width: z, height: z }); await p.setContent(`<style>body{margin:0}svg{display:block;width:${z}px;height:${z}px}</style>${s}`); await p.screenshot({ path: `${out}astrolabe-${n}.png`, omitBackground: true });
  }
  await b.close();
})();
