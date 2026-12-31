'use strict';

(function () {
  const PAGE = document.body ? document.body.getAttribute('data-page') : '';

  // Legacy SPA redirect: keep /?pass=REF&phone=... and /#register links working
  if (PAGE === 'home') {
    const qs = window.location.search || '';
    const hash = window.location.hash || '';
    if (/(?:[?&])(pass|ref)=/i.test(qs) || hash === '#register' || hash.startsWith('#register?')) {
      window.location.replace('register.html' + qs + hash);
      return;
    }
  }

  // ---- Toast helper ----
  const toastEl = document.getElementById('toast');
  const toastTextEl = document.getElementById('toastText');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl || !toastTextEl) return;
    toastTextEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 3200);
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast('Copied: ' + text),
        () => fallbackCopy(text)
      );
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Copied: ' + text);
    } catch (err) {
      showToast(text);
    }
    document.body.removeChild(ta);
  }

  // ---- Theme toggle ----
  const htmlEl = document.documentElement;
  const themeBtn = document.getElementById('themeToggleBtn');
  const sunIcon = document.getElementById('themeIconSun');
  const moonIcon = document.getElementById('themeIconMoon');

  function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    try { localStorage.setItem('ascend26_theme', theme); } catch (err) {}
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#11100E' : '#FAF7F2');
    if (sunIcon && moonIcon) {
      if (theme === 'dark') {
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
      } else {
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
      }
    }
  }

  let savedTheme = 'light';
  try { savedTheme = localStorage.getItem('ascend26_theme') || 'light'; } catch (err) {}
  applyTheme(savedTheme);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = htmlEl.getAttribute('data-theme') || 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  // ---- Mobile menu ----
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileMenuDrawer');
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const isHidden = mobileDrawer.classList.toggle('hidden');
      mobileMenuBtn.setAttribute('aria-expanded', String(!isHidden));
    });
  }

  // ---- Populate DECISIONS / SITE_CONFIG placeholders ----
  if (typeof SITE_CONFIG !== 'undefined') {
    document.querySelectorAll('[data-config-ig]').forEach((el) => {
      if (SITE_CONFIG.instagramUrl) {
        if (el.tagName === 'A') {
          el.setAttribute('href', SITE_CONFIG.instagramUrl);
          el.textContent = SITE_CONFIG.instagramHandle;
        } else {
          el.innerHTML = `<a href="${SITE_CONFIG.instagramUrl}" target="_blank" rel="noopener noreferrer" class="underline inline-flex items-center min-h-[44px]">${SITE_CONFIG.instagramHandle}</a>`;
        }
      } else {
        el.textContent = SITE_CONFIG.instagramHandle || 'TODO: @ascend-instagram';
      }
    });
    document.querySelectorAll('[data-config-email]').forEach((el) => {
      const email = (SITE_CONFIG.publicContact && SITE_CONFIG.publicContact.email) || 'TODO: official ASCEND email';
      if (el.tagName === 'A' && email.includes('@') && !email.startsWith('TODO')) {
        el.setAttribute('href', 'mailto:' + email);
      }
      el.textContent = email;
    });
    document.querySelectorAll('[data-config-phone]').forEach((el) => {
      el.textContent = (SITE_CONFIG.publicContact && SITE_CONFIG.publicContact.phone) || 'TODO: official contact phone';
    });
    document.querySelectorAll('[data-config-name]').forEach((el) => {
      el.textContent = (SITE_CONFIG.publicContact && SITE_CONFIG.publicContact.name) || 'TODO: official contact name';
    });
    document.querySelectorAll('[data-config-sponsor-mailto]').forEach((el) => {
      const em = (SITE_CONFIG.publicContact && SITE_CONFIG.publicContact.email) || '';
      if (em && em.includes('@') && !em.startsWith('TODO')) {
        el.setAttribute('href', 'mailto:' + em + '?subject=' + encodeURIComponent("ASCEND '26 Sponsorship Inquiry"));
      }
    });
  }

  // ---- Inline-SVG Line Icon Set (1.5px stroke, zero emojis) ----
  function getEventIconSvg(key) {
    const paths = {
      award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>',
      users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      'trending-up': '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
      megaphone: '<path d="M3 11l18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
      briefcase: '<rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
      'help-circle': '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
      gavel: '<path d="M14 13l-7.5 7.5c-.83.83-2.17.83-3 0 0 0 0 0 0 0a2.12 2.12 0 0 1 0-3L11 10"/><path d="M16 16l6-6"/><path d="M8 8l6-6"/><path d="M9 7l8 8"/><path d="M21 11l-8-8"/>',
      compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
      video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>',
      gamepad: '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="4"/>'
    };
    return `<svg class="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key] || paths.award}</svg>`;
  }

  // ---- Verified stats helper (hidden unless verified in SITE_CONFIG) ----
  function renderVerifiedStats(containerId) {
    const el = document.getElementById(containerId);
    if (!el || !SITE_CONFIG.verifiedStats || !SITE_CONFIG.verifiedStats.length) return;
    el.classList.remove('is-hidden');
    el.innerHTML = SITE_CONFIG.verifiedStats
      .map(
        (s) => `
          <div class="surface-card p-4">
            <div class="font-display text-2xl font-extrabold text-gold-gradient">${s.value}</div>
            <div class="text-xs font-semibold mt-1" style="color: var(--text-secondary);">${s.label}</div>
          </div>
        `
      )
      .join('');
  }
  renderVerifiedStats('verifiedStatsRow');
  renderVerifiedStats('sponsorsVerifiedStats');

  // ---- HOME PAGE ----
  // ---- Scroll progress hairline + one-shot reveal + Hero days-to-go ----
  const progressBar = document.getElementById('scrollProgressBar');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (progressBar && !reducedMotion) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
        progressBar.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
        ticking = false;
      });
    }, { passive: true });
  }

  const revealEls = document.querySelectorAll('.reveal-on-scroll');
  if (revealEls.length > 0 && !reducedMotion && typeof IntersectionObserver !== 'undefined') {
    const revealEl = (el) => {
      el.classList.remove('is-pending');
      el.classList.add('is-revealed');
    };
    revealEls.forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight + 40) {
        el.classList.add('is-pending');
      } else {
        revealEl(el);
      }
    });
    const revealVisible = () => {
      let remaining = 0;
      revealEls.forEach((el) => {
        if (!el.classList.contains('is-pending')) return;
        if (el.getBoundingClientRect().top <= window.innerHeight + 120) {
          revealEl(el);
        } else {
          remaining++;
        }
      });
      if (remaining === 0) window.removeEventListener('scroll', revealVisible);
    };
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight + 120) {
          revealEl(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px 120px 0px' });
    revealEls.forEach((el) => { if (el.classList.contains('is-pending')) obs.observe(el); });
    window.addEventListener('scroll', revealVisible, { passive: true });
  } else {
    revealEls.forEach((el) => el.classList.add('is-revealed'));
  }

  const cdDaysEl = document.getElementById('cdDays');
  const cdHoursEl = document.getElementById('cdHours');
  const cdMinsEl = document.getElementById('cdMins');
  const cdSecsEl = document.getElementById('cdSecs');
  if (cdDaysEl && typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG.eventStartsAt) {
    const targetMs = new Date(SITE_CONFIG.eventStartsAt).getTime();
    const updateCountdown = () => {
      const diff = Math.max(0, targetMs - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      cdDaysEl.textContent = String(d).padStart(2, '0');
      if (cdHoursEl) cdHoursEl.textContent = String(h).padStart(2, '0');
      if (cdMinsEl) cdMinsEl.textContent = String(m).padStart(2, '0');
      if (cdSecsEl) cdSecsEl.textContent = String(s).padStart(2, '0');
    };
    updateCountdown();
    if (!reducedMotion) {
      setInterval(updateCountdown, 1000);
    }
  }

  // Populate Event Snapshot card from SITE_CONFIG & EVENTS_DATA
  const snapDatesEl = document.getElementById('snapDates');
  const snapTentativeEl = document.getElementById('snapTentativeBadge');
  const snapVenueEl = document.getElementById('snapVenue');
  const snapDirectionsEl = document.getElementById('snapDirections');
  const snapFeeLineEl = document.getElementById('snapFeeLine');
  const snapRegBtnEl = document.getElementById('snapRegBtn');
  if (typeof SITE_CONFIG !== 'undefined') {
    if (snapDatesEl && SITE_CONFIG.eventDatesLabel) snapDatesEl.textContent = SITE_CONFIG.eventDatesLabel;
    if (snapTentativeEl) snapTentativeEl.classList.toggle('is-hidden', !SITE_CONFIG.datesTentative);
    if (snapVenueEl && SITE_CONFIG.venueShort) snapVenueEl.textContent = SITE_CONFIG.venueShort;
    if (snapDirectionsEl && SITE_CONFIG.directionsUrl) snapDirectionsEl.setAttribute('href', SITE_CONFIG.directionsUrl);
    if (snapFeeLineEl && typeof EVENTS_DATA !== 'undefined' && EVENTS_DATA.length > 0) {
      const minFee = Math.min(...EVENTS_DATA.map((e) => Number(e.fee) || 0).filter((f) => f > 0));
      if (Number.isFinite(minFee) && minFee > 0) {
        snapFeeLineEl.textContent = `Entry from ₹${minFee} per person`;
      }
    }
    const closedByTime = SITE_CONFIG.registrationClosesAt && Date.now() > new Date(SITE_CONFIG.registrationClosesAt).getTime();
    const isOpen = SITE_CONFIG.registrationOpen !== false && !closedByTime;
    if (!isOpen) {
      [snapRegBtnEl, document.getElementById('heroRegisterCta')].forEach((btn) => {
        if (!btn) return;
        btn.textContent = 'Registration closed';
        btn.removeAttribute('href');
        btn.setAttribute('aria-disabled', 'true');
        btn.classList.add('opacity-60', 'pointer-events-none');
      });
    }
  }

  // Pause moving collage / sponsor strips while they are off-screen (saves CPU and battery)
  if (typeof IntersectionObserver !== 'undefined') {
    const motionObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('is-offscreen', !entry.isIntersecting));
    }, { rootMargin: '80px 0px' });
    document.querySelectorAll('.hero-collage-stage, .marquee-wrapper').forEach((el) => motionObs.observe(el));
  }

  const mobileRegBar = document.getElementById('mobileRegisterBar');
  if (mobileRegBar) {
    if (PAGE === 'register') {
      mobileRegBar.classList.add('is-hidden');
    } else {
      const heroCtas = [document.getElementById('heroRegisterCta'), document.getElementById('snapRegBtn')];
      const heroCta = heroCtas.find((el) => el && el.offsetParent !== null) || heroCtas.find(Boolean);
      if (heroCta && typeof IntersectionObserver !== 'undefined') {
        const barObs = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            mobileRegBar.classList.toggle('is-visible', !entry.isIntersecting && window.scrollY > 120);
          });
        }, { threshold: 0 });
        barObs.observe(heroCta);
      } else {
        window.addEventListener('scroll', () => {
          mobileRegBar.classList.toggle('is-visible', window.scrollY > 260);
        }, { passive: true });
      }
    }
  }

  // Populate derived counts & dates from data.js
  if (typeof EVENTS_DATA !== 'undefined') {
    document.querySelectorAll('[data-events-count]').forEach((el) => {
      el.textContent = String(EVENTS_DATA.length);
    });
  }
  if (typeof PAST_SPONSORS !== 'undefined') {
    document.querySelectorAll('[data-sponsors-count]').forEach((el) => {
      el.textContent = String(PAST_SPONSORS.length);
    });
  }
  if (typeof TEAM_DATA !== 'undefined') {
    document.querySelectorAll('[data-team-count]').forEach((el) => {
      el.textContent = String(TEAM_DATA.length);
    });
  }
  if (typeof FACULTY_DATA !== 'undefined') {
    document.querySelectorAll('[data-faculty-count]').forEach((el) => {
      el.textContent = String(FACULTY_DATA.length);
    });
  }
  if (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG.eventDatesLabel) {
    const homeDatesBig = document.getElementById('homeDatesBig');
    const keyStripDates = document.getElementById('keyStripDates');
    if (homeDatesBig) homeDatesBig.textContent = SITE_CONFIG.eventDatesLabel;
    if (keyStripDates) keyStripDates.textContent = SITE_CONFIG.eventDatesLabel;
  }

  const homeEventsList = document.getElementById('homeEventsList');
  if (homeEventsList && typeof EVENTS_DATA !== 'undefined') {
    homeEventsList.innerHTML = renderHomeEventsList(EVENTS_DATA);
  }

  const homeFaqList = document.getElementById('homeFaqList');
  if (homeFaqList && typeof FAQ_DATA !== 'undefined') {
    homeFaqList.innerHTML = FAQ_DATA.map(
      (item) => `
        <details class="py-2 sm:py-4 group">
          <summary class="flex items-center justify-between gap-4 cursor-pointer font-semibold text-sm sm:text-base min-h-[44px] list-none">
            <span>${item.q}</span>
            <svg class="w-4 h-4 flex-shrink-0 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </summary>
          <p class="mt-2 text-sm leading-relaxed" style="color: var(--text-secondary);">${item.a}</p>
        </details>
      `
    ).join('');
  }

  // ---- SPONSORS MARQUEE (4 ROWS) & GRID ----
  const tracks = [
    document.getElementById('sponsorsMarqueeTrack1'),
    document.getElementById('sponsorsMarqueeTrack2'),
    document.getElementById('sponsorsMarqueeTrack3'),
    document.getElementById('sponsorsMarqueeTrack4')
  ];
  if (tracks[0] && typeof PAST_SPONSORS !== 'undefined') {
    const buildPill = (sp) => `
      <div class="sponsor-pill" title="${sp.name}">
        <div class="sponsor-logo-plate">
          <img src="${sp.logo}" alt="${sp.name}" loading="lazy" />
        </div>
        <span class="text-sm sm:text-xs font-semibold whitespace-nowrap">${sp.name}</span>
      </div>
    `;
    const activeTracks = tracks.filter(Boolean);
    const chunkCount = activeTracks.length;
    const baseSize = Math.floor(PAST_SPONSORS.length / chunkCount);
    const extra = PAST_SPONSORS.length % chunkCount;
    let offset = 0;
    activeTracks.forEach((trackEl, i) => {
      const size = baseSize + (i < extra ? 1 : 0);
      const row = PAST_SPONSORS.slice(offset, offset + size);
      offset += size;
      const html = row.map(buildPill).join('');
      trackEl.innerHTML = html + html;
    });
  }

  const sponsorsGrid = document.getElementById('sponsorsGrid');
  if (sponsorsGrid && typeof PAST_SPONSORS !== 'undefined') {
    sponsorsGrid.innerHTML = PAST_SPONSORS.map(
      (sp) => `
        <div class="surface-card p-4 flex flex-col items-center justify-center text-center gap-2">
          <div class="sponsor-logo-plate">
            <img src="${sp.logo}" alt="${sp.name}" loading="lazy" />
          </div>
          <div class="text-xs font-semibold">${sp.name}</div>
        </div>
      `
    ).join('');
  }

  // ---- EVENTS PAGE ----
  const eventsGrid = document.getElementById('eventsGridContainer');
  if (eventsGrid && typeof EVENTS_DATA !== 'undefined') {
    let activeCat = 'All';

    function renderEventsPage() {
      const list = activeCat === 'All' ? EVENTS_DATA : EVENTS_DATA.filter((e) => e.category === activeCat);
      eventsGrid.innerHTML = list
        .map((ev, idx) => {
          const isFeatured = activeCat === 'All' && idx === 0;
          const totalTeamFee = ev.fee * ev.maxTeam;
          const feeLabel = ev.maxTeam > 1 ? `₹${ev.fee} / person (₹${totalTeamFee} team)` : `₹${ev.fee}`;
          return `
            <article id="event-${ev.id}" class="surface-card p-6 flex flex-col justify-between ${isFeatured ? 'md:col-span-2 lg:col-span-3' : ''}">
              <div>
                <div class="flex items-center justify-between gap-2 mb-3">
                  <span class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style="color: var(--gold-primary);">
                    ${getEventIconSvg(ev.icon)}
                    <span>${ev.category}</span>
                  </span>
                  <span class="text-xs font-semibold" style="color: var(--text-muted);">${ev.format}</span>
                </div>
                <h2 class="font-display text-xl sm:text-2xl font-bold">${ev.title}</h2>
                <div class="text-sm font-bold mt-1" style="color: var(--gold-primary);">${feeLabel}</div>
                <p class="text-sm mt-3 leading-relaxed" style="color: var(--text-secondary);">${ev.desc}</p>
                <ul class="mt-4 space-y-1.5 text-xs leading-relaxed" style="color: var(--text-secondary);">
                  ${ev.rulesSummary.map((line) => `<li>• ${line}</li>`).join('')}
                </ul>
                <details class="mt-4 border-t pt-3" style="border-color: var(--border-subtle);">
                  <summary class="cursor-pointer text-xs font-semibold min-h-[44px] inline-flex items-center" style="color: var(--gold-primary);">
                    Read full rules
                  </summary>
                  <ol class="mt-2 space-y-1.5 text-xs list-decimal pl-4 leading-relaxed" style="color: var(--text-secondary);">
                    ${ev.rules.map((r) => `<li>${r}</li>`).join('')}
                  </ol>
                </details>
              </div>
              <div class="mt-5 pt-4 border-t" style="border-color: var(--border-subtle);">
                <a href="register.html?event=${encodeURIComponent(ev.id)}" class="btn-gold w-full min-h-[44px] py-2.5 text-sm font-semibold inline-flex items-center justify-center">
                  Register for ${ev.title}
                </a>
              </div>
            </article>
          `;
        })
        .join('');
    }

    document.querySelectorAll('[data-filter-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.getAttribute('data-filter-cat') || 'All';
        document.querySelectorAll('[data-filter-cat]').forEach((b) => {
          const active = b.getAttribute('data-filter-cat') === activeCat;
          b.className = `${active ? 'btn-gold' : 'btn-outline'} px-4 py-2.5 min-h-[44px] text-sm font-semibold`;
        });
        renderEventsPage();
      });
    });

    renderEventsPage();
  }

  const guidelinesList = document.getElementById('generalGuidelinesList');
  if (guidelinesList && typeof GENERAL_GUIDELINES !== 'undefined') {
    guidelinesList.innerHTML = GENERAL_GUIDELINES.map(
      (g, i) => `
        <div class="surface-card p-5">
          <h3 class="font-bold text-base">${i + 1}. ${g.title}</h3>
          <p class="text-sm mt-1.5 leading-relaxed" style="color: var(--text-secondary);">${g.desc}</p>
        </div>
      `
    ).join('');
  }

  // ---- ABOUT PAGE (Faculty + Student Team) ----
  const facultyGrid = document.getElementById('facultyGrid');
  if (facultyGrid && typeof FACULTY_DATA !== 'undefined') {
    facultyGrid.innerHTML = FACULTY_DATA.map(
      (f) => `
        <div class="surface-card p-5 flex items-start gap-4">
          <div class="avatar-photo">
            <img src="${f.photo}" alt="${f.name}" width="56" height="56" class="avatar-img" loading="lazy" />
          </div>
          <div>
            <span class="text-xs font-bold uppercase tracking-wider" style="color: var(--gold-primary);">${f.badge}</span>
            <h3 class="font-bold text-base mt-0.5">${f.name}</h3>
            <p class="text-xs mt-1" style="color: var(--text-secondary);">${f.role}</p>
            ${f.phoneDisplay ? `<a href="tel:${f.phoneRaw}" class="inline-block text-xs font-semibold mt-2 min-h-[44px] leading-[44px]" style="color: var(--gold-primary);">${f.phoneDisplay}</a>` : ''}
          </div>
        </div>
      `
    ).join('');
  }

  const studentTeamGrid = document.getElementById('studentTeamGrid');
  if (studentTeamGrid && typeof TEAM_DATA !== 'undefined') {
    let activeTeamCat = 'All';
    const teamSearchInput = document.getElementById('teamSearchInput');
    const teamEmptyMsg = document.getElementById('teamEmptyMsg');

    function renderTeam() {
      const q = (teamSearchInput ? teamSearchInput.value : '').trim().toLowerCase();
      const filtered = TEAM_DATA.filter((m) => {
        if (activeTeamCat !== 'All' && m.category !== activeTeamCat) return false;
        return !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q) || m.category.toLowerCase().includes(q);
      });
      if (teamEmptyMsg) teamEmptyMsg.classList.toggle('is-hidden', filtered.length > 0);
      studentTeamGrid.innerHTML = filtered
        .map(
          (m) => `
            <div class="surface-card p-5 flex items-start gap-3.5">
              <div class="avatar-photo">
                <img src="${m.photo}" alt="${m.name}" width="56" height="56" class="avatar-img" loading="lazy" />
              </div>
              <div class="min-w-0">
                <div class="text-xs font-semibold uppercase" style="color: var(--gold-primary);">${m.category}</div>
                <h3 class="font-bold text-sm sm:text-base mt-0.5">${m.name}</h3>
                <div class="text-xs mt-0.5" style="color: var(--text-secondary);">${m.role}</div>
                ${m.phoneDisplay ? `<a href="tel:+${m.phoneRaw}" class="inline-block text-xs font-semibold mt-1" style="color: var(--gold-primary);">${m.phoneDisplay}</a>` : ''}
              </div>
            </div>
          `
        )
        .join('');
    }

    document.querySelectorAll('[data-team-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTeamCat = btn.getAttribute('data-team-cat') || 'All';
        document.querySelectorAll('[data-team-cat]').forEach((b) => {
          const active = b.getAttribute('data-team-cat') === activeCatSafe(activeTeamCat);
          b.className = `${active ? 'btn-gold' : 'btn-outline'} px-4 py-2 min-h-[44px] text-xs sm:text-sm font-semibold`;
        });
        renderTeam();
      });
    });
    function activeCatSafe(c) { return c; }

    if (teamSearchInput) teamSearchInput.addEventListener('input', renderTeam);
    renderTeam();
  }

  // ---- REGISTER PAGE ----
  const delegateRegForm = document.getElementById('delegateRegForm');
  if (!delegateRegForm) return;

  const regMgmtContainer = document.getElementById('regMgmtEventsContainer');
  const regNonMgmtContainer = document.getElementById('regNonMgmtEventsContainer');
  const selectedEventsCountBadge = document.getElementById('selectedEventsCountBadge');
  const teamMembersDynamicSection = document.getElementById('teamMembersDynamicSection');
  const teamSizeHintText = document.getElementById('teamSizeHintText');
  const teamRosterCountPill = document.getElementById('teamRosterCountPill');
  const regErrorBanner = document.getElementById('regErrorBanner');

  let selectedEventId = null;
  const eventCapacity = {};
  const teammateCache = {};

  const PAYLOAD_KEY = 'ascend26.lastPayload';
  const STORE_KEY = 'ascend26.registration';
  function persistLastPayload(p) {
    try { localStorage.setItem(PAYLOAD_KEY, JSON.stringify(p)); } catch (err) {}
  }
  function recallLastPayload() {
    try { return JSON.parse(localStorage.getItem(PAYLOAD_KEY) || 'null'); } catch (err) { return null; }
  }
  function rememberRegistration(ref, phone, key) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ ref: ref, phone: phone || '', k: key || '' })); } catch (err) {}
  }
  function recallRegistration() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (err) { return null; }
  }

  let lastPayload = recallLastPayload();
  let latestRefId = (lastPayload && lastPayload.refId) || '';

  function makeRefId() {
    const t = Date.now().toString(36).slice(-5).toUpperCase();
    const r = Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0');
    return 'ASC26-' + t + r;
  }

  function normalizePhone(raw) {
    let d = String(raw).replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) ? d : null;
  }

  function isValidEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  }

  function sheetSafe(v) {
    const str = String(v == null ? '' : v).slice(0, 500);
    return /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
  }

  function sheetPayloadOf(p) {
    const out = {};
    Object.keys(p).forEach((k) => {
      if (!k.startsWith('__')) out[k] = p[k];
    });
    return out;
  }

  function showRegError(msg) {
    if (!regErrorBanner) return;
    regErrorBanner.textContent = msg;
    regErrorBanner.classList.remove('is-hidden');
  }

  function clearFieldErrors(scopeEl = delegateRegForm) {
    if (!scopeEl) return;
    scopeEl.querySelectorAll('.input-error').forEach((el) => {
      el.classList.remove('input-error');
      el.removeAttribute('aria-invalid');
    });
    scopeEl.querySelectorAll('.field-error-msg').forEach((el) => el.remove());
    if (regErrorBanner) {
      regErrorBanner.textContent = '';
      regErrorBanner.classList.add('is-hidden');
    }
  }

  function setFieldError(el, msg) {
    if (!el) return;
    el.classList.add('input-error');
    el.setAttribute('aria-invalid', 'true');
    const parent = el.parentElement;
    if (!parent) return;
    const existing = parent.querySelector('.field-error-msg');
    if (existing) {
      existing.textContent = msg;
      return;
    }
    const p = document.createElement('p');
    p.className = 'field-error-msg';
    p.setAttribute('role', 'alert');
    p.textContent = msg;
    el.insertAdjacentElement('afterend', p);
  }

  let currentRegStep = 1;
  function goToRegStep(stepNum) {
    currentRegStep = stepNum;
    [1, 2, 3].forEach((n) => {
      const panel = document.getElementById('regStep' + n);
      if (panel) panel.classList.toggle('is-hidden', n !== stepNum);
      const btn = document.querySelector('[data-reg-step-btn="' + n + '"]');
      if (btn) {
        btn.classList.toggle('is-active', n === stepNum);
        btn.classList.toggle('is-complete', n < stepNum);
        if (n === stepNum) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      }
    });
    const stepTag = document.getElementById('regSummaryStepTag');
    if (stepTag) stepTag.textContent = 'Step ' + stepNum + ' of 3';
    if (regErrorBanner) regErrorBanner.classList.add('is-hidden');
  }

  delegateRegForm.addEventListener('input', (e) => {
    const t = e.target;
    if (!t || !t.classList) return;
    t.classList.remove('input-error');
    t.removeAttribute('aria-invalid');
    const errEl = t.parentElement && t.parentElement.querySelector('.field-error-msg');
    if (errEl) errEl.remove();
  });

  delegateRegForm.addEventListener('change', (e) => {
    const t = e.target;
    if (!t || !t.classList) return;
    t.classList.remove('input-error');
    t.removeAttribute('aria-invalid');
    const errEl = t.parentElement && t.parentElement.querySelector('.field-error-msg');
    if (errEl) errEl.remove();
  });

  function setSyncNotice(state) {
    const n = document.getElementById('syncNotice');
    if (!n) return;
    n.classList.toggle('is-hidden', state !== 'failed');
    if (state === 'failed') {
      n.textContent = 'Notice: Could not reach the registration server. Please use WhatsApp or retry in a moment.';
    }
  }

  function syncToSheet(payload) {
    return fetch(SITE_CONFIG.sheetEndpoint, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    })
      .then(() => setSyncNotice('ok'))
      .catch((err) => {
        console.error('Sheet sync error:', err);
        setSyncNotice('failed');
      });
  }

  function renderUpiQr(text) {
    const box = document.getElementById('upiQrContainer');
    if (!box) return;
    try {
      if (typeof qrcode === 'undefined') throw new Error('qrcode lib missing');
      const qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      box.innerHTML = qr.createImgTag(5, 0);
      const img = box.querySelector('img');
      if (img) {
        img.className = 'w-full h-full object-contain block mx-auto';
        img.alt = 'UPI Payment QR Code';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.display = 'block';
      }
    } catch (err) {
      box.innerHTML = '<div class="p-3 text-xs text-red-600 font-medium text-center">QR unavailable — use the Pay button or UPI ID below.</div>';
    }
  }

  function registrationIsOpen() {
    if (!SITE_CONFIG.registrationOpen) return false;
    if (SITE_CONFIG.registrationClosesAt && Date.now() > new Date(SITE_CONFIG.registrationClosesAt).getTime()) return false;
    return true;
  }

  function applyRegistrationState() {
    const open = registrationIsOpen();
    document.getElementById('regFormGrid').classList.toggle('is-hidden', !open);
    document.getElementById('regClosedNotice').classList.toggle('is-hidden', open);
    const closedWa = document.getElementById('regClosedWa');
    if (closedWa) {
      closedWa.setAttribute('href', 'https://wa.me/' + SITE_CONFIG.coordinatorWhatsApp + '?text=' + encodeURIComponent("Hello ASCEND desk, I have a query about ASCEND '26 registration."));
    }
    const note = document.getElementById('regDeadlineNote');
    if (note && open && SITE_CONFIG.registrationClosesAt) {
      note.textContent =
        'Registrations close ' +
        new Date(SITE_CONFIG.registrationClosesAt).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) +
        ' IST';
      note.classList.remove('is-hidden');
    } else if (note) {
      note.classList.add('is-hidden');
    }
  }
  applyRegistrationState();

  function saveCurrentTeammateInputs() {
    for (let i = 2; i <= SITE_CONFIG.maxRoster; i++) {
      const nEl = document.getElementById(`tmName_${i}`);
      if (!nEl) continue;
      teammateCache[i] = {
        name: nEl.value || '',
        phone: document.getElementById(`tmPhone_${i}`)?.value || '',
        email: document.getElementById(`tmEmail_${i}`)?.value || '',
        program: document.getElementById(`tmProgram_${i}`)?.value || '',
        programOther: document.getElementById(`tmProgramOther_${i}`)?.value || '',
        year: document.getElementById(`tmYear_${i}`)?.value || '',
        diet: document.getElementById(`tmDiet_${i}`)?.value || ''
      };
    }
  }

  function setFieldDuplicateState(inputEl, warnEl, message) {
    if (!inputEl || !warnEl) return;
    if (message) {
      inputEl.classList.add('input-error');
      warnEl.textContent = message;
      warnEl.classList.remove('is-hidden');
    } else {
      inputEl.classList.remove('input-error');
      warnEl.textContent = '';
      warnEl.classList.add('is-hidden');
    }
  }

  function checkRosterDuplicates(showAlertOnBlur = false) {
    const chosen = EVENTS_DATA.find((e) => e.id === selectedEventId);
    if (!chosen || chosen.maxTeam <= 1) return true;
    const normName = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const leadName = document.getElementById('regName')?.value.trim() || '';
    const leadPhone = normalizePhone(document.getElementById('regPhone')?.value || '') || '';
    const leadEmail = (document.getElementById('regEmail')?.value || '').trim().toLowerCase();
    const cleanLeadName = normName(leadName);
    let hasDuplicate = false;
    let duplicateMsg = '';

    for (let i = 2; i <= chosen.maxTeam; i++) {
      const nameInput = document.getElementById(`tmName_${i}`);
      const phoneInput = document.getElementById(`tmPhone_${i}`);
      const emailInput = document.getElementById(`tmEmail_${i}`);
      if (!nameInput || !phoneInput || !emailInput) continue;

      const nameWarn = document.getElementById(`tmNameWarn_${i}`);
      const phoneWarn = document.getElementById(`tmPhoneWarn_${i}`);
      const emailWarn = document.getElementById(`tmEmailWarn_${i}`);

      const cleanTmName = normName(nameInput.value.trim());
      const tmEmail = emailInput.value.trim().toLowerCase();
      const tmPhone = normalizePhone(phoneInput.value.trim()) || '';

      setFieldDuplicateState(nameInput, nameWarn, '');
      setFieldDuplicateState(phoneInput, phoneWarn, '');
      setFieldDuplicateState(emailInput, emailWarn, '');

      if (cleanTmName.length >= 3) {
        if (cleanLeadName.length >= 3 && cleanTmName === cleanLeadName) {
          hasDuplicate = true;
          duplicateMsg = `Team Member ${i} has the same name as Lead Delegate (${leadName}).`;
          setFieldDuplicateState(nameInput, nameWarn, 'Cannot match Lead Delegate');
        } else {
          for (let j = 2; j < i; j++) {
            const otherName = normName(document.getElementById(`tmName_${j}`)?.value || '');
            if (otherName.length >= 3 && cleanTmName === otherName) {
              hasDuplicate = true;
              duplicateMsg = `Team Member ${i} has the same name as Team Member ${j}.`;
              setFieldDuplicateState(nameInput, nameWarn, `Matches Team Member ${j}`);
              break;
            }
          }
        }
      }

      if (tmPhone) {
        if (leadPhone && tmPhone === leadPhone) {
          hasDuplicate = true;
          duplicateMsg = `Mobile +91 ${tmPhone} is already used for Lead Delegate.`;
          setFieldDuplicateState(phoneInput, phoneWarn, 'Cannot match Lead Delegate');
        } else {
          for (let j = 2; j < i; j++) {
            const otherPhone = normalizePhone(document.getElementById(`tmPhone_${j}`)?.value || '') || '';
            if (otherPhone && tmPhone === otherPhone) {
              hasDuplicate = true;
              duplicateMsg = `Mobile +91 ${tmPhone} is already used for Team Member ${j}.`;
              setFieldDuplicateState(phoneInput, phoneWarn, `Matches Team Member ${j}`);
              break;
            }
          }
        }
      }

      if (tmEmail && isValidEmail(tmEmail)) {
        if (leadEmail && tmEmail === leadEmail) {
          hasDuplicate = true;
          duplicateMsg = `Email ${tmEmail} is already used for Lead Delegate.`;
          setFieldDuplicateState(emailInput, emailWarn, 'Cannot match Lead Delegate');
        } else {
          for (let j = 2; j < i; j++) {
            const otherEmail = (document.getElementById(`tmEmail_${j}`)?.value || '').trim().toLowerCase();
            if (otherEmail && tmEmail === otherEmail) {
              hasDuplicate = true;
              duplicateMsg = `Email ${tmEmail} is already used for Team Member ${j}.`;
              setFieldDuplicateState(emailInput, emailWarn, `Matches Team Member ${j}`);
              break;
            }
          }
        }
      }
    }

    if (hasDuplicate && showAlertOnBlur) {
      showToast(duplicateMsg || 'Duplicate team member details detected.');
    }
    return !hasDuplicate;
  }

  function updateLiveFeeSummary() {
    const liveFeeBreakdownEl = document.getElementById('regLiveFeeBreakdown');
    const liveFeeTotalEl = document.getElementById('regLiveFeeTotal');
    const summaryEventEl = document.getElementById('regSummaryEvent');
    const summaryTeamEl = document.getElementById('regSummaryTeam');
    if (!liveFeeTotalEl || !liveFeeBreakdownEl) return;

    const chosen = EVENTS_DATA.find((e) => e.id === selectedEventId);
    if (!chosen) {
      liveFeeTotalEl.textContent = '₹0';
      liveFeeBreakdownEl.textContent = 'Select an event in Step 2 to view fee breakdown';
      if (summaryEventEl) summaryEventEl.textContent = 'None selected';
      if (summaryTeamEl) summaryTeamEl.textContent = '—';
      return;
    }

    if (summaryEventEl) summaryEventEl.textContent = chosen.title;
    if (summaryTeamEl) summaryTeamEl.textContent = chosen.maxTeam > 1 ? `${chosen.maxTeam} members` : '1 (Individual)';

    const isSpot = chosen.id === 'reel-making' || chosen.id === 'spot-games';
    const accomEl = document.getElementById('regAccommodation');
    const isPaidAccom = accomEl && (accomEl.value.includes('Yes') || accomEl.value.includes('Paid'));
    const spotFoodEl = document.getElementById('regSpotFood');
    const hasSpotFood = isSpot && spotFoodEl && spotFoodEl.value.startsWith('Yes');

    const baseFee = chosen.fee * chosen.maxTeam;
    const accomFee = isPaidAccom ? 100 * chosen.maxTeam : 0;
    const foodFee = hasSpotFood ? 100 : 0;
    const totalFee = baseFee + accomFee + foodFee;

    const parts = [];
    parts.push(chosen.maxTeam > 1 ? `${chosen.title} (₹${chosen.fee} × ${chosen.maxTeam} = ₹${baseFee})` : `${chosen.title} (₹${baseFee})`);
    if (accomFee > 0) parts.push(chosen.maxTeam > 1 ? `Paid Stay (${chosen.maxTeam} × ₹100 = ₹${accomFee})` : `Paid Stay (₹${accomFee})`);
    if (foodFee > 0) parts.push(`Festival Lunch (₹${foodFee})`);

    liveFeeTotalEl.textContent = '₹' + totalFee;
    liveFeeBreakdownEl.textContent = parts.length > 1 ? `${parts.join(' + ')} = ₹${totalFee}` : parts[0];
  }

  function renderRegisterEventCards() {
    saveCurrentTeammateInputs();
    const buildCard = (ev) => {
      const capInfo = eventCapacity[ev.id];
      const isFull = !!(capInfo && capInfo.full);
      if (isFull && selectedEventId === ev.id) selectedEventId = null;
      const isSelected = !isFull && selectedEventId === ev.id;
      const isTeam = ev.maxTeam > 1;
      return `
        <div data-select-reg-event="${ev.id}" ${isFull ? 'data-event-full="true" aria-disabled="true"' : ''} class="event-check-card ${isSelected ? 'is-selected' : ''} ${isFull ? 'opacity-60 cursor-not-allowed' : ''}" role="radio" aria-checked="${isSelected}" tabindex="${isFull ? '-1' : '0'}">
          <div class="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
               style="border: 2px solid ${isSelected ? 'var(--gold-primary)' : 'var(--border-strong)'}; background: ${isSelected ? 'var(--gold-primary)' : 'transparent'};">
            ${isSelected ? '<div class="w-2 h-2 rounded-full" style="background: #FFFFFF;"></div>' : ''}
          </div>
          <div class="flex-grow min-w-0 flex items-center justify-between gap-2.5">
            <div class="min-w-0 pr-1">
              <div class="font-bold text-sm leading-snug">${ev.title}</div>
              <div class="text-xs mt-0.5" style="color: var(--text-muted);">${ev.format}${isFull ? ' · <strong style="color:var(--status-error);">Entries full</strong>' : ''}</div>
            </div>
            <div class="text-right flex-shrink-0">
              ${isFull
                ? '<span class="text-xs font-bold uppercase px-2 py-0.5 rounded" style="background:rgba(185,28,28,0.1);color:var(--status-error);">Entries full</span>'
                : `<div class="text-xs sm:text-sm font-bold whitespace-nowrap" style="color: var(--gold-primary);">₹${ev.fee}${isTeam ? '<span class="text-xs font-normal" style="color: var(--text-muted);"> / person</span>' : ''}</div>${isTeam ? `<div class="text-xs whitespace-nowrap mt-0.5" style="color: var(--text-muted);">(₹${ev.fee * ev.maxTeam} / team)</div>` : ''}`}
            </div>
          </div>
        </div>
      `;
    };

    if (regMgmtContainer) regMgmtContainer.innerHTML = EVENTS_DATA.filter((e) => e.category === 'Management').map(buildCard).join('');
    if (regNonMgmtContainer) regNonMgmtContainer.innerHTML = EVENTS_DATA.filter((e) => e.category === 'Non-Management').map(buildCard).join('');

    const chosen = EVENTS_DATA.find((e) => e.id === selectedEventId);
    if (selectedEventsCountBadge) {
      selectedEventsCountBadge.textContent = chosen ? '1 Selected: ' + chosen.title : 'No Event Selected';
    }

    const container = document.getElementById('teamMembersInputsContainer');
    if (!chosen || chosen.maxTeam <= 1) {
      teamMembersDynamicSection.classList.add('is-hidden');
      if (container) container.innerHTML = '';
    } else {
      teamMembersDynamicSection.classList.remove('is-hidden');
      const needed = chosen.maxTeam - 1;
      if (teamRosterCountPill) teamRosterCountPill.textContent = `${chosen.maxTeam} Members Total`;
      if (teamSizeHintText) {
        teamSizeHintText.textContent = `${chosen.title} requires ${chosen.maxTeam} members from the same institution. Lead Delegate is Member 1. Enter details for the remaining ${needed} teammate${needed > 1 ? 's' : ''}:`;
      }
      let cardsHtml = '';
      for (let i = 2; i <= chosen.maxTeam; i++) {
        const cached = teammateCache[i] || {};
        cardsHtml += `
          <div class="teammate-card">
            <div class="teammate-card-header">
              <div class="flex items-center gap-3">
                <span class="teammate-num-badge">0${i}</span>
                <span class="text-xs sm:text-sm font-bold uppercase tracking-wider">Team Member ${i}</span>
              </div>
              <span class="teammate-inst-badge">Same Institution</span>
            </div>
            <div class="teammate-grid">
              <div>
                <label for="tmName_${i}">Full Name *</label>
                <input type="text" id="tmName_${i}" autocomplete="off" class="input-field text-sm" placeholder="Member ${i} Name" value="${cached.name || ''}" required />
                <div id="tmNameWarn_${i}" class="roster-field-warn is-hidden"></div>
              </div>
              <div>
                <label for="tmPhone_${i}">Phone / WhatsApp *</label>
                <input type="tel" id="tmPhone_${i}" autocomplete="off" class="input-field text-sm" placeholder="+91 98765 43210" value="${cached.phone || ''}" required />
                <div id="tmPhoneWarn_${i}" class="roster-field-warn is-hidden"></div>
              </div>
              <div>
                <label for="tmEmail_${i}">Email Address *</label>
                <input type="email" id="tmEmail_${i}" autocomplete="off" class="input-field text-sm" placeholder="member${i}@gmail.com" value="${cached.email || ''}" required />
                <div id="tmEmailWarn_${i}" class="roster-field-warn is-hidden"></div>
              </div>
              <div>
                <label for="tmProgram_${i}">Department / Program *</label>
                <select id="tmProgram_${i}" class="input-field text-sm tm-prog-select" data-member="${i}" required>
                  <option value="" disabled ${!cached.program ? 'selected' : ''}>Select Department / Program</option>
                  <option value="MBA" ${cached.program === 'MBA' ? 'selected' : ''}>MBA</option>
                  <option value="M.Com" ${cached.program === 'M.Com' ? 'selected' : ''}>M.Com</option>
                  <option value="BBA" ${cached.program === 'BBA' ? 'selected' : ''}>BBA</option>
                  <option value="B.Com" ${cached.program === 'B.Com' ? 'selected' : ''}>B.Com</option>
                  <option value="BCA" ${cached.program === 'BCA' ? 'selected' : ''}>BCA</option>
                  <option value="MCA" ${cached.program === 'MCA' ? 'selected' : ''}>MCA</option>
                  <option value="B.Tech / B.E" ${cached.program === 'B.Tech / B.E' ? 'selected' : ''}>B.Tech / B.E</option>
                  <option value="B.Sc" ${cached.program === 'B.Sc' ? 'selected' : ''}>B.Sc</option>
                  <option value="M.Sc" ${cached.program === 'M.Sc' ? 'selected' : ''}>M.Sc</option>
                  <option value="BA" ${cached.program === 'BA' ? 'selected' : ''}>BA</option>
                  <option value="MA" ${cached.program === 'MA' ? 'selected' : ''}>MA</option>
                  <option value="Other" ${cached.program === 'Other' ? 'selected' : ''}>Other (Specify)</option>
                </select>
                <div id="tmProgramOtherWrap_${i}" class="${cached.program === 'Other' ? '' : 'is-hidden'} mt-2.5">
                  <label for="tmProgramOther_${i}">Specify Department / Program *</label>
                  <input type="text" id="tmProgramOther_${i}" class="input-field text-sm" placeholder="e.g., B.Voc Banking" value="${cached.programOther || ''}" autocomplete="off" />
                </div>
              </div>
              <div>
                <label for="tmYear_${i}">Year of Study *</label>
                <select id="tmYear_${i}" class="input-field text-sm" required>
                  <option value="" disabled ${!cached.year ? 'selected' : ''}>Select Year of Study</option>
                  <option value="1st Year" ${cached.year === '1st Year' ? 'selected' : ''}>1st Year</option>
                  <option value="2nd Year" ${cached.year === '2nd Year' ? 'selected' : ''}>2nd Year</option>
                  <option value="3rd Year" ${cached.year === '3rd Year' ? 'selected' : ''}>3rd Year</option>
                  <option value="4th Year / Final" ${cached.year === '4th Year / Final' ? 'selected' : ''}>4th Year / Final</option>
                </select>
              </div>
              <div>
                <label for="tmDiet_${i}">Dietary Preference *</label>
                <select id="tmDiet_${i}" class="input-field text-sm" required>
                  <option value="" disabled ${!cached.diet ? 'selected' : ''}>Select Dietary Preference</option>
                  <option value="Non-Veg" ${cached.diet === 'Non-Veg' ? 'selected' : ''}>Non-Vegetarian</option>
                  <option value="Veg" ${cached.diet === 'Veg' ? 'selected' : ''}>Pure Vegetarian</option>
                </select>
              </div>
            </div>
          </div>
        `;
      }
      if (container) {
        container.innerHTML = cardsHtml;
        checkRosterDuplicates(false);
      }
    }

    const foodFlagshipNotice = document.getElementById('foodFlagshipNotice');
    const foodSpotOptionBox = document.getElementById('foodSpotOptionBox');
    const leadDietaryFieldWrap = document.getElementById('leadDietaryFieldWrap');
    const regDietaryEl = document.getElementById('regDietary');
    const isSpot = selectedEventId === 'reel-making' || selectedEventId === 'spot-games';

    if (foodFlagshipNotice && foodSpotOptionBox) {
      foodFlagshipNotice.classList.toggle('is-hidden', isSpot);
      foodSpotOptionBox.classList.toggle('is-hidden', !isSpot);
    }
    if (leadDietaryFieldWrap && regDietaryEl) {
      leadDietaryFieldWrap.classList.toggle('is-hidden', isSpot);
      if (isSpot) regDietaryEl.removeAttribute('required');
      else regDietaryEl.setAttribute('required', 'required');
    }
    updateLiveFeeSummary();
  }

  // Preselect event from URL ?event=<id>
  const urlParams = new URLSearchParams(window.location.search);
  const preEvent = urlParams.get('event');
  if (preEvent && EVENTS_DATA.some((e) => e.id === preEvent)) {
    selectedEventId = preEvent;
  }

  const regAccomEl = document.getElementById('regAccommodation');
  if (regAccomEl) regAccomEl.addEventListener('change', updateLiveFeeSummary);
  const regSpotFoodEl = document.getElementById('regSpotFood');
  if (regSpotFoodEl) regSpotFoodEl.addEventListener('change', updateLiveFeeSummary);

  renderRegisterEventCards();

  // Fetch live event capacity (e.g. IPL Auction 30-team cap)
  fetch(SITE_CONFIG.sheetEndpoint + '?action=capacity')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && data.capacity) {
        Object.assign(eventCapacity, data.capacity);
        renderRegisterEventCards();
      }
    })
    .catch(() => {});

  document.addEventListener('click', (e) => {
    const selectCard = e.target.closest('[data-select-reg-event]');
    if (selectCard) {
      if (selectCard.getAttribute('data-event-full') === 'true') return;
      selectedEventId = selectCard.getAttribute('data-select-reg-event');
      renderRegisterEventCards();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    const card = e.target.closest && e.target.closest('[data-select-reg-event]');
    if (!card || e.target !== card || card.getAttribute('data-event-full') === 'true') return;
    e.preventDefault();
    const id = card.getAttribute('data-select-reg-event');
    selectedEventId = id;
    renderRegisterEventCards();
    const again = document.querySelector('[data-select-reg-event="' + id + '"]');
    if (again) again.focus();
  });

  const regProgramSelect = document.getElementById('regProgram');
  const regProgramOtherWrap = document.getElementById('regProgramOtherWrap');
  const regProgramOtherInput = document.getElementById('regProgramOther');
  if (regProgramSelect && regProgramOtherWrap) {
    regProgramSelect.addEventListener('change', () => {
      const isOther = regProgramSelect.value === 'Other';
      regProgramOtherWrap.classList.toggle('is-hidden', !isOther);
      if (regProgramOtherInput) {
        if (isOther) {
          regProgramOtherInput.setAttribute('required', 'required');
          regProgramOtherInput.focus();
        } else {
          regProgramOtherInput.removeAttribute('required');
          regProgramOtherInput.value = '';
        }
      }
    });
  }

  document.addEventListener('change', (e) => {
    if (e.target && e.target.classList && e.target.classList.contains('tm-prog-select')) {
      const idx = e.target.getAttribute('data-member');
      const wrap = document.getElementById(`tmProgramOtherWrap_${idx}`);
      const inp = document.getElementById(`tmProgramOther_${idx}`);
      if (wrap) {
        const isOther = e.target.value === 'Other';
        wrap.classList.toggle('is-hidden', !isOther);
        if (inp) {
          if (isOther) {
            inp.setAttribute('required', 'required');
            inp.focus();
          } else {
            inp.removeAttribute('required');
            inp.value = '';
          }
        }
      }
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target && ['regName', 'regPhone', 'regEmail'].includes(e.target.id)) {
      checkRosterDuplicates(false);
    } else if (e.target && e.target.id && (e.target.id.startsWith('tmName_') || e.target.id.startsWith('tmPhone_') || e.target.id.startsWith('tmEmail_'))) {
      checkRosterDuplicates(false);
    }
  });
  document.addEventListener('focusout', (e) => {
    if (e.target && e.target.id && (e.target.id.startsWith('tmName_') || e.target.id.startsWith('tmPhone_') || e.target.id.startsWith('tmEmail_'))) {
      checkRosterDuplicates(true);
    }
  });

  const referralSelect = document.getElementById('regReferralSource');
  const dcmsCard = document.getElementById('dcmsReferralCard');
  const dcmsNameInput = document.getElementById('regDcmsStudentName');
  if (referralSelect && dcmsCard) {
    referralSelect.addEventListener('change', () => {
      const isDcms = referralSelect.value === 'Student from DCMS, University of Calicut';
      dcmsCard.classList.toggle('is-hidden', !isDcms);
      if (dcmsNameInput) {
        if (isDcms) {
          dcmsNameInput.setAttribute('required', 'required');
          dcmsNameInput.focus();
        } else {
          dcmsNameInput.removeAttribute('required');
        }
      }
    });
  }

  function validateStep1() {
    clearFieldErrors(document.getElementById('regStep1'));
    const errors = [];
    const nameEl = document.getElementById('regName');
    const emailEl = document.getElementById('regEmail');
    const phoneEl = document.getElementById('regPhone');
    const collegeEl = document.getElementById('regCollege');
    const progEl = document.getElementById('regProgram');
    const progOtherEl = document.getElementById('regProgramOther');
    const yearEl = document.getElementById('regYear');
    const dietEl = document.getElementById('regDietary');

    if (!nameEl || !nameEl.value.trim()) errors.push([nameEl, 'Enter the lead delegate full name.']);
    const emailVal = emailEl ? emailEl.value.trim() : '';
    if (!emailVal || !isValidEmail(emailVal)) errors.push([emailEl, 'Enter a valid email address.']);
    const phoneVal = phoneEl ? normalizePhone(phoneEl.value.trim()) : null;
    if (!phoneVal) errors.push([phoneEl, 'Enter a valid 10-digit Indian mobile number.']);
    if (!collegeEl || !collegeEl.value.trim()) errors.push([collegeEl, 'Enter your college or institution name.']);
    if (!progEl || !progEl.value) {
      errors.push([progEl, 'Select a department or program.']);
    } else if (progEl.value === 'Other' && (!progOtherEl || !progOtherEl.value.trim())) {
      errors.push([progOtherEl, 'Specify your department or program.']);
    }
    if (!yearEl || !yearEl.value) errors.push([yearEl, 'Select your year of study.']);

    const isSpotPreselected = selectedEventId === 'reel-making' || selectedEventId === 'spot-games';
    if (!isSpotPreselected && dietEl && !dietEl.value) {
      errors.push([dietEl, 'Select a dietary preference.']);
    }

    if (errors.length > 0) {
      errors.forEach(([el, msg]) => setFieldError(el, msg));
      showRegError(`Please fix ${errors.length} highlighted ${errors.length === 1 ? 'field' : 'fields'} in Step 1.`);
      if (errors[0][0]) errors[0][0].focus();
      return false;
    }
    return true;
  }

  function validateStep2() {
    clearFieldErrors(document.getElementById('regStep2'));
    const chosenEvent = EVENTS_DATA.find((ev) => ev.id === selectedEventId);
    if (!chosenEvent) {
      showRegError('Please select one competition in Step 2.');
      const firstCard = document.querySelector('[data-select-reg-event]');
      if (firstCard) firstCard.focus();
      return false;
    }

    if (chosenEvent.maxTeam <= 1) return true;

    const errors = [];
    const normName = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const leadName = document.getElementById('regName')?.value.trim() || '';
    const leadEmail = (document.getElementById('regEmail')?.value || '').trim().toLowerCase();
    const leadPhone = normalizePhone(document.getElementById('regPhone')?.value || '') || '';
    const usedNames = new Map([[normName(leadName), `Lead Delegate (${leadName})`]]);
    const usedPhones = new Map([[leadPhone, `Lead Delegate (${leadName})`]]);
    const usedEmails = new Map([[leadEmail, `Lead Delegate (${leadName})`]]);

    for (let i = 2; i <= chosenEvent.maxTeam; i++) {
      const tmNameEl = document.getElementById(`tmName_${i}`);
      const tmEmailEl = document.getElementById(`tmEmail_${i}`);
      const tmPhoneEl = document.getElementById(`tmPhone_${i}`);
      const tmProgEl = document.getElementById(`tmProgram_${i}`);
      const tmProgOtherEl = document.getElementById(`tmProgramOther_${i}`);
      const tmYearEl = document.getElementById(`tmYear_${i}`);
      const tmDietEl = document.getElementById(`tmDiet_${i}`);

      const tmName = tmNameEl ? tmNameEl.value.trim() : '';
      const tmEmail = tmEmailEl ? tmEmailEl.value.trim() : '';
      const tmPhoneRaw = tmPhoneEl ? tmPhoneEl.value.trim() : '';
      const tmPhone = normalizePhone(tmPhoneRaw);

      if (!tmName) errors.push([tmNameEl, `Enter Team Member ${i} name.`]);
      else {
        const cleanTmName = normName(tmName);
        if (cleanTmName.length >= 3 && usedNames.has(cleanTmName)) {
          errors.push([tmNameEl, `Matches ${usedNames.get(cleanTmName)}.`]);
        } else {
          usedNames.set(cleanTmName, `Team Member ${i} (${tmName})`);
        }
      }

      if (!tmEmail || !isValidEmail(tmEmail)) errors.push([tmEmailEl, `Enter a valid email for Member ${i}.`]);
      else if (usedEmails.has(tmEmail.toLowerCase())) {
        errors.push([tmEmailEl, `Email already used by ${usedEmails.get(tmEmail.toLowerCase())}.`]);
      } else {
        usedEmails.set(tmEmail.toLowerCase(), `Team Member ${i} (${tmName})`);
      }

      if (!tmPhone) errors.push([tmPhoneEl, `Enter a 10-digit mobile for Member ${i}.`]);
      else if (usedPhones.has(tmPhone)) {
        errors.push([tmPhoneEl, `Phone already used by ${usedPhones.get(tmPhone)}.`]);
      } else {
        usedPhones.set(tmPhone, `Team Member ${i} (${tmName})`);
      }

      if (!tmProgEl || !tmProgEl.value) {
        errors.push([tmProgEl, `Select department for Member ${i}.`]);
      } else if (tmProgEl.value === 'Other' && (!tmProgOtherEl || !tmProgOtherEl.value.trim())) {
        errors.push([tmProgOtherEl, `Specify department for Member ${i}.`]);
      }
      if (!tmYearEl || !tmYearEl.value) errors.push([tmYearEl, `Select year for Member ${i}.`]);
      if (!tmDietEl || !tmDietEl.value) errors.push([tmDietEl, `Select dietary preference for Member ${i}.`]);
    }

    if (errors.length > 0) {
      errors.forEach(([el, msg]) => setFieldError(el, msg));
      showRegError(`Please fix ${errors.length} highlighted team roster ${errors.length === 1 ? 'field' : 'fields'}.`);
      if (errors[0][0]) errors[0][0].focus();
      return false;
    }
    return true;
  }

  function validateStep3() {
    clearFieldErrors(document.getElementById('regStep3'));
    const errors = [];
    const refEl = document.getElementById('regReferralSource');
    const dcmsEl = document.getElementById('regDcmsStudentName');
    const consentEl = document.getElementById('regTermsConsent');

    if (!refEl || !refEl.value) {
      errors.push([refEl, 'Select how you heard about ASCEND \'26.']);
    } else if (refEl.value === 'Student from DCMS, University of Calicut' && (!dcmsEl || !dcmsEl.value.trim())) {
      errors.push([dcmsEl, 'Enter the referring DCMS student\'s name.']);
    }
    if (consentEl && !consentEl.checked) {
      errors.push([consentEl, 'Please confirm participant accuracy and agree to the code of conduct and policies.']);
    }

    if (errors.length > 0) {
      errors.forEach(([el, msg]) => setFieldError(el, msg));
      showRegError(`Please fix ${errors.length} highlighted ${errors.length === 1 ? 'field' : 'fields'} in Step 3.`);
      if (errors[0][0]) errors[0][0].focus();
      return false;
    }
    return true;
  }

  document.getElementById('regNextToStep2')?.addEventListener('click', () => {
    if (validateStep1()) {
      goToRegStep(2);
      delegateRegForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  document.getElementById('regBackToStep1')?.addEventListener('click', () => {
    goToRegStep(1);
    delegateRegForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('regNextToStep3')?.addEventListener('click', () => {
    if (validateStep2()) {
      goToRegStep(3);
      delegateRegForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  document.getElementById('regBackToStep2')?.addEventListener('click', () => {
    goToRegStep(2);
    delegateRegForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.querySelectorAll('[data-reg-step-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.getAttribute('data-reg-step-btn'));
      if (!target || target === currentRegStep) return;
      if (target < currentRegStep) {
        goToRegStep(target);
        return;
      }
      if (currentRegStep === 1 && !validateStep1()) return;
      if (target === 3 && !validateStep2()) return;
      goToRegStep(target);
    });
  });

  let regSubmitting = false;
  function setSubmitBusy(busy) {
    const btn = document.getElementById('regSubmitBtn');
    if (!btn) return;
    const label = btn.querySelector('span');
    if (busy) {
      btn.dataset.label = label ? label.textContent : '';
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.classList.add('is-busy');
      if (label) label.textContent = 'Saving your registration\u2026';
    } else {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      btn.classList.remove('is-busy');
      if (label && btn.dataset.label) label.textContent = btn.dataset.label;
    }
  }

  delegateRegForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (regSubmitting) return;
    if (!registrationIsOpen()) {
      applyRegistrationState();
      return;
    }
    if (document.getElementById('regWebsite').value) return;

    if (!validateStep1()) { goToRegStep(1); return; }
    if (!validateStep2()) { goToRegStep(2); return; }
    if (!validateStep3()) { goToRegStep(3); return; }

    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const phoneRaw = document.getElementById('regPhone').value.trim();
    const college = document.getElementById('regCollege').value.trim();
    const program = document.getElementById('regProgram').value;
    const year = document.getElementById('regYear').value;
    const accom = document.getElementById('regAccommodation').value;
    const diet = document.getElementById('regDietary').value;
    const notes = document.getElementById('regNotes').value.trim();

    if (!name || !email || !phoneRaw || !college) {
      return showRegError('Please complete all required Lead Delegate & Institution fields (*).');
    }
    if (!program) {
      document.getElementById('regProgram').focus();
      return showRegError('Please select Department / Program for Lead Delegate.');
    }
    let finalLeadProgram = program;
    if (program === 'Other') {
      const customProg = document.getElementById('regProgramOther') ? document.getElementById('regProgramOther').value.trim() : '';
      if (!customProg) {
        document.getElementById('regProgramOther')?.focus();
        return showRegError('Please specify your Department / Program for Lead Delegate.');
      }
      finalLeadProgram = customProg;
    }
    if (!year) {
      document.getElementById('regYear').focus();
      return showRegError('Please select Year of Study for Lead Delegate.');
    }
    if (!isValidEmail(email)) {
      return showRegError('Please enter a valid email address for Lead Delegate.');
    }
    const phone = normalizePhone(phoneRaw);
    if (!phone) {
      return showRegError('Please enter a valid 10-digit Indian mobile number for Lead Delegate.');
    }
    if (!selectedEventId) {
      return showRegError('Please select one competition in Step 2.');
    }

    const chosenEvent = EVENTS_DATA.find((ev) => ev.id === selectedEventId);
    if (!chosenEvent) {
      return showRegError('Please select a valid event to register.');
    }

    const isSpot = chosenEvent.id === 'reel-making' || chosenEvent.id === 'spot-games';
    const spotFoodSelect = document.getElementById('regSpotFood');
    const spotFoodVal = spotFoodSelect ? spotFoodSelect.value : '';
    const hasSpotFood = isSpot && spotFoodVal.startsWith('Yes');

    let finalLeadDiet = diet;
    if (isSpot) {
      if (spotFoodVal.includes('Non-Vegetarian')) finalLeadDiet = 'Non-Veg (Paid Lunch)';
      else if (spotFoodVal.includes('Pure Vegetarian')) finalLeadDiet = 'Veg (Paid Lunch)';
      else finalLeadDiet = 'No Lunch Required';
    } else {
      if (!diet) {
        document.getElementById('regDietary').focus();
        return showRegError('Please select Dietary Preference for Lead Delegate.');
      }
    }

    const normName = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanLeadName = normName(name);
    const roster = [{ index: 1, name, email, phone, program: finalLeadProgram, year, diet: finalLeadDiet, isLead: true }];
    const usedNames = new Map([[cleanLeadName, `Lead Delegate (${name})`]]);
    const usedPhones = new Map([[phone, `Lead Delegate (${name})`]]);
    const usedEmails = new Map([[email.toLowerCase(), `Lead Delegate (${name})`]]);

    if (chosenEvent.maxTeam > 1) {
      for (let i = 2; i <= chosenEvent.maxTeam; i++) {
        const tmNameEl = document.getElementById(`tmName_${i}`);
        const tmEmailEl = document.getElementById(`tmEmail_${i}`);
        const tmPhoneEl = document.getElementById(`tmPhone_${i}`);
        const tmProgEl = document.getElementById(`tmProgram_${i}`);
        const tmYearEl = document.getElementById(`tmYear_${i}`);
        const tmDietEl = document.getElementById(`tmDiet_${i}`);

        if (!tmNameEl || !tmEmailEl || !tmPhoneEl) {
          return showRegError(`Missing form fields for Team Member ${i}. Please re-select the event.`);
        }
        const tmName = tmNameEl.value.trim();
        const tmEmail = tmEmailEl.value.trim();
        const tmPhoneRaw = tmPhoneEl.value.trim();
        const tmProg = tmProgEl ? tmProgEl.value : '';
        const tmYear = tmYearEl ? tmYearEl.value : '';
        const tmDiet = tmDietEl ? tmDietEl.value : '';

        if (!tmName || !tmEmail || !tmPhoneRaw) {
          return showRegError(`Please complete Name, Phone, and Email for Team Member ${i}.`);
        }
        if (!isValidEmail(tmEmail)) {
          tmEmailEl.focus();
          return showRegError(`Please enter a valid email address for Team Member ${i}.`);
        }
        const tmPhone = normalizePhone(tmPhoneRaw);
        if (!tmPhone) {
          tmPhoneEl.focus();
          return showRegError(`Please enter a valid 10-digit mobile number for Team Member ${i}.`);
        }
        if (!tmProg) {
          tmProgEl?.focus();
          return showRegError(`Please select Department / Program for Team Member ${i}.`);
        }
        let finalTmProg = tmProg;
        if (tmProg === 'Other') {
          const customTmProg = document.getElementById(`tmProgramOther_${i}`) ? document.getElementById(`tmProgramOther_${i}`).value.trim() : '';
          if (!customTmProg) {
            document.getElementById(`tmProgramOther_${i}`)?.focus();
            return showRegError(`Please specify Department / Program for Team Member ${i}.`);
          }
          finalTmProg = customTmProg;
        }
        if (!tmYear) {
          tmYearEl?.focus();
          return showRegError(`Please select Year of Study for Team Member ${i}.`);
        }
        if (!tmDiet) {
          tmDietEl?.focus();
          return showRegError(`Please select Dietary Preference for Team Member ${i}.`);
        }

        const cleanTmName = normName(tmName);
        if (cleanTmName.length >= 3 && usedNames.has(cleanTmName)) {
          tmNameEl.focus();
          return showRegError(`Duplicate participant name: Team Member ${i} matches ${usedNames.get(cleanTmName)}.`);
        }
        if (usedPhones.has(tmPhone)) {
          tmPhoneEl.focus();
          return showRegError(`Duplicate mobile number: +91 ${tmPhone} is used for both ${usedPhones.get(tmPhone)} and Team Member ${i}.`);
        }
        if (usedEmails.has(tmEmail.toLowerCase())) {
          tmEmailEl.focus();
          return showRegError(`Duplicate email address: ${tmEmail} is used for both ${usedEmails.get(tmEmail.toLowerCase())} and Team Member ${i}.`);
        }

        usedNames.set(cleanTmName, `Team Member ${i} (${tmName})`);
        usedPhones.set(tmPhone, `Team Member ${i} (${tmName})`);
        usedEmails.set(tmEmail.toLowerCase(), `Team Member ${i} (${tmName})`);
        roster.push({ index: i, name: tmName, email: tmEmail, phone: tmPhone, program: finalTmProg, year: tmYear, diet: tmDiet, isLead: false });
      }
    }

    const referralSource = referralSelect ? referralSelect.value : '';
    const dcmsStudentName = dcmsNameInput ? dcmsNameInput.value.trim() : '';
    const dcmsStudentBatch = document.getElementById('regDcmsStudentBatch')?.value || '';
    if (!referralSource) {
      return showRegError('Please select how you heard about ASCEND \'26.');
    }
    if (referralSource === 'Student from DCMS, University of Calicut' && !dcmsStudentName) {
      return showRegError('Please enter the name of the DCMS student who referred you.');
    }

    const sponsorConsentEl = document.getElementById('regSponsorConsent');
    const sponsorOptIn = !!(sponsorConsentEl && sponsorConsentEl.checked);
    const referralSummary = referralSource === 'Student from DCMS, University of Calicut'
      ? `DCMS Referral: ${dcmsStudentName} (${dcmsStudentBatch})`
      : referralSource;
    const combinedNotes = [
      notes ? `Notes: ${notes}` : '',
      `Source: ${referralSummary}`,
      `Sponsor Consent: ${sponsorOptIn ? 'Yes' : 'No'}`
    ].filter(Boolean).join(' | ');

    const consentEl = document.getElementById('regTermsConsent');
    if (consentEl && !consentEl.checked) {
      return showRegError('Please confirm participant accuracy and agree to the guidelines and policies.');
    }

    regErrorBanner.classList.add('is-hidden');
    if (!latestRefId) latestRefId = makeRefId();

    const isPaidAccom = accom.includes('Yes') || accom.includes('Paid');
    const baseFee = chosenEvent.fee * chosenEvent.maxTeam;
    const accomFee = isPaidAccom ? 100 * chosenEvent.maxTeam : 0;
    const foodFee = hasSpotFood ? 100 : 0;
    const totalFee = baseFee + accomFee + foodFee;

    const feeParts = [];
    feeParts.push(chosenEvent.maxTeam > 1 ? `${chosenEvent.title} (₹${chosenEvent.fee} × ${chosenEvent.maxTeam} members = ₹${baseFee})` : `${chosenEvent.title} (₹${baseFee})`);
    if (accomFee > 0) feeParts.push(chosenEvent.maxTeam > 1 ? `Paid Campus Stay (${chosenEvent.maxTeam} persons × ₹100 = ₹${accomFee})` : `Paid Campus Stay (₹${accomFee})`);
    if (foodFee > 0) feeParts.push(`Festival Lunch (₹${foodFee})`);
    const feeBreakdown = feeParts.length > 1 ? `${feeParts.join(' + ')} = ₹${totalFee}` : feeParts[0];

    const upiLink =
      'upi://pay?pa=' + SITE_CONFIG.upiId +
      '&pn=' + encodeURIComponent(SITE_CONFIG.payeeName) +
      '&am=' + totalFee + '.00&cu=INR&tn=' + encodeURIComponent('Reg_' + latestRefId);

    renderUpiQr(upiLink);
    document.getElementById('upiRefDisplay').textContent = latestRefId;
    document.getElementById('upiPayNowBtn').setAttribute('href', upiLink);
    const payeeEl = document.getElementById('upiPayeeDisplay');
    if (payeeEl) payeeEl.textContent = SITE_CONFIG.payeeName;
    document.getElementById('upiIdDisplay').textContent = SITE_CONFIG.upiId;
    document.getElementById('upiAmountDisplay').textContent = '₹' + totalFee;
    document.getElementById('utrInput').value = '';
    document.getElementById('passRefId').textContent = latestRefId;
    document.getElementById('passName').textContent = name;

    const vegCount = roster.filter((m) => m.diet === 'Veg' || m.diet.includes('Veg')).length;
    const nonVegCount = roster.filter((m) => m.diet === 'Non-Veg' || m.diet.includes('Non-Veg')).length;
    const dietarySummary = isSpot
      ? finalLeadDiet
      : roster.length > 1
        ? `${nonVegCount} Non-Veg, ${vegCount} Veg (Lead: ${finalLeadDiet}; ` + roster.slice(1).map((m) => `M${m.index}: ${m.diet}`).join(', ') + ')'
        : finalLeadDiet;

    const teamDetailedSummary = roster.length > 1
      ? roster.slice(1).map((m) => `M${m.index}: ${m.name} (+91 ${m.phone}, ${m.email}, ${m.program} ${m.year}, ${m.diet})`).join('; ')
      : '';

    lastPayload = {
      refId: latestRefId,
      submittedAt: new Date().toISOString(),
      name: sheetSafe(name),
      email: sheetSafe(email),
      phone: phone,
      college: sheetSafe(college),
      program: sheetSafe(finalLeadProgram),
      year: sheetSafe(year),
      events: sheetSafe(chosenEvent.title),
      feeBreakdown: sheetSafe(feeBreakdown),
      totalFee: totalFee,
      teamMembers: sheetSafe(teamDetailedSummary),
      accommodation: sheetSafe(accom),
      dietary: sheetSafe(dietarySummary),
      notes: sheetSafe(combinedNotes),
      referralSource: sheetSafe(referralSummary),
      termsAccepted: 'Yes',
      sponsorConsent: sponsorOptIn ? 'Yes' : 'No',
      paymentStatus: 'Unpaid',
      utr: ''
    };

    const rosterWaList = roster.map((m) => `${m.index}. ${m.name}${m.isLead ? ' (Lead)' : ''} — +91 ${m.phone} (${m.program} ${m.year}, ${m.diet})`).join('\n');
    lastPayload.__wa = [
      '*ASCEND \'26 — REGISTRATION (PAYMENT SUBMITTED)*',
      'Ref ID: *' + latestRefId + '*',
      'Event: *' + chosenEvent.title + '*',
      'Fee Breakdown: *' + feeBreakdown + '*',
      'Total Fee: *₹' + totalFee + '*',
      'Institution: *' + college + '*',
      '',
      ...(roster.length > 1 ? ['*TEAM ROSTER (' + roster.length + ' Members):*', rosterWaList, ''] : []),
      'Accommodation: ' + accom,
      'Food / Dietary: ' + dietarySummary,
      'Source: ' + referralSummary,
      notes ? 'Notes: ' + notes : '',
      'UTR / Txn ID: (see screenshot)'
    ].filter(Boolean).join('\n');

    persistLastPayload(lastPayload);

    const passWaHelp = document.getElementById('passWhatsappHelpBtn');
    if (passWaHelp) {
      passWaHelp.setAttribute('href', 'https://wa.me/' + SITE_CONFIG.coordinatorWhatsApp + '?text=' + encodeURIComponent('Hello ASCEND Desk, I need help with payment for Ref ID: ' + latestRefId));
    }

    setSyncNotice('ok');
    regSubmitting = true;
    setSubmitBusy(true);
    const savedRef = latestRefId;
    const savedFee = totalFee;
    const revealPass = () => {
      regSubmitting = false;
      setSubmitBusy(false);
      rememberRegistration(savedRef, phone);
      document.getElementById('chkRef').value = savedRef;
      document.getElementById('chkPhone').value = phone;

      document.getElementById('registrationPassSection').classList.remove('is-hidden');
      document.getElementById('registrationPassSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast('Registration saved as ' + savedRef + '. Total Fee: \u20B9' + savedFee);
    };
    // Wait for the save to be sent (max 10s) so the button shows progress and cannot be double-tapped.
    Promise.race([
      syncToSheet(sheetPayloadOf(lastPayload)),
      new Promise((resolve) => setTimeout(resolve, 10000))
    ]).then(revealPass, revealPass);
  });

  // ---- Payment confirmation button ----
  const confirmPaymentBtn = document.getElementById('confirmPaymentDoneBtn');
  if (confirmPaymentBtn) {
    confirmPaymentBtn.addEventListener('click', () => {
      if (confirmPaymentBtn.dataset.busy === '1') return;
      const utrEl = document.getElementById('utrInput');
      const utr = utrEl ? utrEl.value.replace(/\s/g, '') : '';
      if (utr && !/^\d{12}$/.test(utr)) {
        showToast('UPI transaction ID (UTR) is a 12-digit number. Leave blank if unsure.');
        utrEl?.focus();
        return;
      }
      if (!lastPayload) lastPayload = recallLastPayload();
      if (!lastPayload && latestRefId) {
        lastPayload = {
          refId: latestRefId,
          submittedAt: new Date().toISOString(),
          phone: document.getElementById('chkPhone')?.value || '',
          paymentStatus: 'Paid by delegate — pending verification',
          utr: utr
        };
      }
      if (lastPayload) {
        lastPayload.utr = utr;
        lastPayload.paymentStatus = 'Paid by delegate — pending verification';
        if (lastPayload.__wa) {
          lastPayload.__wa = lastPayload.__wa.replace('UTR / Txn ID: (see screenshot)', utr ? 'UTR / Txn ID: ' + utr : 'UTR / Txn ID: (see screenshot)');
        }
        persistLastPayload(lastPayload);
        confirmPaymentBtn.dataset.busy = '1';
        syncToSheet(sheetPayloadOf(lastPayload)).finally(() => { confirmPaymentBtn.dataset.busy = ''; });
        renderStatus(fallbackStatusFromPayload(lastPayload), true);
      }

      document.getElementById('registrationPassSection').classList.add('is-hidden');
      const phoneToUse = (lastPayload && lastPayload.phone) ? lastPayload.phone : (document.getElementById('chkPhone')?.value || '');
      rememberRegistration(latestRefId, phoneToUse);
      document.getElementById('chkRef').value = latestRefId;
      if (phoneToUse) document.getElementById('chkPhone').value = phoneToUse;

      showToast('Payment submitted! Verification is under process.');
      document.getElementById('statusCheckSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      checkStatus(latestRefId, phoneToUse, false, true);
    });
  }

  function fallbackStatusFromPayload(p) {
    if (!p) return null;
    const isPaid = p.paymentStatus && p.paymentStatus.toLowerCase().includes('paid');
    return {
      found: true,
      state: isPaid ? 'pending' : 'unpaid',
      refId: p.refId,
      name: p.name,
      email: p.email,
      phone: p.phone,
      college: p.college,
      program: p.program,
      year: p.year,
      events: p.events,
      team: p.teamMembers,
      total: p.totalFee,
      accommodation: p.accommodation,
      utr: p.utr
    };
  }

  const chkMsg = document.getElementById('statusCheckMsg');
  function chkNotice(text, tone) {
    if (!chkMsg) return;
    chkMsg.textContent = text;
    chkMsg.style.color = tone === 'bad' ? '#FCA5A5' : 'var(--gold-primary)';
    chkMsg.classList.toggle('is-hidden', !text);
  }

  function openPaymentGatewayFor(d) {
    if (!d) return;
    latestRefId = d.refId;
    const refId = d.refId;
    const totalFee = Number(d.total) || 0;
    const phone = d.phone || '';

    if (!lastPayload || lastPayload.refId !== refId) {
      lastPayload = {
        refId,
        submittedAt: new Date().toISOString(),
        name: d.name || '',
        email: d.email || '',
        phone,
        college: d.college || '',
        program: d.program || '',
        year: d.year || '',
        events: d.events || '',
        feeBreakdown: d.breakdown || (d.events + (totalFee ? ' (₹' + totalFee + ')' : '')),
        totalFee,
        teamMembers: d.team || '',
        accommodation: d.accommodation || '',
        dietary: d.dietary || '',
        notes: '',
        referralSource: '',
        termsAccepted: 'Yes',
        paymentStatus: 'Unpaid',
        utr: d.utr || ''
      };
      persistLastPayload(lastPayload);
    }

    const upiLink =
      'upi://pay?pa=' + SITE_CONFIG.upiId +
      '&pn=' + encodeURIComponent(SITE_CONFIG.payeeName) +
      '&am=' + totalFee + '.00&cu=INR&tn=' + encodeURIComponent('Reg_' + refId);

    renderUpiQr(upiLink);
    document.getElementById('upiRefDisplay').textContent = refId;
    document.getElementById('upiPayNowBtn').setAttribute('href', upiLink);
    const payeeEl = document.getElementById('upiPayeeDisplay');
    if (payeeEl) payeeEl.textContent = SITE_CONFIG.payeeName;
    document.getElementById('upiIdDisplay').textContent = SITE_CONFIG.upiId;
    document.getElementById('upiAmountDisplay').textContent = '₹' + totalFee;
    document.getElementById('passName').textContent = d.name || 'Delegate';
    document.getElementById('passRefId').textContent = refId;
    document.getElementById('utrInput').value = d.utr || '';

    const passWaHelp = document.getElementById('passWhatsappHelpBtn');
    if (passWaHelp) {
      passWaHelp.setAttribute('href', 'https://wa.me/' + SITE_CONFIG.coordinatorWhatsApp + '?text=' + encodeURIComponent('Hello ASCEND Desk, I need help with payment for Ref ID: ' + refId));
    }

    const passSection = document.getElementById('registrationPassSection');
    if (passSection) {
      passSection.classList.remove('is-hidden');
      passSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderStatus(d, shouldScroll = true) {
    const banner = document.getElementById('stBanner');
    const messages = {
      confirmed: 'REGISTRATION CONFIRMED — your payment is verified. Show this pass with your college ID at the registration desk.',
      pending: 'Payment verification is under process by the ASCEND desk. Show this pass at the desk on arrival; once verified, your pass updates to confirmed.',
      unpaid: 'Registration details saved. If you have already paid or submitted your UTR, payment verification is under process by the desk. Otherwise, complete your UPI payment below.',
      rejected: 'We could not verify your payment. Tap "Retry Payment" below to submit your payment details or contact the desk.'
    };
    const stateKey = messages[d.state] ? d.state : 'pending';
    banner.textContent = messages[stateKey];
    banner.className = `p-4 rounded-lg text-sm text-center font-semibold mb-4 status-banner--${stateKey}`;

    document.getElementById('stName').textContent = d.name;
    document.getElementById('stRef').textContent = d.refId;
    document.getElementById('stCollege').textContent = d.college + (d.program ? ' (' + d.program + ', ' + d.year + ')' : '');
    document.getElementById('stEvents').textContent = d.events;
    const teamEl = document.getElementById('stTeam');
    if (d.team && d.team.includes(';')) {
      teamEl.innerHTML = d.team.split(';').map((part) => `<div class="py-0.5">• ${part.trim()}</div>`).join('');
    } else {
      teamEl.textContent = d.team || '';
    }
    document.getElementById('stTeamWrap').classList.toggle('is-hidden', !d.team);
    document.getElementById('stFee').textContent = '₹' + d.total;
    document.getElementById('stAccom').textContent = d.accommodation || '';
    document.getElementById('stPrintBtn').classList.toggle('is-hidden', d.state !== 'confirmed');

    const stPayNow = document.getElementById('stPayNowBtn');
    if (stPayNow) {
      if (d.state !== 'confirmed') {
        stPayNow.classList.remove('is-hidden');
        stPayNow.textContent = d.state === 'rejected'
          ? 'Retry Payment / View QR Code'
          : d.state === 'unpaid'
            ? 'Complete Payment / View QR'
            : 'View Payment QR & UTR Details';
        stPayNow.onclick = () => openPaymentGatewayFor(d);
      } else {
        stPayNow.classList.add('is-hidden');
      }
    }

    const stNewReg = document.getElementById('stNewRegBtn');
    if (stNewReg) {
      stNewReg.onclick = () => {
        document.getElementById('registrationPassSection')?.classList.add('is-hidden');
        goToRegStep(1);
        document.getElementById('regFormGrid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    }

    const help = document.getElementById('stHelpBtn');
    if (help) {
      if (d.state === 'rejected') {
        help.textContent = 'Contact the desk on WhatsApp';
        help.className = 'btn-outline px-5 py-2.5 min-h-[44px] inline-flex items-center text-xs sm:text-sm';
        help.classList.remove('is-hidden');
        help.setAttribute('href', 'https://wa.me/' + SITE_CONFIG.coordinatorWhatsApp + '?text=' + encodeURIComponent('Hello, my payment could not be verified. Ref ID: ' + d.refId));
      } else if (d.state === 'pending') {
        help.textContent = 'Send Payment Screenshot on WhatsApp';
        help.className = 'btn-gold px-5 py-2.5 min-h-[44px] text-xs sm:text-sm inline-flex items-center gap-1.5 font-bold';
        help.classList.remove('is-hidden');
        const waMsg = (lastPayload && lastPayload.__wa)
          ? lastPayload.__wa
          : 'Hello ASCEND Desk, I have completed the registration payment for Ref ID: *' + d.refId + '*. Here is my payment screenshot.';
        help.setAttribute('href', 'https://wa.me/' + SITE_CONFIG.coordinatorWhatsApp + '?text=' + encodeURIComponent(waMsg));
      } else {
        help.classList.add('is-hidden');
      }
    }

    const qrWrap = document.getElementById('stQrWrap');
    const qrContainer = document.getElementById('stQrContainer');
    if (qrWrap && qrContainer) {
      if (d.state === 'confirmed' && typeof qrcode !== 'undefined') {
        try {
          const passLiveUrl = 'https://ascend26.vercel.app/register?pass=' + encodeURIComponent(d.refId) + (d.passKey ? '&k=' + encodeURIComponent(d.passKey) : '');
          const qr = qrcode(0, 'M');
          qr.addData(passLiveUrl);
          qr.make();
          qrContainer.innerHTML = qr.createImgTag(4, 0);
          const img = qrContainer.querySelector('img');
          if (img) {
            img.className = 'w-full h-full object-contain block';
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.display = 'block';
          }
          qrWrap.classList.remove('is-hidden');
        } catch (qrErr) {
          qrWrap.classList.add('is-hidden');
        }
      } else {
        qrWrap.classList.add('is-hidden');
      }
    }

    document.getElementById('statusResult').classList.remove('is-hidden');
    if (shouldScroll) {
      setTimeout(() => {
        document.getElementById('statusResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  }

  async function checkStatus(ref, phoneRaw, silent, shouldScroll = true, key = '') {
    const phone = normalizePhone(phoneRaw);
    const cleanKey = String(key || '').trim().toLowerCase();
    ref = String(ref).trim().toUpperCase().replace(/[\u2010-\u2015\u2212]/g, '-');
    document.getElementById('statusResult').classList.add('is-hidden');
    if (!/^ASC26-[0-9A-Z]{7}$/.test(ref) || (!phone && !cleanKey)) {
      if (!silent) chkNotice('Enter your Reference ID (ASC26-XXXXXXX) and your 10-digit mobile number.', 'bad');
      return;
    }
    const btn = document.getElementById('chkBtn');
    if (btn) btn.disabled = true;
    if (!silent) chkNotice('Checking…');
    try {
      let q = '?action=status&ref=' + encodeURIComponent(ref);
      if (cleanKey) q += '&k=' + encodeURIComponent(cleanKey);
      if (phone) q += '&phone=' + encodeURIComponent(phone);
      const res = await fetch(SITE_CONFIG.sheetEndpoint + q);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const d = await res.json();
      if (d && d.found) {
        if (lastPayload && lastPayload.refId === d.refId && lastPayload.paymentStatus && lastPayload.paymentStatus.toLowerCase().includes('paid') && d.state === 'unpaid') {
          d.state = 'pending';
        }
        chkNotice('');
        renderStatus(d, shouldScroll);
        rememberRegistration(ref, phone, d.passKey || cleanKey);
      } else if (lastPayload && lastPayload.refId === ref) {
        chkNotice('');
        renderStatus(fallbackStatusFromPayload(lastPayload), shouldScroll);
        rememberRegistration(ref, phone, cleanKey);
      } else if (!silent) {
        chkNotice('No registration found for that Reference ID and mobile number.', 'bad');
      }
    } catch (err) {
      if (lastPayload && lastPayload.refId === ref) {
        chkNotice('');
        renderStatus(fallbackStatusFromPayload(lastPayload), shouldScroll);
        rememberRegistration(ref, phone, cleanKey);
      } else if (!silent) {
        chkNotice('Unable to reach the server right now. Please try again in a moment.', 'bad');
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  document.getElementById('statusCheckForm').addEventListener('submit', (e) => {
    e.preventDefault();
    checkStatus(document.getElementById('chkRef').value, document.getElementById('chkPhone').value, false, true);
  });
  ['chkRef', 'chkPhone'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => {
      document.getElementById('statusResult').classList.add('is-hidden');
      chkNotice('');
    });
  });
  document.getElementById('stRefreshBtn').addEventListener('click', () => {
    const saved = recallRegistration();
    checkStatus(document.getElementById('chkRef').value, document.getElementById('chkPhone').value, false, true, (saved && saved.k) || '');
  });
  document.getElementById('stPrintBtn').addEventListener('click', () => {
    document.body.classList.add('print-status');
    window.addEventListener('afterprint', () => document.body.classList.remove('print-status'), { once: true });
    window.print();
  });

  const urlPassRef = (urlParams.get('pass') || urlParams.get('ref') || '').trim().toUpperCase();
  const urlPassPhone = (urlParams.get('phone') || urlParams.get('p') || '').trim();
  const urlPassKey = (urlParams.get('k') || '').trim().toLowerCase();
  if (urlPassRef && /^ASC26-[0-9A-Z]{7}$/.test(urlPassRef)) {
    document.getElementById('chkRef').value = urlPassRef;
    if (urlPassPhone) document.getElementById('chkPhone').value = urlPassPhone;
    checkStatus(urlPassRef, urlPassPhone, false, true, urlPassKey);
  } else {
    const saved = recallRegistration();
    if (saved && saved.ref) {
      document.getElementById('chkRef').value = saved.ref;
      document.getElementById('chkPhone').value = saved.phone || '';
      checkStatus(saved.ref, saved.phone || '', true, false, saved.k || '');
    }
  }

  const copyUpiIdBtn = document.getElementById('copyUpiIdBtn');
  if (copyUpiIdBtn) copyUpiIdBtn.addEventListener('click', () => copyTextSafe(SITE_CONFIG.upiId));

  const copyRefBtn = document.getElementById('copyRefBtn');
  if (copyRefBtn) copyRefBtn.addEventListener('click', () => copyTextSafe(document.getElementById('passRefId').textContent.trim()));

  const stCopyRefBtn = document.getElementById('stCopyRefBtn');
  if (stCopyRefBtn) stCopyRefBtn.addEventListener('click', () => copyTextSafe(document.getElementById('stRef').textContent.trim()));

  const editRegBtn = document.getElementById('editRegistrationBtn');
  if (editRegBtn) {
    editRegBtn.addEventListener('click', () => {
      document.getElementById('registrationPassSection').classList.add('is-hidden');
      goToRegStep(3);
      delegateRegForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
})();
