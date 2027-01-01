// Textes : 5 langues. Halo : 20 anneaux exterieurs du theme Orba (Theme.kt), pilule.
const T = {
  fr: ['Rechercher avec Startpage', 'Basé sur Helium · GPL-3.0'],
  en: ['Search with Startpage', 'Based on Helium · GPL-3.0'],
  es: ['Buscar con Startpage', 'Basado en Helium · GPL-3.0'],
  it: ['Cerca con Startpage', 'Basato su Helium · GPL-3.0'],
  ar: ['البحث باستخدام Startpage', 'مبني على Helium · GPL-3.0'],
};
const lang = (navigator.language || 'en').slice(0, 2);
const [chercher, pied] = T[lang] || T.en;
document.documentElement.lang = T[lang] ? lang : 'en';
if (lang === 'ar') document.documentElement.dir = 'rtl';
const champ = document.querySelector('input');
champ.placeholder = chercher;
document.querySelector('footer').textContent = pied;

const halo = document.querySelector('canvas');
function dessiner() {
  const l = champ.offsetWidth, h = champ.offsetHeight, m = 12, d = devicePixelRatio;
  halo.width = (l + 2 * m) * d; halo.height = (h + 2 * m) * d;
  halo.style.width = l + 2 * m + 'px'; halo.style.height = h + 2 * m + 'px';
  const c = halo.getContext('2d');
  c.scale(d, d);
  const pas = (16 * 0.6) / 20;
  c.lineWidth = 2 * pas; // meme proportion que sur la reference TV : halo diffus
  for (let k = 1; k <= 20; k++) {
    const e = pas * k - pas / 2, f = 1 - (k - 1) / 20;
    c.strokeStyle = `rgba(0,229,255,${0.42 * f * f})`;
    c.beginPath();
    c.roundRect(m - e, m - e, l + 2 * e, h + 2 * e, h / 2 + e);
    c.stroke();
  }
}
dessiner();
document.fonts.ready.then(dessiner);
addEventListener('resize', dessiner);
