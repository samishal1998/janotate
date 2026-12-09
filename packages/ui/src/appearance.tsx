import { Select, SelectOption } from './components/ui/select'
import React, { useLayoutEffect, useState } from 'react'

export function Appearance() {
  const [mode, setMode] = useState(() => {
    const requested = new URLSearchParams(location.search).get('appearance')
    if (requested === 'dark' || requested === 'light' || requested === 'system')
      return requested
    try {
      return localStorage.getItem('janotate.appearance') || 'dark'
    } catch {
      return 'dark'
    }
  })
  useLayoutEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme =
        mode === 'system' ? (system.matches ? 'dark' : 'light') : mode
    }
    apply()
    const url = new URL(location.href)
    if (url.searchParams.get('appearance') === mode) {
      url.searchParams.delete('appearance')
      history.replaceState(history.state, '', url)
    }
    system.addEventListener('change', apply)
    try {
      localStorage.setItem('janotate.appearance', mode)
    } catch {}
    return () => system.removeEventListener('change', apply)
  }, [mode])
  return (
    <label className="appearance">
      <span className="appearance-caption">Appearance</span>
      <Select
        size="sm"
        aria-label="Appearance"
        value={mode}
        onValueChange={(value) => setMode(value)}
      >
        <SelectOption value="system">System</SelectOption>
        <SelectOption value="light">Light</SelectOption>
        <SelectOption value="dark">Dark</SelectOption>
      </Select>
    </label>
  )
}
