const { createApp, nextTick } = Vue;
gsap.registerPlugin(ScrollTrigger);

const story = window.OUR_STORY || { engagement: [], prewedding: [] };
const photos = [...window.PHOTOS, ...story.engagement, ...story.prewedding];
const pick = (...idx) => idx.map(i => photos[i]).filter(Boolean);
const byFile = (...files) => files.map(f => photos.find(p => p.file === f)).filter(Boolean);
const isPhone = window.matchMedia('(max-width: 860px)').matches;
// Opening slideshow: wide photos on computers, tall photos on phones, so nothing
// gets cropped hard or stretched past its real size. `pos` = which part stays in frame.
const HERO_POS = { 'p09.webp': '12% center', 'p15.webp': 'center 78%', 'us/beach-04.jpg': 'center 40%', 'p11.webp': 'center 60%' };
const heroSet = isPhone
  ? byFile('us/beach-02.jpg', 'p09.webp', 'p20.webp', 'p16.webp', 'p21.webp', 'p10.webp', 'us/beach-01.jpg')
  : byFile('us/beach-04.jpg', 'p15.webp', 'p11.webp', 'p31.jpg', 'p37.jpg', 'p40.jpg', 'p45.jpg');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
ScrollTrigger.config({ ignoreMobileResize: true });

createApp({
  data() {
    return {
      photos,
      story,
      heroPhotos: heroSet,
      showcasePhotos: pick(0, 1, 5, 9, 12, 14, 17, 18, 21),
      heroIndex: 0,
      loadPct: 0,
      filter: 'All',
      categories: ['All', 'Engagement', 'Pre-Wedding', 'Weddings', 'Couples', 'Portraits'],
      links: [
        { label: 'Stories', href: '#story' },
        { label: 'About', href: '#about' },
        { label: 'Gallery', href: '#work' },
        { label: 'Services', href: '#services' },
        { label: 'Contact', href: '#contact' },
      ],
      stats: [
        { value: 111, suffix: '+', label: 'Stories posted' },
        { value: 2600, suffix: '+', label: 'Followers' },
        { value: 2019, suffix: '', label: 'Shooting since' },
      ],
      services: [
        { title: 'Weddings', photo: photos[15], desc: 'Full-day coverage of the rituals, the people and the little in-between moments, told as one story.' },
        { title: 'Engagements', photo: story.engagement[0] || photos[2], desc: 'Ring ceremonies and the first official moments as a couple, captured with care.' },
        { title: 'Pre-Wedding', photo: story.prewedding[0] || photos[2], desc: 'A relaxed shoot at a place that means something to you, before the big day arrives.' },
        { title: 'Couples & Portraits', photo: photos[10], desc: 'Natural, unposed portraits for anniversaries, birthdays or just because.' },
        { title: 'Celebrations', photo: photos[21], desc: 'Haldi, sangeet, baby showers and family functions, captured with the same care.' },
      ],
      hoverService: -1,
      missing: {},
      cursorLabel: '',
      navHidden: false,
      navSolid: false,
      menuOpen: false,
      lbIndex: -1,
      lbDir: 1,
      igLink: 'https://www.instagram.com/weddingzbyrahul/',
      year: new Date().getFullYear(),
    };
  },
  computed: {
    filtered() {
      const list = this.filter === 'All' ? this.photos : this.photos.filter(p => p.cat === this.filter);
      return list.filter(this.ok);
    },
    heroList() { return this.heroPhotos.filter(this.ok); },
    showcaseList() { return this.showcasePhotos.filter(this.ok); },
  },
  watch: {
    cursorLabel(v) { this.$refs.cursor && this.$refs.cursor.classList.toggle('big', !!v); },
    lbIndex(v) { v > -1 ? this.lenis?.stop() : this.lenis?.start(); document.body.classList.toggle('locked', v > -1); },
    menuOpen(v) { v ? this.lenis?.stop() : this.lenis?.start(); },
  },
  methods: {
    src(p) { return 'images/' + p.file; },
    heroPos(p) { return HERO_POS[p.file] || 'center 45%'; },
    fallback(e, p) {
      const img = e.target;
      if (!img.dataset.fb && p.ig) {           // 1st failure: try the Instagram copy
        img.dataset.fb = '1';
        img.src = p.ig;
        return;
      }
      if (img.dataset.fb === 'local') return;  // nothing left to try
      img.dataset.fb = 'local';                // 2nd failure: hide it from lists, show one of ours
      this.missing[p.file] = true;
      img.src = 'images/us/beach-02.jpg';
    },
    ok(p) { return !this.missing[p.file]; },
    countFor(c) { return this.photos.filter(p => this.ok(p) && (c === 'All' || p.cat === c)).length; },
    setFilter(c) {
      this.filter = c;
      nextTick(() => {
        document.querySelectorAll('.tile').forEach(t => t.classList.remove('reveal'));
        ScrollTrigger.refresh();
      });
    },
    go(href) {
      const el = document.querySelector(href);
      if (this.lenis) this.lenis.scrollTo(el, { duration: 1.6, offset: href === '#top' ? 0 : -10 });
      else el.scrollIntoView({ behavior: 'smooth' });
    },
    openLightbox(i) { this.lbDir = 1; this.lbIndex = i; this.cursorLabel = ''; },
    closeLightbox() { this.lbIndex = -1; },
    step(d) {
      this.lbDir = d;
      let i = this.lbIndex;
      do { i = (i + d + this.photos.length) % this.photos.length; } while (!this.ok(this.photos[i]) && i !== this.lbIndex);
      this.lbIndex = i;
    },
    touchStart(e) { this._tx = e.changedTouches[0].clientX; },
    touchEnd(e) {
      const dx = e.changedTouches[0].clientX - (this._tx ?? 0);
      if (Math.abs(dx) > 50) this.step(dx < 0 ? 1 : -1);
    },
    tilt(e) {
      if (reduceMotion || !finePointer) return;
      const inner = e.currentTarget.querySelector('.tile__inner');
      const r = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      inner.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    },
    untilt(e) { e.currentTarget.querySelector('.tile__inner').style.transform = ''; },

    /* ---------------- animations ---------------- */
    initLoader() {
      const tl = gsap.timeline();
      const counter = { v: 0 };
      tl.to('.loader__eyebrow span', { y: 0, duration: .6, ease: 'power3.out', startAt: { y: 20 } })
        .to('.loader__char', { y: '0%', duration: 1, stagger: .07, ease: 'expo.out' }, '<.1')
        .to(counter, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { this.loadPct = Math.round(counter.v); } }, '<')
        .to(this.$refs.loaderBar, { scaleX: 1, duration: 1.6, ease: 'power2.inOut' }, '<')
        .to('.loader__char', { y: '-110%', duration: .7, stagger: .04, ease: 'expo.in' }, '+=.15')
        .to(['.loader__eyebrow', '.loader__bar', '.loader__count'], { opacity: 0, duration: .4 }, '<')
        .to('.loader__panel--a', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, '-=.1')
        .to('.loader__panel--b', { yPercent: 100, duration: 1.1, ease: 'expo.inOut' }, '<')
        .add(() => { this.$refs.loader.style.display = 'none'; this.startHeroTimer(); })
        .from('.hero__slide.active img', { scale: 1.12, duration: 2, ease: 'expo.out' }, '-=1')
        .from('.hero .split', { yPercent: 115, rotate: 3, duration: 1.4, stagger: .12, ease: 'expo.out' }, '-=1.8')
        .from(['.hero__eyebrow', '.hero__sub', '.hero__cta', '.hero__counter', '.hero__scroll'], { y: 30, opacity: 0, duration: 1, stagger: .08, ease: 'power3.out' }, '-=1.1')
        .from('.nav', { yPercent: -100, opacity: 0, duration: 1, ease: 'expo.out' }, '<');
      window.__introTL = tl;
      if (reduceMotion) tl.progress(1);
    },
    startHeroTimer() {
      clearInterval(this._heroTimer);
      this._heroTimer = setInterval(() => {
        this.heroIndex = (this.heroIndex + 1) % this.heroList.length;
      }, 5200);
    },
    initSmoothScroll() {
      if (reduceMotion || typeof Lenis === 'undefined') return;
      this.lenis = new Lenis({ duration: 1.25, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
      this.lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => this.lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    },
    initNav() {
      let last = 0;
      ScrollTrigger.create({
        start: 0, end: 'max',
        onUpdate: self => {
          const y = self.scroll();
          this.navSolid = y > 60;
          this.navHidden = y > last && y > 400 && !this.menuOpen;
          last = y;
        },
      });
    },
    initCursor() {
      if (!finePointer) return;
      const c = this.$refs.cursor;
      const xTo = gsap.quickTo(c, 'x', { duration: .45, ease: 'power3' });
      const yTo = gsap.quickTo(c, 'y', { duration: .45, ease: 'power3' });
      const peek = this.$refs.peek;
      const px = gsap.quickTo(peek, 'x', { duration: .7, ease: 'power3' });
      const py = gsap.quickTo(peek, 'y', { duration: .7, ease: 'power3' });
      window.addEventListener('mousemove', e => {
        xTo(e.clientX); yTo(e.clientY);
        px(e.clientX + 30); py(e.clientY - 165);
      });
      document.querySelectorAll('.magnetic').forEach(el => {
        el.addEventListener('mousemove', e => {
          const r = el.getBoundingClientRect();
          gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .4, duration: .5, ease: 'power3.out' });
        });
        el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1, .4)' }));
      });
    },
    initMarquee() {
      const tween = gsap.to(this.$refs.marquee, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
      ScrollTrigger.create({
        onUpdate: self => {
          const v = self.getVelocity() / 300;
          gsap.to(tween, { timeScale: gsap.utils.clamp(-6, 6, self.direction * Math.max(1, Math.abs(v))), duration: .3, overwrite: true });
          gsap.to(tween, { timeScale: self.direction, duration: 1.2, delay: .3 });
        },
      });
    },
    initScrollAnims() {
      // words lighting up as you read
      document.querySelectorAll('.scrub-words').forEach(el => {
        el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
        gsap.to(el.querySelectorAll('.w'), {
          opacity: 1, stagger: .1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true },
        });
      });

      // parallax layers
      document.querySelectorAll('.parallax').forEach(el => {
        const s = parseFloat(el.dataset.speed || .1);
        gsap.fromTo(el, { yPercent: -s * 50 }, {
          yPercent: s * 50, ease: 'none',
          scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      });
      gsap.utils.toArray('.about__img').forEach(fig => {
        gsap.fromTo(fig, { clipPath: 'inset(100% 0 0 0)' }, {
          clipPath: 'inset(0% 0 0 0)', duration: 1.6, ease: 'expo.inOut',
          scrollTrigger: { trigger: fig, start: 'top 85%' },
        });
        gsap.to(fig.querySelector('img'), { scale: 1, ease: 'none', scrollTrigger: { trigger: fig, scrub: true } });
      });

      // generic reveals
      gsap.utils.toArray('.reveal-up').forEach(el => {
        gsap.from(el, { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
      });
      gsap.utils.toArray('.split-scroll').forEach((el, i) => {
        gsap.from(el, { yPercent: 115, rotate: 3, duration: 1.4, delay: i * .1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
      });
      gsap.from('.footer__big', { yPercent: 60, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 90%' } });

      // number counters
      document.querySelectorAll('.count').forEach(el => {
        const to = +el.dataset.to;
        const isYear = to === 2019;
        const o = { v: isYear ? 1990 : 0 };
        gsap.to(o, {
          v: to, duration: 2.2, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 90%' },
          onUpdate: () => { el.textContent = isYear ? Math.round(o.v) : Math.round(o.v).toLocaleString('en-IN'); },
        });
      });

      // gallery tiles: curtain reveal in batches
      document.querySelectorAll('.tile').forEach(t => t.classList.add('reveal'));
      ScrollTrigger.batch('.tile', {
        start: 'top 92%',
        onEnter: batch => gsap.to(batch, {
          clipPath: 'inset(0% 0 0 0)', duration: 1.3, stagger: .12, ease: 'expo.out',
          onComplete() { batch.forEach(b => { b.classList.remove('reveal'); b.style.clipPath = ''; }); },
        }),
      });

      // services rows slide in
      gsap.from('.service', { x: -40, opacity: 0, stagger: .1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.services__list', start: 'top 80%' } });
    },
    initShowcase() {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 861px)', () => {
        const track = this.$refs.track;
        const dist = () => track.scrollWidth - window.innerWidth;
        const tween = gsap.to(track, {
          x: () => -dist(), ease: 'none',
          scrollTrigger: {
            trigger: this.$refs.showcase, pin: true, scrub: 1,
            end: () => '+=' + dist(), invalidateOnRefresh: true,
          },
        });
        gsap.utils.toArray('.showcase__card img').forEach(img => {
          gsap.fromTo(img, { xPercent: -8 }, {
            xPercent: 8, ease: 'none',
            scrollTrigger: { trigger: img, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
          });
        });
        gsap.from('.showcase__head > *', { y: 80, opacity: 0, stagger: .1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: this.$refs.showcase, start: 'top 70%' } });
      });
    },
    initStory() {
      // engagement mosaic: curtain reveal + columns drifting at different speeds
      gsap.utils.toArray('.mosaic__item').forEach((item, i) => {
        const media = item.querySelector('.mosaic__media');
        gsap.fromTo(media, { clipPath: 'inset(100% 0% 0% 0%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', delay: (i % 3) * .12,
          scrollTrigger: { trigger: item, start: 'top 88%' },
        });
        gsap.fromTo(media.querySelector('img'), { scale: 1.35 }, {
          scale: 1.05, duration: 2, ease: 'expo.out', delay: (i % 3) * .12,
          scrollTrigger: { trigger: item, start: 'top 88%' },
        });
        const drift = [0, -90, -40][i % 3];
        if (drift && window.innerWidth > 860) {
          gsap.to(item, { y: drift, ease: 'none', scrollTrigger: { trigger: '.mosaic', start: 'top bottom', end: 'bottom top', scrub: true } });
        }
      });

      // pre-wedding: pinned stack of prints that fans out as you scroll
      const mm = gsap.matchMedia();
      mm.add('(min-width: 861px)', () => {
        const cards = gsap.utils.toArray('.fan__card');
        const n = cards.length, mid = (n - 1) / 2;
        cards.forEach((c, i) => gsap.set(c, { rotate: gsap.utils.random(-7, 7), x: gsap.utils.random(-14, 14), y: 260 + i * 3, scale: .8, zIndex: i }));
        const tl = gsap.timeline({
          scrollTrigger: { trigger: this.$refs.fan, pin: true, scrub: 1, start: 'top top', end: '+=180%', invalidateOnRefresh: true },
        });
        tl.to(cards, { y: (i) => i * -2, scale: .9, duration: .5, stagger: .04, ease: 'power2.out' })
          .to(cards, {
            x: (i) => (i - mid) * Math.min(window.innerWidth / (n + 2.5), 150),
            y: (i) => Math.pow(i - mid, 2) * 5 - 20,
            rotate: (i) => (i - mid) * 6,
            scale: 1, duration: 1, ease: 'power3.inOut',
          })
          .from('.fan__hint', { opacity: 0, y: 30, duration: .3 }, '-=.3')
          .to({}, { duration: .3 });
        gsap.from('.fan__label', { opacity: 0, y: 50, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: this.$refs.fan, start: 'top 70%' } });
      });
    },
    initKeys() {
      window.addEventListener('keydown', e => {
        if (this.lbIndex < 0) return;
        if (e.key === 'Escape') this.closeLightbox();
        if (e.key === 'ArrowRight') this.step(1);
        if (e.key === 'ArrowLeft') this.step(-1);
      });
    },
  },
  mounted() {
    nextTick(() => {
      this.initSmoothScroll();
      this.initLoader();
      this.initNav();
      this.initCursor();
      this.initMarquee();
      this.initStory();
      this.initShowcase();
      this.initScrollAnims();
      this.initKeys();
      // re-measure on rotation / resize
      window.addEventListener('orientationchange', () => setTimeout(() => ScrollTrigger.refresh(), 400));
      // images change layout as they load, so re-measure scroll positions
      let t;
      document.querySelectorAll('img').forEach(img => img.addEventListener('load', () => {
        clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 250);
      }));
    });
  },
}).mount('#app');
