// PRELOAD: the bridge between the UI (renderer) and the main process.
// Anything added to `api` here becomes available in React as `window.api`.
import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type {
  DailyPrice,
  Holding,
  NewHolding,
  NewSale,
  SaleDetails,
  SpotPrices,
  StackSnapshot
} from '../shared/types'

// Each function sends a message to a handler in src/main/index.ts.
const api = {
  getSpotPrices: (): Promise<SpotPrices> => ipcRenderer.invoke('get-spot-prices'),

  getHoldings: (): Promise<Holding[]> => ipcRenderer.invoke('holdings:get'),

  addHolding: (holding: NewHolding): Promise<Holding> =>
    ipcRenderer.invoke('holdings:add', holding),

  updateHolding: (id: string, holding: NewHolding): Promise<Holding> =>
    ipcRenderer.invoke('holdings:update', id, holding),

  deleteHolding: (id: string): Promise<void> => ipcRenderer.invoke('holdings:delete', id),

  // Selling can split or merge holdings, so these return the whole updated list.
  sellHolding: (id: string, sale: NewSale): Promise<Holding[]> =>
    ipcRenderer.invoke('holdings:sell', id, sale),

  updateSale: (id: string, sale: SaleDetails): Promise<Holding[]> =>
    ipcRenderer.invoke('holdings:update-sale', id, sale),

  undoSale: (id: string): Promise<Holding[]> => ipcRenderer.invoke('holdings:undo-sale', id),

  getSnapshots: (): Promise<StackSnapshot[]> => ipcRenderer.invoke('snapshots:get'),

  getPriceHistory: (): Promise<DailyPrice[]> => ipcRenderer.invoke('price-history:get'),

  /** Calls `callback` whenever new past prices have been saved. Returns a function to stop listening. */
  onPriceHistoryUpdated: (callback: () => void): (() => void) => {
    const listener = (): void => callback()
    ipcRenderer.on('price-history:updated', listener)
    return () => ipcRenderer.removeListener('price-history:updated', listener)
  }
}

export type Api = typeof api

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (declared in index.d.ts)
  window.electron = electronAPI
  // @ts-ignore (declared in index.d.ts)
  window.api = api
}
