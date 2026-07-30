// Vista previa por producto al compartir (estilo Amazon).
// Cuando alguien comparte https://tusitio/s/<slug>, esta función lee la camiseta
// desde Supabase y devuelve una tarjeta con SU foto, nombre y precio; luego
// redirige a la persona a la ficha del producto en la tienda.
//
// CONFIGURACIÓN: pon lo MISMO que en index.html (o define variables de entorno
// SUPABASE_URL y SUPABASE_ANON_KEY en Netlify → Site settings → Environment).

function env(k){ try { return (globalThis.Netlify && Netlify.env.get(k)) || ''; } catch { return ''; } }

const SUPABASE_URL      = env('SUPABASE_URL')      || 'https://hcgfxeyxxhamukcongds.supabase.co';   // ej: https://abcdefgh.supabase.co
const SUPABASE_ANON_KEY = env('SUPABASE_ANON_KEY') || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhjZ2Z4ZXl4eGhhbXVrY29uZ2RzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MzEwNzMsImV4cCI6MjEwMDUwNzA3M30.pr5BAzMLqYpaG4C52FnelWN4dKRlvt-W-SV-2pLQEt8';   // anon/public key

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money = (n) => 'RD$ ' + Number(n || 0).toLocaleString('en-US');
const VERSIONS = { fan:'Fan Version', player:'Player Version', retro:'Retro / Edición Limitada' };

export default async (request) => {
  const url = new URL(request.url);
  const site = url.origin;
  const slug = decodeURIComponent(url.pathname.replace(/^\/s\//, '').replace(/\/+$/, ''));
  const productUrl = site + '/#/p/' + encodeURIComponent(slug);

  // valores por defecto (si no hay Supabase o no se encuentra el producto)
  let title = 'WORLDXICLUB — Football Wear & Accessories';
  let desc  = 'Camisetas de fútbol de clubes y selecciones. Envíos a todo el país.';
  let image = site + '/assets/img/og-image.jpg';

  try {
    if (SUPABASE_URL && SUPABASE_ANON_KEY && slug) {
      const api = `${SUPABASE_URL}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}&select=name,price,version,images&limit=1`;
      const r = await fetch(api, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY } });
      if (r.ok) {
        const rows = await r.json();
        const p = Array.isArray(rows) ? rows[0] : null;
        if (p) {
          title = 'WORLDXICLUB — ' + p.name;
          desc  = [VERSIONS[p.version] || p.version, money(p.price)].filter(Boolean).join(' · ');
          if (Array.isArray(p.images) && p.images[0]) {
            image = /^https?:\/\//.test(p.images[0]) ? p.images[0] : site + '/' + String(p.images[0]).replace(/^\.?\//, '');
          }
        }
      }
    }
  } catch (_) { /* si algo falla, usamos los valores por defecto */ }

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="WORLDXICLUB">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:url" content="${esc(site + url.pathname)}">
<meta property="og:locale" content="es_DO">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0; url=${esc(productUrl)}">
<script>location.replace(${JSON.stringify(productUrl)});</script>
</head><body style="font-family:system-ui;background:#F5F3EE;color:#141311;padding:40px;text-align:center">
Redirigiendo a la tienda… <a href="${esc(productUrl)}">Ver producto</a>
</body></html>`;

  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
};