// Gera src/brands.ts com os logos usados nos cartões (Simple Icons, CC0).
// Uso: node scripts/brands.mjs
import * as icons from 'simple-icons';
import { writeFileSync } from 'node:fs';

// slug do Simple Icons: palavras que identificam a marca no nome da conta
const wanted = {
  github: 'github', gitlab: 'gitlab', bitbucket: 'bitbucket', atlassian: 'atlassian', jira: 'jira',
  google: 'google', gmail: 'gmail', googlecloud: 'google cloud|gcp', youtube: 'youtube', firebase: 'firebase',
  microsoft: 'microsoft|office|azure ad|entra', microsoftazure: 'azure', microsoftoutlook: 'outlook|hotmail',
  apple: 'apple', icloud: 'icloud', amazon: 'amazon', amazonaws: 'aws|amazon web services',
  cloudflare: 'cloudflare', digitalocean: 'digitalocean|digital ocean', heroku: 'heroku', vercel: 'vercel',
  netlify: 'netlify', hetzner: 'hetzner', ovh: 'ovh', oracle: 'oracle', linode: 'linode', vultr: 'vultr',
  hostinger: 'hostinger', godaddy: 'godaddy', namecheap: 'namecheap', docker: 'docker', npm: 'npm',
  pypi: 'pypi', supabase: 'supabase', mongodb: 'mongodb', sentry: 'sentry', datadog: 'datadog',
  discord: 'discord', telegram: 'telegram', whatsapp: 'whatsapp', signal: 'signal', slack: 'slack', zoom: 'zoom',
  facebook: 'facebook', meta: 'meta', instagram: 'instagram', x: 'x|twitter', linkedin: 'linkedin',
  tiktok: 'tiktok', reddit: 'reddit', pinterest: 'pinterest', snapchat: 'snapchat', twitch: 'twitch',
  steam: 'steam', epicgames: 'epic|epic games', battledotnet: 'battle.net|battlenet|blizzard', riotgames: 'riot',
  playstation: 'playstation|psn', nintendo: 'nintendo', ubisoft: 'ubisoft', ea: 'ea', roblox: 'roblox',
  spotify: 'spotify', netflix: 'netflix', dropbox: 'dropbox', notion: 'notion', figma: 'figma', canva: 'canva',
  adobe: 'adobe', trello: 'trello', asana: 'asana', linear: 'linear', zapier: 'zapier', airtable: 'airtable',
  openai: 'openai|chatgpt', anthropic: 'anthropic|claude', huggingface: 'hugging face|huggingface',
  paypal: 'paypal', stripe: 'stripe', wise: 'wise', revolut: 'revolut', nubank: 'nubank', picpay: 'picpay',
  mercadopago: 'mercado pago|mercadopago', shopify: 'shopify', ebay: 'ebay', aliexpress: 'aliexpress',
  binance: 'binance', coinbase: 'coinbase', proton: 'proton', protonmail: 'protonmail|proton mail',
  protonvpn: 'proton vpn|protonvpn', bitwarden: 'bitwarden', '1password': '1password', lastpass: 'lastpass',
  nordvpn: 'nordvpn', tailscale: 'tailscale', wordpress: 'wordpress', wix: 'wix', hubspot: 'hubspot',
  mailchimp: 'mailchimp', twilio: 'twilio', uber: 'uber', airbnb: 'airbnb', synology: 'synology',
  proxmox: 'proxmox', grafana: 'grafana', jetbrains: 'jetbrains', unity: 'unity', gravatar: 'gravatar',
};

const bySlug = Object.fromEntries(Object.values(icons).map((i) => [i.slug, i]));
const missing = [];
const brands = Object.entries(wanted).flatMap(([slug, words]) => {
  const icon = bySlug[slug];
  if (!icon) { missing.push(slug); return []; }
  return [{ words: words.split('|'), color: `#${icon.hex}`, path: icon.path }];
});
// O Mercado Livre não está no Simple Icons: fica só com a cor.
brands.push({ words: ['mercado livre', 'mercadolivre', 'mercado libre'], color: '#FFE600' });

writeFileSync('src/brands.ts', `// Gerado por scripts/brands.mjs. Não edite à mão.
// Logos: Simple Icons (CC0). As marcas pertencem aos seus donos.
export interface Brand { words: string[]; color: string; path?: string }

export const BRANDS: Brand[] = ${JSON.stringify(brands, null, 1)};
`);
console.log(`${brands.length} marcas; sem logo: ${missing.join(', ') || 'nenhuma'}`);
