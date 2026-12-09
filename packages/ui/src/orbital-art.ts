import type { PointerEvent } from 'react'

const fineMotion = matchMedia(
  '(hover: hover) and (prefers-reduced-motion: no-preference)',
)

// Only the decorative layer consumes these offsets. No pointer position enters React state.
export const orbitalArt = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (
      event.pointerType !== 'mouse' ||
      !fineMotion.matches ||
      document.documentElement.dataset.theme !== 'dark'
    )
      return
    const host = event.currentTarget
    const bounds = host.getBoundingClientRect()
    const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5
    const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5
    host.style.setProperty('--orbit-x', (offsetX * 16).toFixed(1) + 'px')
    host.style.setProperty('--orbit-y', (offsetY * 10).toFixed(1) + 'px')
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.removeProperty('--orbit-x')
    event.currentTarget.style.removeProperty('--orbit-y')
  },
}
