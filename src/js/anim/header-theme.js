const LIGHT_SELECTOR =
  '#what-we-do, #services, #about, #faq, .work-group[data-group="custom"], .work-group[data-group="agents"], .work-cta__card'

/**
 * Adaptive Header Glass Theme Detector
 * Measures visible light sections against the floating navbar pill midpoint and toggles
 * `.is-on-light` on `.site-header` so the pill shifts between dark glass and crystal white glass.
 */
export function initHeaderTheme() {
  const header = document.querySelector('.site-header')
  const pill = header?.querySelector('.site-header__pill')
  if (!header || !pill) {
    return { update: () => {}, destroy: () => {} }
  }

  let rafId = 0
  let lastOnLight = null

  function getProbeY() {
    if (header.classList.contains('is-scrolled')) {
      const pillRect = pill.getBoundingClientRect()
      if (pillRect.height > 0) {
        return pillRect.top + pillRect.height / 2
      }
    }
    const headerTop = parseFloat(window.getComputedStyle(header).top) || 24
    const pillHeight = pill.offsetHeight || 60
    return headerTop + pillHeight / 2
  }

  function evaluate() {
    rafId = 0
    const probeY = getProbeY()
    const lightSections = document.querySelectorAll(LIGHT_SELECTOR)
    let onLight = false

    for (const section of lightSections) {
      if (section.hidden) continue
      const rect = section.getBoundingClientRect()
      if (rect.height <= 0) continue
      if (rect.top <= probeY && rect.bottom > probeY) {
        onLight = true
        break
      }
    }

    if (onLight !== lastOnLight) {
      lastOnLight = onLight
      header.classList.toggle('is-on-light', onLight)
    }
  }

  function scheduleUpdate() {
    if (rafId) return
    rafId = requestAnimationFrame(evaluate)
  }

  evaluate()
  requestAnimationFrame(evaluate)

  window.addEventListener('scroll', scheduleUpdate, { passive: true })
  window.addEventListener('resize', scheduleUpdate, { passive: true })
  window.addEventListener('hashchange', scheduleUpdate)
  window.addEventListener('pageshow', scheduleUpdate)

  return {
    update: evaluate,
    destroy() {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('hashchange', scheduleUpdate)
      window.removeEventListener('pageshow', scheduleUpdate)
    },
  }
}
