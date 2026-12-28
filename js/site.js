// StockLedger site: theme switch, scroll story, reveals, tabs, counters, lightbox. No libraries.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]

  // Theme: cream by default, black on request; ?theme=dark|cream wins once and is remembered.
  const root = document.documentElement
  const themeBtn = $('#themeBtn')
  const setTheme = (t) => {
    root.dataset.theme = t
    try { localStorage.setItem('sl-theme', t) } catch { /* private mode */ }
    $('meta[name="theme-color"]').setAttribute('content', t === 'dark' ? '#09090a' : '#f6f1e8')
    themeBtn?.setAttribute('aria-label', t === 'dark' ? 'Switch to the cream look' : 'Switch to the black look')
  }
  setTheme(root.dataset.theme || 'cream')
  themeBtn?.addEventListener('click', (e) => {
    const next = root.dataset.theme === 'dark' ? 'cream' : 'dark'
    if (!document.startViewTransition || reduce) return setTheme(next)
    const r = themeBtn.getBoundingClientRect()
    const x = r.left + r.width / 2, y = r.top + r.height / 2
    root.style.setProperty('--vt-x', x + 'px')
    root.style.setProperty('--vt-y', y + 'px')
    root.style.setProperty('--vt-r', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px')
    document.startViewTransition(() => setTheme(next))
  })

  // Nav, progress line, hero tilt
  const nav = $('#nav'), bar = $('.progress'), stage = $('.stage')
  let ticking = false
  const onScroll = () => {
    ticking = false
    const y = scrollY
    nav.classList.toggle('scrolled', y > 12)
    const max = document.documentElement.scrollHeight - innerHeight
    bar.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0)
    if (stage && !reduce) {
      const top = stage.getBoundingClientRect().top
      const t = Math.min(1, Math.max(0, (top - 90) / (innerHeight * 0.62)))
      stage.style.setProperty('--t', t.toFixed(3))
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll) } }, { passive: true })
  addEventListener('resize', onScroll)
  onScroll()

  const menuBtn = $('#menuBtn')
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open')
    menuBtn.setAttribute('aria-expanded', open)
  })
  $$('#navLinks a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false') }))

  // The film: shown once it has a YouTube id; YouTube itself loads only when someone presses play
  const film = $('#film'), ytId = film?.dataset.yt
  if (ytId) {
    const play = $('.film-play', film)
    play.href = 'https://www.youtube.com/watch?v=' + ytId
    film.hidden = false
    play.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      const f = document.createElement('iframe')
      f.src = `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&playsinline=1`
      f.title = 'The StockLedger film'
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
      f.allowFullscreen = true
      f.referrerPolicy = 'strict-origin-when-cross-origin'
      play.replaceWith(f)
      f.focus()
    })
  }

  // Headline words rise one after another
  $$('.split').forEach((el) => {
    const walk = (node) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment()
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return
            if (/^\s+$/.test(part)) { frag.append(part); return }
            const w = document.createElement('span'); w.className = 'w'
            const i = document.createElement('span'); i.textContent = part
            w.append(i); frag.append(w)
          })
          n.replaceWith(frag)
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n)
      }
    }
    walk(el)
    $$('.w > span', el).forEach((s, i) => { s.style.transitionDelay = (0.06 * i + 0.1) + 's' })
  })

  // Count up
  const fmt = (n, d) => d ? n.toFixed(d) : Math.round(n).toLocaleString('en-IN')
  const countUp = (el) => {
    const end = parseFloat(el.dataset.count), d = +(el.dataset.dec || 0)
    if (reduce) { el.textContent = fmt(end, d); return }
    const t0 = performance.now(), dur = 1600
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur)
      el.textContent = fmt(end * (1 - Math.pow(1 - p, 4)), d)
      if (p < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }

  // Reveal on scroll
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return
    e.target.classList.add('in')
    $$('[data-count]', e.target).forEach(countUp)
    io.unobserve(e.target)
  }), { threshold: 0.14, rootMargin: '0px 0px -40px 0px' })
  $$('.rv, .split, .motto, .proof').forEach((el) => io.observe(el))
  requestAnimationFrame(() => $$('.hero .split, .hero .rv').forEach((el) => el.classList.add('in')))

  // A day on site: the step in the middle of the screen picks the picture
  const steps = $$('.day-step'), imgs = $$('.day-view img'), dots = $$('.day-dots i'), cap = $('#dayCap')
  if (steps.length) {
    const pick = (i) => {
      steps.forEach((s, j) => s.classList.toggle('on', j === i))
      imgs.forEach((im, j) => im.classList.toggle('on', j === i))
      dots.forEach((d, j) => d.classList.toggle('on', j === i))
      if (cap) cap.textContent = steps[i].dataset.cap
      const u = $('#dayUrl'); if (u) u.textContent = 'app.stockledger' + steps[i].dataset.url
    }
    const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) pick(steps.indexOf(e.target)) }),
      { rootMargin: '-45% 0px -45% 0px' })
    steps.forEach((s) => so.observe(s))
    pick(0)
  }

  // Tabs that swap a picture (feature sections and the gallery)
  $$('[data-swap]').forEach((box) => {
    const tabs = $$('.tabs button', box), pics = $$('.frame-view img', box), ind = $('.tabs .ind', box)
    const capEl = $('.swap-cap', box), url = $('.frame-bar .url', box)
    const move = (t) => { if (ind) { ind.style.width = t.offsetWidth + 'px'; ind.style.transform = `translateX(${t.offsetLeft - 4}px)` } }
    const pick = (t, focus) => {
      tabs.forEach((b) => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1 })
      pics.forEach((p) => p.classList.toggle('on', p.dataset.k === t.dataset.k))
      if (capEl) capEl.textContent = t.dataset.cap || ''
      if (url && t.dataset.url) url.textContent = 'app.stockledger' + t.dataset.url
      move(t)
      if (focus) t.focus()
      const strip = t.parentElement
      strip.scrollTo({ left: t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' })
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t))
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
        if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true) }
      })
    })
    const first = tabs.find((b) => b.getAttribute('aria-selected') === 'true') ?? tabs[0]
    if (first) { pick(first); addEventListener('resize', () => move(tabs.find((b) => b.getAttribute('aria-selected') === 'true'))) }
    // move on by itself until someone touches it
    if (box.dataset.swap === 'auto' && !reduce) {
      let timer = setInterval(() => {
        const cur = tabs.findIndex((b) => b.getAttribute('aria-selected') === 'true')
        const r = box.getBoundingClientRect()
        if (r.top < innerHeight && r.bottom > 0) pick(tabs[(cur + 1) % tabs.length])
      }, 4200)
      box.addEventListener('pointerdown', () => clearInterval(timer), { once: true })
      box.addEventListener('keydown', () => clearInterval(timer), { once: true })
    }
  })

  // Glow follows the pointer on catalogue cards
  $$('.cat-card').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect()
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px')
    c.style.setProperty('--my', (e.clientY - r.top) + 'px')
  }))

  // Main buttons lean towards the pointer
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    $$('[data-magnet]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect()
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`
      })
      b.addEventListener('pointerleave', () => { b.style.transform = '' })
    })
  }

  // Phone rail arrows
  const rail = $('.rail')
  if (rail) {
    const arrows = $$('[data-rail]')
    // shown only when some phones are off the screen; each one greys out at its end
    const fit = () => {
      const room = rail.scrollWidth - rail.clientWidth
      $('.rail-ctl').classList.toggle('off', room < 4)
      arrows.forEach((b) => { b.disabled = +b.dataset.rail < 0 ? rail.scrollLeft < 4 : rail.scrollLeft > room - 4 })
    }
    arrows.forEach((b) => b.addEventListener('click', () => {
      const [a, c] = $$('figure', rail)
      rail.scrollBy({ left: +b.dataset.rail * (c.offsetLeft - a.offsetLeft), behavior: reduce ? 'auto' : 'smooth' })
    }))
    rail.addEventListener('scroll', fit, { passive: true })
    addEventListener('resize', fit)
    fit()
  }

  // Lightbox for screenshots
  const lb = $('#lb'), lbImg = $('#lb img')
  if (lb) {
  const close = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true') }
  document.addEventListener('click', (e) => {
    const im = e.target.closest('.zoomable img.on, .zoomable > img, .zoomable img:only-child')
    if (!im) return
    lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt
    lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); $('#lb button').focus()
  })
  lb.addEventListener('click', (e) => { if (e.target !== lbImg) close() })
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close() })
  }

  // Copy the email
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy' }, 1600) } catch { /* no clipboard */ }
  }))
})()
