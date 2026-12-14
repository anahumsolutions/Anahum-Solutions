import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const DRAG_THRESHOLD = 6
const EDGE_TOLERANCE = 2
const MAX_TILT = 6
const LIFT = -4

/**
 * Bind pointer-driven 3D tilt & specular glare to each portfolio card.
 * Skips updates while the slider track is being dragged.
 * @param {HTMLElement[]} cards
 * @param {HTMLElement} track
 * @returns {() => void}
 */
function initCardHover(cards, track) {
  if (!cards.length) return () => {}
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return () => {}
  }

  const cleanups = []

  cards.forEach((card) => {
    let rect = null

    const resetTilt = () => {
      card.classList.remove('is-hovered')
      gsap.to(card, {
        rotateX: 0,
        rotateY: 0,
        y: 0,
        duration: 0.45,
        ease: 'power3.out',
        overwrite: 'auto',
      })
    }

    const onEnter = () => {
      if (track.classList.contains('is-dragging')) return
      rect = card.getBoundingClientRect()
      card.classList.add('is-hovered')
      gsap.to(card, {
        y: LIFT,
        duration: 0.35,
        ease: 'power2.out',
        overwrite: 'auto',
      })
    }

    const onMove = (e) => {
      if (track.classList.contains('is-dragging')) return
      if (!rect) rect = card.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top) / rect.height
      const nx = x * 2 - 1
      const ny = y * 2 - 1

      card.style.setProperty('--sw-gx', (x * 100).toFixed(1))
      card.style.setProperty('--sw-gy', (y * 100).toFixed(1))

      gsap.to(card, {
        rotateY: nx * MAX_TILT,
        rotateX: -ny * MAX_TILT,
        duration: 0.35,
        ease: 'power2.out',
        overwrite: 'auto',
        transformPerspective: 900,
      })
    }

    const onLeave = () => {
      rect = null
      resetTilt()
    }

    card.addEventListener('mouseenter', onEnter)
    card.addEventListener('mousemove', onMove)
    card.addEventListener('mouseleave', onLeave)

    cleanups.push(() => {
      card.removeEventListener('mouseenter', onEnter)
      card.removeEventListener('mousemove', onMove)
      card.removeEventListener('mouseleave', onLeave)
      card.classList.remove('is-hovered')
      gsap.killTweensOf(card)
      gsap.set(card, { clearProps: 'transform,rotateX,rotateY,y' })
    })
  })

  return () => {
    cleanups.forEach((fn) => fn())
  }
}

/**
 * Update cursor-tracked specular radial highlight on .btn--dark glass CTA.
 * @param {HTMLElement | null} btn
 * @returns {() => void}
 */
function initGlassButton(btn) {
  if (!btn) return () => {}
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return () => {}
  }

  const onMove = (e) => {
    const rect = btn.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    btn.style.setProperty('--rx', `${(e.clientX - rect.left).toFixed(1)}px`)
    btn.style.setProperty('--ry', `${(e.clientY - rect.top).toFixed(1)}px`)
  }

  const onLeave = () => {
    btn.style.setProperty('--rx', '50%')
    btn.style.setProperty('--ry', '50%')
  }

  btn.addEventListener('mousemove', onMove)
  btn.addEventListener('mouseleave', onLeave)

  return () => {
    btn.removeEventListener('mousemove', onMove)
    btn.removeEventListener('mouseleave', onLeave)
    btn.style.removeProperty('--rx')
    btn.style.removeProperty('--ry')
  }
}

/**
 * Horizontal slider controller for Featured Deployments:
 * arrow step buttons + cursor drag-to-scroll + disabled state sync.
 * Zero vertical scroll-jacking or ScrollTrigger pinning.
 * @param {HTMLElement} track
 * @param {HTMLElement[]} cards
 * @param {HTMLButtonElement | null} prevBtn
 * @param {HTMLButtonElement | null} nextBtn
 * @param {boolean} prefersReducedMotion
 * @returns {() => void}
 */
function initHorizontalSlider(track, cards, prevBtn, nextBtn, prefersReducedMotion) {
  let scrollRafId = 0
  let clearSuppressTimer = 0
  let isPointerDown = false
  let isDragging = false
  let suppressClick = false
  let startX = 0
  let startScrollLeft = 0

  const syncButtons = () => {
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth)
    if (prevBtn) prevBtn.disabled = track.scrollLeft <= EDGE_TOLERANCE
    if (nextBtn) nextBtn.disabled = track.scrollLeft >= maxScroll - EDGE_TOLERANCE
  }

  const scheduleSync = () => {
    if (scrollRafId) return
    scrollRafId = window.requestAnimationFrame(() => {
      scrollRafId = 0
      syncButtons()
    })
  }

  const getStepDistance = () => {
    const firstCard = cards[0]
    if (!firstCard) return Math.round(track.clientWidth * 0.8)
    const styles = window.getComputedStyle(track)
    const gap = parseFloat(styles.columnGap || styles.gap) || 24
    return firstCard.offsetWidth + gap
  }

  const slideBy = (direction) => {
    track.scrollBy({
      left: getStepDistance() * direction,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    })
  }

  const onPrevClick = () => slideBy(-1)
  const onNextClick = () => slideBy(1)

  const onMouseDown = (e) => {
    if (e.button !== 0) return
    isPointerDown = true
    isDragging = false
    suppressClick = false
    startX = e.clientX
    startScrollLeft = track.scrollLeft
  }

  const onMouseMove = (e) => {
    if (!isPointerDown) return
    const deltaX = e.clientX - startX

    if (!isDragging && Math.abs(deltaX) > DRAG_THRESHOLD) {
      isDragging = true
      suppressClick = true
      track.classList.add('is-dragging')

      cards.forEach((card) => {
        card.classList.remove('is-hovered')
        gsap.set(card, { rotateX: 0, rotateY: 0, y: 0 })
      })
    }

    if (isDragging) {
      e.preventDefault()
      track.scrollLeft = startScrollLeft - deltaX
    }
  }

  const stopDragging = () => {
    if (!isPointerDown) return
    isPointerDown = false

    if (isDragging) {
      isDragging = false
      track.classList.remove('is-dragging')
      syncButtons()

      if (clearSuppressTimer) window.clearTimeout(clearSuppressTimer)
      clearSuppressTimer = window.setTimeout(() => {
        suppressClick = false
        clearSuppressTimer = 0
      }, 0)
    }
  }

  const onClickCapture = (e) => {
    if (!suppressClick) return
    e.preventDefault()
    e.stopPropagation()
    suppressClick = false
  }

  const onDragStart = (e) => {
    e.preventDefault()
  }

  if (prevBtn) prevBtn.addEventListener('click', onPrevClick)
  if (nextBtn) nextBtn.addEventListener('click', onNextClick)

  track.addEventListener('scroll', scheduleSync, { passive: true })
  track.addEventListener('mousedown', onMouseDown)
  track.addEventListener('click', onClickCapture, true)
  track.addEventListener('dragstart', onDragStart)

  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', stopDragging)
  window.addEventListener('blur', stopDragging)
  window.addEventListener('resize', scheduleSync, { passive: true })
  document.addEventListener('mouseleave', stopDragging)

  syncButtons()
  const initSyncRaf = window.requestAnimationFrame(syncButtons)

  return () => {
    if (scrollRafId) window.cancelAnimationFrame(scrollRafId)
    window.cancelAnimationFrame(initSyncRaf)
    if (clearSuppressTimer) window.clearTimeout(clearSuppressTimer)

    if (prevBtn) prevBtn.removeEventListener('click', onPrevClick)
    if (nextBtn) nextBtn.removeEventListener('click', onNextClick)

    track.removeEventListener('scroll', scheduleSync)
    track.removeEventListener('mousedown', onMouseDown)
    track.removeEventListener('click', onClickCapture, true)
    track.removeEventListener('dragstart', onDragStart)

    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', stopDragging)
    window.removeEventListener('blur', stopDragging)
    window.removeEventListener('resize', scheduleSync)
    document.removeEventListener('mouseleave', stopDragging)

    track.classList.remove('is-dragging')
  }
}

/**
 * Initialize Featured Deployments horizontal slider and card hover polish.
 * @returns {() => void}
 */
export function initSelectedWorks() {
  const section = document.querySelector('.works-section')
  const track = document.getElementById('worksTrack') || document.querySelector('.sw-track')
  if (!section || !track) return () => {}

  const cards = Array.from(track.querySelectorAll('.sw-card'))
  const prevBtn = document.getElementById('worksPrevBtn')
  const nextBtn = document.getElementById('worksNextBtn')
  const ctaBtn = section.querySelector('.js-works-cta')
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const cleanups = [initHorizontalSlider(track, cards, prevBtn, nextBtn, prefersReducedMotion)]

  if (!prefersReducedMotion) {
    cleanups.push(initCardHover(cards, track))
    cleanups.push(initGlassButton(ctaBtn))
  }

  ScrollTrigger.refresh()

  return () => {
    cleanups.forEach((fn) => fn())
  }
}
