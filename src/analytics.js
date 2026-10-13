/**
 * Analytics loader.
 *
 * These used to be two hardcoded <script> tags in index.html carrying the
 * placeholder IDs G-XXXXXXXXXX and CLARITY_PROJECT_ID. That shipped: every
 * visitor's browser opened connections to googletagmanager.com and clarity.ms
 * to report to accounts that do not exist. Wasted requests, console noise, and
 * a third-party connection on a page that had no analytics to show for it.
 *
 * Now nothing loads unless a real ID is configured, and when one is, it loads
 * AFTER first paint so it never competes with the page the visitor came for.
 *
 * Configure in a .env file at the project root (see .env.example):
 *   VITE_GA_ID       G-XXXXXXXXXX   from analytics.google.com
 *   VITE_CLARITY_ID  abcde12345     from clarity.microsoft.com
 *
 * Leave either blank and that tool is simply absent. Nothing breaks.
 *
 * One thing worth knowing about the numbers: this is a single-page app, so
 * moving from the home page to Events never reloads the browser. Google counts
 * one page view on arrival and would otherwise never hear about the rest of
 * the visit, making every page except the entry page look unvisited.
 * trackPageView() below is what tells it, and App.jsx calls it on every route
 * change.
 */

// Set up on the call of 13 Oct. Kept here rather than in a Netlify
// environment variable: a VITE_ value is compiled into the bundle at build
// time, so putting it there would mean a setting that has to be correct in two
// places and a rebuild before it takes effect. A measurement ID is public by
// design - it is visible in the page source of every site that uses one - so
// there is nothing to protect. An environment variable still wins if one is
// ever set, which is what makes a staging build able to point somewhere else.
const GA_ID = 'G-DMBLDW3V0D'
const CLARITY_ID = 'yx5kzg5kxc'

const GA = (import.meta.env.VITE_GA_ID || GA_ID || '').trim()
const CLARITY = (import.meta.env.VITE_CLARITY_ID || CLARITY_ID || '').trim()

// Guard against the old placeholders ever creeping back in via a copied .env.
const isReal = (id, prefix) =>
  Boolean(id) && !/X{4,}|PROJECT_ID|PASTE|CHANGE/i.test(id) && (!prefix || id.startsWith(prefix))

function loadGA(id) {
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() { window.dataLayer.push(arguments) }
  window.gtag('js', new Date())
  window.gtag('config', id)

  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`
  document.head.appendChild(s)
}

function loadClarity(id) {
  ;(function (c, l, a, r, i) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments) }
    const t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i
    const y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y)
  })(window, document, 'clarity', 'script', id)
}

/**
 * Report a route change as a page view.
 *
 * Safe to call at any time: before analytics has loaded, when no ID is
 * configured, and during prerendering. In each of those cases it does nothing.
 */
export function trackPageView(path) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  })
}

export function initAnalytics() {
  if (typeof window === 'undefined') return   // prerender runs in Node

  const start = () => {
    if (isReal(GA, 'G-')) loadGA(GA)
    if (isReal(CLARITY)) loadClarity(CLARITY)
  }

  // Off the critical path. Analytics measuring the page must never be the
  // reason the page is slow.
  const idle = window.requestIdleCallback || (cb => setTimeout(cb, 1200))
  idle(start)
}
