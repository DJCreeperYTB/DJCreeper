const $ = selector => document.querySelector(selector)
const $$ = selector => document.querySelectorAll(selector)

function initMenu() {
  const btn = $('.menu-btn')
  const nav = $('.navlinks')
  if (!btn || !nav) return
  btn.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open')
    btn.setAttribute('aria-expanded', String(isOpen))
  })
}

function initTheme() {
  const btn = $('.theme-btn')
  if (!btn) return
  btn.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('djc-theme', theme) } catch (error) {}
  })
}

function initReveal() {
  const items = [...$$('.soon, .section-head, .release, .cover, .links > div, .panel, .year, .timeline li')]
  if (!('IntersectionObserver' in window)) return items.forEach(el => el.classList.add('in'))
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return
    entry.target.classList.add('in')
    observer.unobserve(entry.target)
  }), { threshold: 0.12 })
  items.forEach(el => {
    el.style.setProperty('--i', [...el.parentElement.children].indexOf(el) % 4)
    observer.observe(el)
  })
}

function fixMaxres(img) {
  const check = () => {
    if (img.naturalWidth && img.naturalWidth <= 120) img.src = img.src.replace('maxresdefault', 'hqdefault')
  }
  img.addEventListener('load', check)
  if (img.complete) check()
}

function setActiveNav() {
  const path = location.pathname.split('/').pop() || 'index.html'
  $$('.navlinks a').forEach(link => {
    if (link.getAttribute('href') === path) link.setAttribute('aria-current', 'page')
  })
}

function formatFeedDate(value) {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function applyFeedItem(card, item) {
  const thumbnail = card.querySelector('[data-feed-thumbnail]')
  const title = card.querySelector('[data-feed-title]')
  const date = card.querySelector('[data-feed-date]')
  if (thumbnail) {
    const quality = thumbnail.dataset.feedThumbnail || 'hqdefault'
    thumbnail.src = `https://i.ytimg.com/vi/${encodeURIComponent(item.id)}/${quality}.jpg`
    thumbnail.alt = `Miniature : ${item.title}`
  }
  if (title) title.textContent = item.title
  if (date) date.textContent = formatFeedDate(item.published)
  card.querySelectorAll('[data-feed-link]').forEach(link => { link.href = item.url })
}

async function initFeeds() {
  const cards = [...$$('[data-feed-role]')]
  if (!cards.length) return
  try {
    const response = await fetch('data/feeds.json', { cache: 'no-cache' })
    if (!response.ok) return
    const feeds = await response.json()
    cards.forEach(card => {
      const item = feeds[card.dataset.feedRole]
      if (item?.id && item.title && /^https:\/\/www\.youtube\.com\//.test(item.url)) applyFeedItem(card, item)
    })
  } catch (error) {}
}

window.addEventListener('DOMContentLoaded', () => {
  initMenu()
  initTheme()
  setActiveNav()
  initReveal()
  $$('img[src*="maxresdefault"]').forEach(fixMaxres)
  initFeeds()
  const year = $('#year')
  if (year) year.textContent = new Date().getFullYear()
})
