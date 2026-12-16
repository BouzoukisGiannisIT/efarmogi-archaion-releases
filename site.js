// Μαθείον: κίνηση της ιστοσελίδας. Χωρίς βιβλιοθήκες.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  // Πρόοδος ενός διαστήματος [a, b] μέσα στο συνολικό p, με ομαλή επιτάχυνση/επιβράδυνση
  const seg = (p, a, b) => {
    const t = clamp((p - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  // Η τελευταία έκδοση από το latest.json (ίδιο αρχείο με την αυτόματη ενημέρωση της εφαρμογής)
  fetch('latest.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((info) => {
      if (!info) return;
      const file = 'downloads/' + info.apk.split('/').pop();
      document.querySelectorAll('[data-latest-apk]').forEach((a) => (a.href = file));
      document.querySelectorAll('[data-latest-ver]').forEach((s) => (s.textContent = info.version));
    })
    .catch(() => {});

  const nav = document.getElementById('nav');
  const hero = document.getElementById('hero');

  // ---------- Σκηνή ναού ----------
  if (hero) {
    const stars = document.getElementById('stars');
    // Σταθερή, ψευδοτυχαία θέση αστεριών
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('i');
      s.style.left = rnd() * 100 + '%';
      s.style.top = rnd() * 62 + '%';
      s.style.opacity = (0.35 + rnd() * 0.6).toFixed(2);
      if (rnd() > 0.8) s.style.width = s.style.height = '3px';
      stars.appendChild(s);
    }

    const el = (id) => document.getElementById(id);
    const day = el('day'), intro = el('intro'), copy = el('copy');
    const colL = el('colL'), colR = el('colR'), vee = el('vee'), sun = el('sun'), wave = el('wave');
    const h1 = copy.querySelector('h1'), sub = copy.querySelector('p'), acts = copy.querySelector('.actions');

    const render = (p) => {
      // 1. Η εισαγωγική φράση σβήνει
      const i = seg(p, 0.02, 0.16);
      intro.style.opacity = 1 - i;
      intro.style.transform = `translateY(${-30 * i}px)`;
      // 2. Οι κίονες υψώνονται από τη θάλασσα (σε μονάδες του σχεδίου)
      colL.setAttribute('transform', `translate(0 ${70 * (1 - seg(p, 0.06, 0.38))})`);
      colR.setAttribute('transform', `translate(0 ${70 * (1 - seg(p, 0.14, 0.46))})`);
      // 3. Ο χρυσός λόγος ενώνει τους κίονες
      vee.setAttribute('stroke-dashoffset', String(1 - seg(p, 0.42, 0.62)));
      // 4. Ανατολή: ο ήλιος ανεβαίνει, ο ουρανός γίνεται Αιγαίο
      const sunT = seg(p, 0.5, 0.82);
      sun.setAttribute('transform', `translate(0 ${520 * (1 - sunT)})`);
      day.style.opacity = sunT;
      stars.style.opacity = 1 - seg(p, 0.45, 0.75);
      wave.setAttribute('transform', `translate(${-160 * p} 0)`);
      // 5. Το όνομα και οι επιλογές
      const c = seg(p, 0.74, 0.92);
      copy.style.opacity = c > 0 ? 1 : 0;
      h1.style.opacity = c;
      h1.style.transform = `translateY(${24 * (1 - c)}px)`;
      h1.style.letterSpacing = `${0.12 * (1 - c)}em`;
      const c2 = seg(p, 0.82, 0.97);
      sub.style.opacity = c2;
      acts.style.opacity = c2;
      acts.style.transform = `translateY(${14 * (1 - c2)}px)`;
      acts.style.pointerEvents = c2 > 0.5 ? 'auto' : 'none';
    };

    if (reduce) {
      render(1);
    } else {
      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const r = hero.getBoundingClientRect();
          const total = hero.offsetHeight - window.innerHeight;
          render(clamp(-r.top / total));
          nav.classList.toggle('solid', r.bottom <= 70);
          ticking = false;
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      onScroll();
    }
    if (reduce) {
      window.addEventListener('scroll', () => nav.classList.toggle('solid', hero.getBoundingClientRect().bottom <= 70), { passive: true });
    }
  } else if (nav) {
    nav.classList.add('solid');
  }

  // ---------- Βήματα με σταθερό κινητό ----------
  const steps = document.querySelectorAll('#steps li');
  const shots = document.querySelectorAll('#screen img');
  if (steps.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          steps.forEach((s) => s.classList.toggle('active', s === e.target));
          const n = Number(e.target.dataset.shot);
          shots.forEach((img, k) => img.classList.toggle('on', k === n));
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    steps.forEach((s) => io.observe(s));
    steps[0].classList.add('active');
  }

  // ---------- Ήχοι ----------
  let current = null;
  document.querySelectorAll('.pad').forEach((btn) => {
    const audio = new Audio(btn.dataset.src);
    audio.preload = 'none';
    audio.addEventListener('ended', () => btn.classList.remove('playing'));
    btn.addEventListener('click', () => {
      if (current && current !== audio) {
        current.pause();
        document.querySelectorAll('.pad.playing').forEach((b) => b.classList.remove('playing'));
      }
      audio.currentTime = 0;
      audio.play().then(() => btn.classList.add('playing')).catch(() => {});
      current = audio;
    });
  });
})();
