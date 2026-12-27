(() => {
  const CLE = 'djc-portail'
  const DUREE = 900
  const W = 64
  const H = 36
  const calme = matchMedia('(prefers-reduced-motion: reduce)')
  let voile = null

  function ouvrir() {
    const toile = document.createElement('canvas')
    toile.width = W
    toile.height = H
    toile.setAttribute('aria-hidden', 'true')
    toile.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9999;image-rendering:pixelated'
    const ctx = toile.getContext('2d')
    const image = ctx.createImageData(W, H)
    const debut = performance.now()
    let boucle = 0

    function dessiner(maintenant) {
      const t = (maintenant - debut) / 1000
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const dx = x - W / 2 + .5
          const dy = y - H / 2 + .5
          const r = Math.hypot(dx, dy)
          const spirale = Math.sin(Math.atan2(dy, dx) * 3 + r * .35 - t * 7)
          const remous = Math.sin(x * .45 + t * 3) * Math.cos(y * .5 - t * 2)
          const v = Math.round((spirale * .65 + remous * .35 + 1) * 3.5) / 7
          image.data.set([35 + v * 150, 5 + v * 65, 85 + v * 165, 255], (y * W + x) * 4)
        }
      }
      ctx.putImageData(image, 0, 0)
      boucle = requestAnimationFrame(dessiner)
    }

    dessiner(debut)
    document.documentElement.append(toile)
    return { toile, fermer() { cancelAnimationFrame(boucle); toile.remove() } }
  }

  document.addEventListener('click', event => {
    const lien = event.target.closest('a[data-portail]')
    if (!lien || calme.matches || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (voile) return
    voile = ouvrir()
    voile.toile.animate(
      [{ opacity: 0, clipPath: 'circle(0 at 50% 50%)' }, { opacity: 1, clipPath: 'circle(75% at 50% 50%)' }],
      { duration: DUREE * .6, easing: 'ease-in', fill: 'forwards' }
    )
    setTimeout(() => {
      try { sessionStorage.setItem(CLE, '1') } catch (error) {}
      location.href = lien.href
    }, DUREE)
  })

  let traverse = false
  try {
    traverse = sessionStorage.getItem(CLE) === '1'
    sessionStorage.removeItem(CLE)
  } catch (error) {}
  if (traverse && !calme.matches) {
    const arrivee = ouvrir()
    addEventListener('DOMContentLoaded', () => {
      arrivee.toile.style.pointerEvents = 'none'
      arrivee.toile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' }).onfinish = arrivee.fermer
    })
  }

  addEventListener('pageshow', event => {
    if (event.persisted && voile) { voile.fermer(); voile = null }
  })
})()
