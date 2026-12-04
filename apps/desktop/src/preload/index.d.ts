import type { JeffClientBridge } from '../shared/types'

declare global {
  interface Window {
    jeffClient: JeffClientBridge
  }
}

export {}
