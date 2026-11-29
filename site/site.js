const root = document.documentElement;
const titles = {
  en: 'Ultimate As-Built Generator: Nutanix as-built documents in Word',
  fr: "Ultimate As-Built Generator : l'as-built Nutanix en Word",
};

function setLang(lang) {
  root.lang = lang;
  document.title = titles[lang];
  for (const b of document.querySelectorAll('[data-set]')) b.setAttribute('aria-pressed', String(b.dataset.set === lang));
  document.getElementById('blog').href = lang === 'fr' ? 'https://juliendumur.fr' : 'https://juliendumur.fr/en/';
}

for (const b of document.querySelectorAll('[data-set]')) {
  b.addEventListener('click', () => {
    setLang(b.dataset.set);
    try { localStorage.setItem('lang', b.dataset.set); } catch {}
  });
}
setLang(root.lang);

// The main button follows the visitor's system. Browsers do not reliably tell Apple Silicon from
// Intel, so Macs get Apple Silicon and the full list stays one click away.
const ua = navigator.userAgent;
const os = /Android|iPhone|iPad/.test(ua) ? null
  : /Mac/.test(ua) ? 'mac'
  : /Linux/.test(ua) ? (/aarch64|arm64/i.test(ua) ? 'linuxa' : 'linux')
  : 'win';
if (os) {
  const row = document.querySelector(`[data-os="${os}"]`);
  document.getElementById('primary').href = row.href;
  document.getElementById('primary-os').textContent = row.querySelector('strong').textContent;
  row.setAttribute('aria-current', 'true');
} else {
  // Phones cannot run it: send them to the list instead of downloading a desktop binary.
  document.getElementById('primary').href = '#download';
  document.getElementById('primary-os').textContent = 'Windows · macOS · Linux';
}

// Screenshots open over the page. The links stay real ones: without JS, or with Ctrl/Cmd-click,
// the image opens as a file.
const zoom = document.getElementById('zoom');
for (const a of document.querySelectorAll('.gallery a')) {
  a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    // Created on first use: an <img> without a source is not valid markup.
    const img = zoom.querySelector('img') ?? zoom.querySelector('form').appendChild(new Image());
    img.src = a.href;
    img.alt = a.querySelector(`figcaption [lang=${root.lang}]`).textContent;
    zoom.showModal();
  });
}
// Any click closes it, image and backdrop included; Escape is native.
zoom.addEventListener('click', () => zoom.close());

// The bar thins once scrolled, and the back-to-top button shows past the first screen. The wide gap
// between the two thresholds stops flicker: thinning the bar itself shifts the page.
const onScroll = () => {
  if (scrollY > 180) root.classList.add('scrolled');
  else if (scrollY < 20) root.classList.remove('scrolled');
  root.classList.toggle('deep', scrollY > innerHeight);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();
