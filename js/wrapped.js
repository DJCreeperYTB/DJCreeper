(() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
  const T = 16

  const SEMAINE = {
    Lundi: [34, 22, 5, 2, 6, 3, 19, 31, 47, 62, 105, 150, 45, 184, 84, 39, 109, 181, 403, 276, 205, 89, 166, 54],
    Mardi: [30, 16, 332, 29, 4, 11, 40, 91, 55, 56, 93, 68, 99, 65, 252, 145, 137, 175, 225, 239, 263, 271, 118, 79],
    Mercredi: [73, 6, 108, 69, 2, 0, 8, 50, 43, 50, 149, 102, 130, 204, 147, 96, 189, 107, 189, 134, 292, 510, 147, 156],
    Jeudi: [174, 179, 161, 2, 0, 4, 11, 55, 85, 60, 44, 47, 154, 163, 129, 111, 94, 214, 224, 166, 172, 160, 123, 79],
    Vendredi: [44, 19, 1, 2, 3, 2, 7, 48, 89, 22, 91, 83, 110, 151, 135, 88, 448, 391, 165, 76, 175, 148, 111, 304],
    Samedi: [67, 38, 84, 11, 10, 4, 1, 6, 7, 60, 98, 147, 249, 103, 83, 124, 92, 154, 77, 142, 206, 299, 241, 194],
    Dimanche: [59, 13, 36, 4, 2, 1, 3, 0, 15, 43, 109, 94, 101, 141, 136, 264, 75, 103, 293, 144, 351, 320, 241, 115]
  }

  const COUCHES = {
    surface: ['dirt', ['dirt']], terre: ['dirt', ['gravel', 'stone']],
    pierre: ['stone', ['emerald_ore', 'coal_ore', 'copper_ore']], charbon: ['stone', ['coal_ore', 'coal_ore', 'copper_ore']],
    redstone: ['stone', ['redstone_ore', 'redstone_ore', 'iron_ore']], fer: ['stone', ['iron_ore', 'iron_ore', 'coal_ore']],
    or: ['deepslate', ['deepslate_gold_ore', 'deepslate_gold_ore', 'deepslate_lapis_ore']], abime: ['deepslate', ['deepslate_lapis_ore', 'deepslate_lapis_ore', 'tuff']],
    amethyste: ['deepslate', ['amethyst_block', 'amethyst_block', 'budding_amethyst']], diamant: ['deepslate', ['deepslate_diamond_ore', 'deepslate_diamond_ore', 'deepslate_gold_ore']],
    profond: ['deepslate', ['tuff', 'bedrock', 'deepslate_diamond_ore']], bedrock: ['bedrock', ['deepslate']]
  }
  const DEBRIS = ['coal_block', 'iron_block', 'diamond_block', 'emerald_block', 'gold_block', 'copper_block', 'amethyst_block', 'grass_block']
  const textures = {}
  const vide = Object.assign(document.createElement('canvas'), { width: T, height: T })
  const noms = new Set([...Object.values(COUCHES).flat(2), ...DEBRIS, 'grass_block', 'oak_log', 'oak_leaves', 'torch', 'ladder', 'moon'])
  const chargees = Promise.all([...noms].map(nom => {
    const image = textures[nom] = new Image()
    image.src = `assets/wrapped/${nom}.png`
    return image.decode().catch(() => { textures[nom] = vide })
  }))

  function hasard(graine) {
    return () => {
      graine = graine + 0x6D2B79F5 | 0
      let t = Math.imul(graine ^ graine >>> 15, 1 | graine)
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }
  const parmi = (liste, r) => liste[Math.floor(r() * liste.length)]

  function peindreSurface(ctx, colonnes, lignes, r, couche, echelle) {
    const L = colonnes * T
    const H = lignes * T
    const ciel = ['#0f0b2a', '#171039', '#231549', '#351b59', '#4d2366', '#6c2f6d', '#90406d', '#b95a67', '#dd7c60', '#f2a566']
    const bande = H * .86 / ciel.length
    ciel.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, Math.floor(i * bande), L, H) })
    for (let i = 0; i < L / 4; i++) {
      ctx.fillStyle = `rgba(255,255,255,${.25 + r() * .6})`
      ctx.fillRect(Math.floor(r() * L), Math.floor(r() * H * .45), 1, 1)
    }
    const lune = Math.floor(L * .84)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(textures.moon, lune, 38, 24, 24)

    for (let c = 0; c * 8 < L; c++) {
      const h = Math.round(4 + 3 * Math.sin(c * .22) + 2 * Math.sin(c * .61 + 2)) * 8
      ctx.fillStyle = '#3b1d4c'
      ctx.fillRect(c * 8, H - 3 * T - h, 8, H)
    }

    const sol = c => lignes - 3 - (c > colonnes * .6 ? 1 : 0) - (c < colonnes * .12 ? 1 : 0)
    const bloc = (nom, c, l) => ctx.drawImage(textures[nom], c * T, l * T)
    for (let c = 0; c < colonnes; c++) for (let l = sol(c); l < lignes; l++) bloc(l === sol(c) ? 'grass_block' : 'dirt', c, l)
    const arbre = c => {
      const s = sol(c)
      for (let l = 3; l < 6; l++) for (let d = -2; d <= 2; d++) if (l < 5 || Math.abs(d) < 2) bloc('oak_leaves', c + d, s - l)
      bloc('oak_log', c, s - 1)
      bloc('oak_log', c, s - 2)
    }
    if (colonnes > 18) { arbre(Math.floor(colonnes * .93)); arbre(Math.floor(colonnes * .71)) }
    const creeper = couche.querySelector('.creeper')
    const c = Math.floor(colonnes * .79)
    Object.assign(creeper.style, { width: `${8 * echelle}px`, height: `${26 * echelle}px`, left: `${(c * T + 4) * echelle}px`, top: `${(sol(c) * T - 26) * echelle}px` })
  }

  function peindreGrotte(ctx, colonnes, lignes, r, nom, etroit) {
    const [base, minerais] = COUCHES[nom]
    const vague = (n, p) => Math.sin(n * .9 + p) + Math.sin(n * .37 + p * 2)
    const mur = (l, p) => etroit ? (vague(l, p) > .2 ? 1 : 0) : Math.max(1, Math.round(1.5 + vague(l, p) * .6))
    const voute = (c, p) => Math.max(1, Math.round(1.7 + vague(c, p) * .6))
    const phase = r() * 6
    const milieu = colonnes >> 1
    const puits = c => Math.abs(c - milieu) < 2
    const torches = etroit ? [[colonnes - 2, 2]] : [[3, Math.round(lignes * .38)], [colonnes - 4, Math.round(lignes * .55)]]
    for (let l = 0; l < lignes; l++) {
      for (let c = 0; c < colonnes; c++) {
        const fond = nom === 'bedrock' && l >= lignes - 2
        const trou = puits(c) && !fond
        const plein = fond || c < mur(l, phase) || c >= colonnes - mur(l, phase + 2)
          || !trou && (l < voute(c, phase) || l >= lignes - voute(c, phase + 4))
        const melange = nom === 'terre' ? l / lignes * .5 : .16
        const type = r() < melange ? parmi(minerais, r) : base
        ctx.drawImage(textures[type], c * T, l * T)
        const lumiere = Math.max(0, ...torches.map(([x, y]) => 1 - Math.hypot(c - x, l - y) / 8))
        ctx.fillStyle = `rgba(9,6,16,${plein ? .48 - lumiere * .46 : .87 - lumiere * .2})`
        ctx.fillRect(c * T, l * T, T, T)
        if (plein) {
          ctx.fillStyle = `rgba(255,150,50,${lumiere * .14})`
          ctx.fillRect(c * T, l * T, T, T)
        }
      }
    }
    for (let l = 0; l < lignes; l++) {
      if (l < 3 || l >= lignes - 3 && nom !== 'bedrock') ctx.drawImage(textures.ladder, milieu * T, l * T)
    }
    torches.forEach(([x, y]) => ctx.drawImage(textures.torch, x * T, y * T))
    return torches
  }

  function peindre(couche, rang) {
    const { width, height } = couche.getBoundingClientRect()
    if (!width) return
    const etroit = width <= 760
    const echelle = etroit ? 2 : 3
    const colonnes = Math.ceil(width / echelle / T)
    const lignes = Math.ceil(height / echelle / T)
    const toile = couche.querySelector('.roche') || document.createElement('canvas')
    toile.className = 'roche'
    toile.setAttribute('aria-hidden', 'true')
    toile.width = colonnes * T
    toile.height = lignes * T
    toile.style.width = `${toile.width * echelle}px`
    toile.style.height = `${toile.height * echelle}px`
    couche.prepend(toile)
    const ctx = toile.getContext('2d')
    const r = hasard(500 + rang * 31)
    couche.querySelectorAll('.lueur').forEach(l => l.remove())
    if (couche.dataset.couche === 'surface') return peindreSurface(ctx, colonnes, lignes, r, couche, echelle)
    peindreGrotte(ctx, colonnes, lignes, r, couche.dataset.couche, etroit).forEach(([x, y]) => {
      const lueur = document.createElement('div')
      lueur.className = 'lueur'
      lueur.style.left = `${(x + .5) * T * echelle}px`
      lueur.style.top = `${(y + .4) * T * echelle}px`
      toile.after(lueur)
    })
  }

  const couches = [...document.querySelectorAll('.couche')]
  const surveille = new ResizeObserver(entrees => entrees.forEach(e => peindre(e.target, couches.indexOf(e.target))))
  chargees.then(() => couches.forEach(c => surveille.observe(c)))

  const lecture = document.getElementById('lecture')
  const table = document.querySelector('.lampes')
  const entete = table.tHead.insertRow()
  entete.innerHTML = '<th><span class="sr">Jour</span></th>' + Array.from({ length: 24 }, (_, h) => `<th scope="col">${h % 6 ? `<span class="sr">${h} h</span>` : h}</th>`).join('')
  Object.entries(SEMAINE).forEach(([jour, heures]) => {
    const ligne = table.tBodies[0].insertRow()
    ligne.innerHTML = `<th scope="row">${jour.slice(0, 3)}<span>${jour.slice(3)}</span></th>` + heures.map((n, h) => `<td style="--f:${Math.sqrt(n / 510).toFixed(2)}" data-t="${jour}, ${h} h" data-v="${n}"><span class="sr">${n}</span></td>`).join('')
  })
  const choisir = e => {
    const lampe = e.target.closest('td[data-v]')
    if (!lampe) return
    table.querySelector('.on')?.classList.remove('on')
    lampe.classList.add('on')
    lecture.innerHTML = `<strong>${lampe.dataset.t}</strong> : ${lampe.dataset.v} message${lampe.dataset.v > 1 ? 's' : ''}`
  }
  table.addEventListener('pointerover', choisir)
  table.addEventListener('click', choisir)
  table.querySelector('[data-v="510"]').classList.add('on')

  const format = new Intl.NumberFormat('fr-FR')
  function compter(el) {
    const final = el.textContent
    const but = Number(final.replace(/\D/g, ''))
    const debut = performance.now()
    const pas = t => {
      const p = Math.min(1, Math.max(0, (t - debut) / 1300))
      el.textContent = p < 1 ? format.format(Math.round(but * (1 - (1 - p) ** 4))) : final
      if (p < 1) requestAnimationFrame(pas)
    }
    requestAnimationFrame(pas)
  }
  const vue = new IntersectionObserver(entrees => entrees.forEach(e => {
    if (!e.isIntersecting) return
    vue.unobserve(e.target)
    e.target.classList.add('vu')
    if (!calme) e.target.querySelectorAll('[data-n]').forEach(compter)
  }), { threshold: .35 })
  couches.forEach(c => vue.observe(c))

  const altitude = document.querySelector('.altitude b')
  const mesurer = () => {
    const fin = couches.at(-1)
    const p = scrollY / (fin.offsetTop + fin.offsetHeight - innerHeight)
    altitude.textContent = Math.round(64 - 128 * Math.min(1, Math.max(0, p)))
  }
  addEventListener('scroll', mesurer, { passive: true })
  mesurer()

  const musique = document.querySelector('.musique')
  const son = musique.querySelector('audio')
  const bouton = musique.querySelector('button')
  const volume = musique.querySelector('input')
  const niveau = musique.querySelector('.curseur span')
  const regler = () => {
    son.volume = (volume.value / 100) ** 2
    niveau.textContent = `Musique : ${volume.value > 0 ? `${volume.value} %` : 'Désactivé'}`
  }
  const etat = () => {
    musique.classList.toggle('joue', !son.paused)
    bouton.setAttribute('aria-label', son.paused ? 'Lancer la musique' : 'Mettre la musique en pause')
  }
  const lancer = () => son.play().catch(() => {})
  regler()
  volume.addEventListener('input', regler)
  son.addEventListener('play', etat)
  son.addEventListener('pause', etat)
  bouton.addEventListener('click', () => son.paused ? lancer() : son.pause())
  const titre = document.querySelector('.titre')
  titre.addEventListener('close', lancer)
  son.play().catch(erreur => { if (erreur.name === 'NotAllowedError') titre.showModal() })

  const boum = document.querySelector('.boum')
  const legende = boum.querySelector('span')
  function exploser() {
    const { left, top, width, height } = boum.querySelector('.creeper').getBoundingClientRect()
    const toile = document.createElement('canvas')
    toile.className = 'debris'
    toile.width = innerWidth
    toile.height = innerHeight
    document.body.append(toile)
    const ctx = toile.getContext('2d')
    const debris = Array.from({ length: 150 }, () => {
      const angle = Math.random() * Math.PI * 2
      const force = 200 + Math.random() * 900
      return { x: left + width / 2, y: top + height / 2, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 420, t: 10 + Math.random() * 26, a: angle, nom: parmi(DEBRIS, Math.random) }
    })
    let avant = performance.now()
    const debut = avant
    const image = t => {
      const dt = Math.min(.04, Math.max(0, (t - avant) / 1000))
      avant = t
      ctx.clearRect(0, 0, toile.width, toile.height)
      ctx.imageSmoothingEnabled = false
      debris.forEach(d => {
        d.vy += 1500 * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.a += dt * 5
        ctx.save()
        ctx.translate(d.x, d.y)
        ctx.rotate(d.a)
        ctx.drawImage(textures[d.nom], -d.t / 2, -d.t / 2, d.t, d.t)
        ctx.restore()
      })
      if (t - debut < 2600) requestAnimationFrame(image)
      else toile.remove()
    }
    requestAnimationFrame(image)
  }
  const RICK = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
  function rickroll() {
    son.pause()
    const onglet = open(RICK, '_blank')
    if (onglet) onglet.opener = null
    else location.href = RICK
  }
  let explosions = 0
  boum.addEventListener('click', () => {
    if (boum.matches('.meche, .parti')) return
    const piege = ++explosions % 2 === 0
    boum.classList.add('meche')
    legende.textContent = piege ? 'Encore ?! Tsssss…' : 'Tsssss…'
    setTimeout(() => {
      boum.classList.replace('meche', 'parti')
      legende.textContent = piege ? 'Tu l’auras voulu.' : 'Je t’avais prévenu.'
      if (piege) setTimeout(rickroll, 900)
      if (calme) return
      exploser()
      const main = document.querySelector('main')
      main.classList.add('secousse')
      main.addEventListener('animationend', e => { if (e.target === main) main.classList.remove('secousse') })
    }, 1100)
    setTimeout(() => {
      boum.classList.remove('parti')
      legende.textContent = piege ? 'Ne le touche surtout pas' : 'Il est revenu. Ne le touche pas.'
    }, 4000)
  })
})()
