// Types used by both the main process (database) and the renderer (React UI).
// Defined once here so the two sides can't drift apart.

export type Metal = 'silver' | 'gold'
export type WeightUnit = 'oz' | 'g' | 'kg'
export type Form = 'coin' | 'bar' | 'round'

/** Spot prices in USD per troy ounce. */
export interface SpotPrices {
  silver: number
  gold: number
}

export interface Holding {
  /** A UUID assigned when the holding is first saved. */
  id: string
  metal: Metal
  /** What kind of item it is. */
  form: Form
  name: string
  /** Weight of ONE item, in `unit`. */
  weight: number
  /** 'oz' means troy ounces, the standard unit for precious metals. */
  unit: WeightUnit
  /** Fraction of pure metal, e.g. 0.9999 */
  purity: number
  quantity: number
  /**
   * What you paid for ONE item, in whole cents (USD). $36.50 is stored as 3650.
   * Whole numbers avoid floating-point rounding errors (0.1 + 0.2 = 0.30000000000000004).
   */
  pricePerItemCents: number
  /** "YYYY-MM-DD", or null if not entered. */
  purchaseDate: string | null
  /** When it was added to the app, "YYYY-MM-DD HH:MM:SS" (UTC), set by the database. */
  createdAt: string
  /** The day it was sold, "YYYY-MM-DD", or null if you still own it. */
  soldDate: string | null
  /** What you got for ONE item, in whole cents, or null if you still own it. */
  soldPricePerItemCents: number | null
}

/** A holding before it's saved, i.e. what the Add/Edit form produces. */
export type NewHolding = Omit<Holding, 'id' | 'createdAt' | 'soldDate' | 'soldPricePerItemCents'>

/** When and for how much something was sold. */
export interface SaleDetails {
  /** "YYYY-MM-DD" */
  soldDate: string
  /** What you got for ONE item, in whole cents. */
  soldPricePerItemCents: number
}

/** What the Sell form produces: the details, plus how many of the holding's items were sold. */
export interface NewSale extends SaleDetails {
  quantity: number
}

/** The stack's total value and total paid on one day, saved once per day. */
export interface StackSnapshot {
  /** "YYYY-MM-DD" (local date). */
  date: string
  valueCents: number
  costCents: number
}

/** One metal's spot price on one day, in USD per troy ounce. */
export interface DailyPrice {
  metal: Metal
  /** "YYYY-MM-DD" */
  date: string
  price: number
}
