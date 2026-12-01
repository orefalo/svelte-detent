import { flushSync, mount, unmount, type Component } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Probe from './Probe.svelte'
import Reject from './Reject.svelte'
import type { DetentApi } from '../src/lib'

const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const mounted: Record<string, unknown>[] = []
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function show<P extends Record<string, unknown>>(component: Component<any>, props: P) {
  const host = document.createElement('div')
  document.body.append(host)
  mounted.push(mount(component, { target: host, props }))
  flushSync()
  return host
}
const key = (el: Element, k: string) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const settle = async () => {
  await wait(1200)
  flushSync()
}
const offsets = (host: Element) =>
  Object.fromEntries(
    [...host.querySelectorAll<HTMLElement>('[data-detent-item]')].map((r) => [
      r.textContent,
      r.style.getPropertyValue('--offset'),
    ]),
  )

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  for (const app of mounted.splice(0)) unmount(app)
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('review fixes', () => {
  it('a row that loses the selection keeps its live distance with selectedStyle', async () => {
    const host = show(Reject, { items: letters, selectedStyle: { fontWeight: '700' }, accept: () => true })
    const lb = host.querySelector('[role=listbox]')!
    key(lb, 'ArrowDown')
    await settle()
    key(lb, 'ArrowDown')
    await settle()
    expect(offsets(host)).toMatchObject({ C: '-2', D: '-1', E: '0', F: '1' })
  }, 10000)

  it('headless: a value the parent kept turns the wheel back once it rests', async () => {
    const out: { api?: DetentApi<string> } = {}
    const changes: string[] = []
    const host = show(Probe, {
      options: () => ({ items: letters, label: 'Letters', value: 'C', onChange: (v: string) => changes.push(v) }),
      out,
    })
    key(host.querySelector('[role=listbox]')!, 'ArrowDown')
    await settle()
    await settle()
    expect(changes).toEqual(['D'])
    expect(out.api!.engine.index).toBe(2)
    expect(out.api!.selectedItem).toBe('C')
  }, 10000)

  it('<Detent>: a function binding that rejects turns the wheel back', async () => {
    const host = show(Reject, { items: letters, accept: (v: string) => v !== 'D' })
    const lb = host.querySelector('[role=listbox]')!
    key(lb, 'ArrowDown')
    await settle()
    await settle()
    expect(host.querySelector('[data-testid=kept]')!.textContent).toBe('C')
    expect(host.querySelector('[aria-selected=true]')!.textContent).toBe('C')
  }, 10000)

  it('<Detent>: an accepted change stays', async () => {
    const host = show(Reject, { items: letters, accept: () => true })
    key(host.querySelector('[role=listbox]')!, 'ArrowDown')
    await settle()
    await settle()
    expect(host.querySelector('[data-testid=kept]')!.textContent).toBe('D')
    expect(host.querySelector('[aria-selected=true]')!.textContent).toBe('D')
  }, 10000)

  it('labelledBy names the listbox', () => {
    const host = show(Probe, { options: () => ({ items: letters, labelledBy: 'month-label' }), out: {} })
    expect(host.querySelector('[role=listbox]')!.getAttribute('aria-labelledby')).toBe('month-label')
  })
})
