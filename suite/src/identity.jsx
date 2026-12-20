import { pics, Cafe } from './lib';
import { groups as original } from '../res/catalog.json';
import designs from '../res/designs.json';
export { designs };
export const groups = [
  ...original,
  ['Platos principales', 'Main courses', 'Pratos principais'],
  ['Para compartir', 'To share', 'Para compartilhar'],
  ['Bar y coctelería', 'Cocktails', 'Coquetéis'],
  ['Postres', 'Desserts', 'Sobremesas'],
  ['Especiales', 'Specials', 'Especiais'],
];
export const fallbackBrand = { ...designs[0], logo: '' };
export const cafe = { id: 'meridiano', title: 'Café Meridiano', brand: fallbackBrand };
export const menuURL = (id, table = 1) =>
  '/carta?local=' + encodeURIComponent(id) + '&mesa=' + String(table).padStart(2, '0');
export function photo(item, shop) {
  if (item?.photo || pics[item?.id]) return item.photo || pics[item.id];
  const color = colorVars(shop?.brand || fallbackBrand);
  const image = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="320" viewBox="0 0 420 320"><path fill="${color['--main']}" d="M0 0H420V320H0Z"/><g stroke="${color['--over-main']}" stroke-width="5.5" fill="none" stroke-linecap="round" opacity=".77"><path d="M143 186h134M150 185a60 60 0 0 1 120 0M166 201h88M210 125v-15M199 110h22M169 162q8-16 26-19"/></g></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(image);
}
export function validHex(color) {
  return /^#[a-f0-9]{6}$/i.test(color);
}
function luminance(color) {
  const channels = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
const ratio = (a, b) =>
  (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
export function typeOn(bg, preferred) {
  if (preferred && ratio(bg, preferred) >= 4.5) return preferred;
  return ratio(bg, '#ffffff') >= 4.5 ? '#ffffff' : ratio(bg, '#131b27') >= 4.5 ? '#131b27' : '#000000';
}
export function colorVars(value) {
  const [main, accent, bg] = ['primary', 'accent', 'background'].map((key) =>
    validHex(value[key]) ? value[key] : fallbackBrand[key],
  );
  return {
    '--main': main,
    '--hilite': accent,
    '--paper': bg,
    '--over-main': typeOn(main, bg),
    '--over-hilite': typeOn(accent, main),
    '--over-paper': typeOn(bg, main),
    '--eyebrow': typeOn(main, accent),
  };
}
export function Brand({ shop }) {
  if (!shop.brand.logo && (shop.id === 'meridiano' || (shop.demo && shop.title === 'Café Meridiano'))) return <Cafe />;
  return (
    <span className={'house-brand' + (shop.brand.logo && shop.brand.logoOnly ? ' logoonly' : '')}>
      {shop.brand.logo && <img src={shop.brand.logo} alt={shop.brand.logoOnly ? shop.title : ''} />}
      {(!shop.brand.logo || !shop.brand.logoOnly) && <b>{shop.title || 'Tu local'}</b>}
    </span>
  );
}
