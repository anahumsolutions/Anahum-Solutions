import { initMenu, initStickyHeader } from './anim/menu.js'
import { initAllGlassButtons } from './anim/glass-button.js'

function initApp() {
  const header = document.querySelector('.site-header')
  if (header) header.classList.remove('is-on-light')

  initStickyHeader({ alwaysVisible: true })
  initMenu()

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('reduce-motion')
    return
  }

  const cleanupGlass = initAllGlassButtons()
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted && typeof cleanupGlass === 'function') {
      cleanupGlass()
    }
  })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp)
} else {
  initApp()
}
