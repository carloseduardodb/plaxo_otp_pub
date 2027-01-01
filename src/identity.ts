import { BRANDS } from './brands';

export interface Identity {
  color: string;
  ink: string;
  /** Marca quase preta: no tema escuro precisa de contorno para aparecer. */
  dark: boolean;
  path?: string;
  initial: string;
}

// Para contas sem marca conhecida: sempre a mesma cor para o mesmo nome.
const FALLBACK = ['#C8472B', '#17606C', '#4A4EC0', '#8B3A7E', '#2C7A4B', '#A85B12', '#2C66B8', '#5B5F6B'];
const LIGHT = '#FFFFFF';
const DARK = '#15171A';

export const normalize = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrastWithWhite = (rgb: number[]) => 1.05 / (luminance(rgb) + 0.05);

function paint(hex: string): Pick<Identity, 'color' | 'ink' | 'dark'> {
  let rgb = channels(hex);
  // Cores claras (amarelo, laranja) pedem texto escuro.
  if (contrastWithWhite(rgb) < 2.9) return { color: hex, ink: DARK, dark: false };
  // As demais escurecem só o necessário para o texto branco ficar legível.
  while (contrastWithWhite(rgb) < 4.5) rgb = rgb.map((v) => v * 0.97);
  return {
    color: `rgb(${rgb.map(Math.round).join(' ')})`,
    ink: LIGHT,
    dark: luminance(rgb) < 0.02,
  };
}

const words = BRANDS
  .flatMap((brand) => brand.words.map((word) => ({ brand, word })))
  // "google cloud" tem de ganhar de "google".
  .sort((a, b) => b.word.length - a.word.length);

const cache = new Map<string, Identity>();

export function identify(name: string): Identity {
  const known = cache.get(name);
  if (known) return known;

  const text = ` ${normalize(name).replace(/[^a-z0-9.]+/g, ' ').trim()} `;
  const brand = words.find(({ word }) => text.includes(` ${word} `))?.brand
    // Domínios: "github.com".
    ?? words.find(({ word }) => text.includes(` ${word}.`))?.brand;
  const hash = [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

  const identity: Identity = {
    ...paint(brand?.color ?? FALLBACK[hash % FALLBACK.length]),
    path: brand?.path,
    initial: (name.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase(),
  };
  cache.set(name, identity);
  return identity;
}
