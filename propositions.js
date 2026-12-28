/* Page de choix de l'image d'accueil : à supprimer une fois le choix fait */
(() => {
  const noms = {"lucie": [1, "Lucie vous accueille", "Photo"], "salle": [2, "La salle rose", "Photo"], "trio": [3, "Trois photos", "Photo"], "seance": [4, "La séance", "3D"], "cabinet": [5, "Le cabinet de Lucie", "3D"], "ballon": [6, "L'étirement", "3D"], "maman": [7, "Jeune maman", "3D"], "colonne": [8, "La colonne", "3D"]};
  const b = [...document.querySelectorAll('.bande button')], v = [...document.querySelectorAll('.variante')], t = document.querySelector('.bande strong'), r = document.querySelector('.relief');
  const cles = b.map(x => x.dataset.v);
  const montre = (k, defile) => {
    if (!noms[k]) k = cles[0];
    b.forEach(x => x.setAttribute('aria-pressed', x.dataset.v === k)); v.forEach(x => x.classList.toggle('active', x.dataset.v === k));
    t.textContent = noms[k][0] + '. ' + noms[k][1] + ' (' + noms[k][2] + ')'; history.replaceState(null, '', '#' + k);
    const a = b[cles.indexOf(k)], d = a.parentNode; d.scrollTo({ left: a.offsetLeft - d.clientWidth / 2 + 30, behavior: 'smooth' });
    if (defile) scrollTo({ top: 0 });
  };
  b.forEach(x => x.addEventListener('click', () => montre(x.dataset.v, true)));
  montre(location.hash.slice(1));
  const suite = d => montre(cles[(cles.findIndex(k => '#' + k === location.hash) + d + cles.length) % cles.length], true);
  addEventListener('keydown', e => { if (e.key === 'ArrowRight') suite(1); if (e.key === 'ArrowLeft') suite(-1); });
  let x0 = null; r.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  r.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 45) suite(d < 0 ? 1 : -1); });
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) addEventListener('pointermove', e => { r.style.setProperty('--mx', e.clientX / innerWidth * 2 - 1); r.style.setProperty('--my', e.clientY / innerHeight * 2 - 1); }, { passive: true });
})();
