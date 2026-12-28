/* Site de Lucie Delhaye. Sans bibliothèque : apparitions, relief des boutons et des cartes, tarifs, photo en profondeur. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calme = matchMedia('(prefers-reduced-motion: reduce)'), souris = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const borne = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Menu */
  const bouton = $('.bouton-menu'), menu = $('#menu');
  const ferme = () => { menu.classList.remove('ouvert'); bouton.setAttribute('aria-expanded', 'false'); };
  bouton.addEventListener('click', () => bouton.setAttribute('aria-expanded', menu.classList.toggle('ouvert')));
  menu.addEventListener('click', e => e.target.closest('a') && ferme());
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('ouvert')) { ferme(); bouton.focus(); } });

  /* Apparitions au défilement */
  /* Objets 3D : un aller-retour à l'arrivée de la carte, puis à chaque survol ou toucher */
  const joue = t => { const v = t.querySelector('video'); if (!v || calme.matches || !v.paused && !v.ended) return; if (v.ended) v.currentTime = 0; v.play().catch(() => {}); };
  const vus = new IntersectionObserver(l => l.forEach(e => {
    if (!e.isIntersecting) return;
    vus.unobserve(e.target); e.target.classList.add('vu');
    if (e.target.querySelector('video')) { setTimeout(() => joue(e.target), 450 + 260 * (+e.target.style.getPropertyValue('--i') || 0)); }
  }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('[data-r]').forEach(e => vus.observe(e));
  /* Les vidéos se chargent un écran avant d'arriver à la rubrique */
  const proche = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { proche.disconnect(); if (!calme.matches) $$('video').forEach(v => { v.preload = 'auto'; }); } }), { rootMargin: '0px 0px 110% 0px' });
  proche.observe($('.soins'));
  $$('.soins .tuile').forEach((t, i) => { t.style.setProperty('--i', i); ['pointerenter', 'click'].forEach(n => t.addEventListener(n, () => t.classList.contains('vu') && joue(t))); });

  /* Téléphone : chaque soin s'ouvre dans une feuille qui monte du bas de l'écran */
  const feuille = $('.feuille'), corps = $('.feuille-corps');
  let origine = null;
  const fermer = () => {
    if (!feuille.open || feuille.classList.contains('part')) return;
    const fin = () => { feuille.classList.remove('part'); feuille.style.transform = ''; feuille.close(); };
    if (calme.matches) return fin();
    feuille.classList.add('part'); feuille.style.transform = ''; setTimeout(fin, 260);
  };
  $$('.soins .tuile').forEach(t => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ouvrir'; b.setAttribute('aria-haspopup', 'dialog');
    b.innerHTML = '<span>Détails</span>'; b.setAttribute('aria-label', 'Détails : ' + $('h3', t).textContent);
    b.addEventListener('click', () => {
      origine = b; corps.replaceChildren(...[...t.children].filter(e => e !== b).map(e => e.cloneNode(true)));
      $('h3', corps).id = 'feuille-titre';
      feuille.showModal(); feuille.scrollTop = 0;
      const v = $('video', corps); v.muted = true; v.preload = 'auto'; if (!calme.matches) setTimeout(() => v.play().catch(() => {}), 320);
      v.addEventListener('click', () => { if (v.ended) v.play().catch(() => {}); });
    });
    t.append(b);
  });
  $('.feuille-tete button').addEventListener('click', fermer);
  feuille.addEventListener('cancel', e => { e.preventDefault(); fermer(); });
  feuille.addEventListener('close', () => { corps.replaceChildren(); if (origine) origine.focus({ preventScroll: true }); });
  feuille.addEventListener('click', e => { if (e.target === feuille && e.clientY < feuille.getBoundingClientRect().top) fermer(); });
  matchMedia('(min-width: 681px)').addEventListener('change', e => e.matches && fermer());
  document.addEventListener('touchstart', () => {}, { passive: true });   // Safari sur iPhone : active l'effet d'enfoncement au doigt
  /* Glisser vers le bas pour fermer */
  let y0 = null;
  feuille.addEventListener('touchstart', e => { y0 = feuille.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  feuille.addEventListener('touchmove', e => {
    if (y0 === null) return;
    const d = e.touches[0].clientY - y0;
    if (d > 0 && feuille.scrollTop <= 0) { feuille.style.transition = 'none'; feuille.style.transform = `translateY(${d}px)`; if (e.cancelable) e.preventDefault(); }
  }, { passive: false });
  const lache = e => {
    if (y0 === null) return;
    const d = e.changedTouches[0].clientY - y0; y0 = null; feuille.style.transition = '';
    if (d > 90 && feuille.style.transform) fermer(); else feuille.style.transform = '';
  };
  feuille.addEventListener('touchend', lache); feuille.addEventListener('touchcancel', lache);

  /* Relief : les cartes et les boutons suivent le pointeur */
  if (souris) $$('.tuile, .btn').forEach(t => {
    const force = t.classList.contains('btn') ? 9 : 6;
    t.addEventListener('pointermove', e => {
      if (calme.matches) return;
      const r = t.getBoundingClientRect(), x = borne((e.clientX - r.left) / r.width, 0, 1), y = borne((e.clientY - r.top) / r.height, 0, 1);
      t.style.setProperty('--ry', (x - .5) * force); t.style.setProperty('--rx', (.5 - y) * force);
      t.style.setProperty('--lx', x * 100 + '%'); t.style.setProperty('--ly', y * 100 + '%');
    });
    t.addEventListener('pointerleave', () => { t.style.setProperty('--ry', 0); t.style.setProperty('--rx', 0); });
  });

  /* Rubrique en cours dans le menu, fils des étapes, en-tête, barre d'appel */
  const liens = $$('#menu a:not(.btn)'), rubriques = liens.map(a => $(a.hash)), fils = $$('.fil'), tete = $('.tete'), barre = $('.barre');
  let prevu = false;
  const suivre = () => {
    prevu = false;
    const h = innerHeight, y = scrollY;
    tete.classList.toggle('pose', y > 12);
    let n = -1; rubriques.forEach((s, i) => { if (s.getBoundingClientRect().top < h * .4) n = i; });
    const contact = $('#contact').getBoundingClientRect().top;
    if (contact < h * .4) n = -1;
    liens.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    fils.forEach(f => {
      const r = f.getBoundingClientRect(), p = calme.matches ? 1 : borne((h * .72 - r.top) / r.height, 0, 1);
      f.style.setProperty('--p', p);
      [...f.children].forEach(li => li.classList.toggle('passe', p > 0 && li.offsetTop / f.offsetHeight <= p));
    });
    const visible = y > h * .7 && contact > h * .75;
    barre.classList.toggle('visible', visible); barre.inert = !visible;
  };
  const demande = () => { if (!prevu) { prevu = true; requestAnimationFrame(suivre); } };
  addEventListener('scroll', demande, { passive: true }); addEventListener('resize', demande); suivre();

  /* Tarifs : habituel ou intervention majorée */
  const euros = v => v.toFixed(2).replace('.', ',') + '\u00a0€';
  $$('input[name=bim]').forEach(i => i.addEventListener('change', () => $$('td[data-n]').forEach(td => {
    const de = parseFloat(td.textContent.replace(',', '.')), a = +td.dataset[i.value], t0 = performance.now(), d = calme.matches ? 1 : 520;
    cancelAnimationFrame(td.anim);
    (function pas(t) {
      const k = borne((t - t0) / d, 0, 1), f = 1 - Math.pow(1 - k, 4);
      td.textContent = euros(k < 1 ? de + (a - de) * f : a);
      if (k < 1) td.anim = requestAnimationFrame(pas);
    })(t0);
  })));

  /* Photos d'accueil : elles glissent à des profondeurs différentes, sous la souris ou au défilement sur téléphone */
  const trio = $('.trio');
  if (trio && !calme.matches) {
    const pose = (x, y) => { trio.style.setProperty('--mx', x); trio.style.setProperty('--my', y); };
    if (souris) addEventListener('pointermove', e => scrollY < innerHeight && pose(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
    else addEventListener('scroll', () => scrollY < innerHeight && pose(0, scrollY / innerHeight * 1.8), { passive: true });
  }

  /* Relecture de la maquette : à retirer à la mise en ligne définitive */
  const r = $('#relecture');
  r.addEventListener('click', () => { const c = document.body.classList.toggle('sans-conf'); r.setAttribute('aria-pressed', c); r.textContent = (c ? 'Afficher' : 'Masquer') + ' les mentions «\u00a0à confirmer\u00a0»'; });
})();
