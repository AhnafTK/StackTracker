import { useEffect, useState } from 'react'
import { StepButton } from './AddHoldingModal'
import {
  dollarsToCents,
  formatDate,
  formatGain,
  formatMoney,
  holdingValue,
  isSold,
  localDate,
  saleResult,
  type Holding,
  type NewSale,
  type SpotPrices
} from '../holdings'

interface Props {
  /** The holding being sold, or one already sold to correct its sale. */
  holding: Holding
  prices: SpotPrices | null
  /** Why the last save, undo or delete failed, if it did. */
  saveError: string | null
  onSave: (sale: NewSale) => void
  /** For a past sale: puts the items back in the stack. */
  onUndo: () => void
  /** For a past sale: deletes the items as if they were never owned. */
  onDelete: () => void
  /** For a past sale: opens the purchase details (name, weight, price paid…). */
  onEditPurchase: () => void
  onClose: () => void
}

// The Sell form: how many, for how much and when. Also used to correct a past
// sale, where the quantity is fixed (undo the sale to sell a different amount).
function SellModal({
  holding,
  prices,
  saveError,
  onSave,
  onUndo,
  onDelete,
  onEditPurchase,
  onClose
}: Props): React.JSX.Element {
  const alreadySold = isSold(holding)
  const [quantity, setQuantity] = useState(String(holding.quantity))
  const [pricePerItem, setPricePerItem] = useState(
    holding.soldPricePerItemCents === null || holding.soldPricePerItemCents === undefined
      ? ''
      : (holding.soldPricePerItemCents / 100).toFixed(2)
  )
  const [soldDate, setSoldDate] = useState(holding.soldDate || localDate())
  const [error, setError] = useState<string | null>(null)
  // Deleting takes two clicks: "Delete", then "Yes, delete".
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Close with the Escape key.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function changeQuantity(by: number): void {
    const current = Number.parseInt(quantity, 10) || 0
    setQuantity(String(Math.min(holding.quantity, Math.max(1, current + by))))
  }

  const quantityNum = Number(quantity)
  const priceNum = Number(pricePerItem)
  const quantityValid =
    Number.isInteger(quantityNum) && quantityNum >= 1 && quantityNum <= holding.quantity
  const priceValid = pricePerItem.trim() !== '' && priceNum >= 0

  // What one item is worth in metal today, as a guide for the price.
  const spotEach = prices ? holdingValue({ ...holding, quantity: 1 }, prices) : null
  const result =
    quantityValid && priceValid
      ? saleResult({
          pricePerItemCents: holding.pricePerItemCents,
          soldPricePerItemCents: dollarsToCents(priceNum),
          quantity: quantityNum
        })
      : null

  function submit(e: React.FormEvent): void {
    e.preventDefault() // stop the browser from reloading the page
    setError(null)

    if (!quantityValid)
      return setError(`Quantity must be a whole number from 1 to ${holding.quantity}.`)
    if (!priceValid) return setError('Enter the price you sold each one for.')
    if (!soldDate) return setError('Enter the date you sold it.')
    if (soldDate > localDate()) return setError('The sale date can’t be in the future.')
    if (holding.purchaseDate && soldDate < holding.purchaseDate)
      return setError(
        `The sale date can’t be before you bought it (${formatDate(holding.purchaseDate)}).`
      )

    onSave({
      quantity: quantityNum,
      soldDate,
      soldPricePerItemCents: dollarsToCents(priceNum)
    })
  }

  const boxClass =
    'w-full rounded-lg border border-neutral-800 bg-neutral-950/70 text-sm text-neutral-100 outline-none transition focus:border-amber-300/80 focus-within:border-amber-300/80'
  const labelClass = 'mb-2 block text-xs text-neutral-400'

  return (
    // The dark backdrop. Clicking it (outside the box) closes the modal.
    <div
      className="fixed inset-0 flex items-center justify-center overflow-y-auto bg-black/60 p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <form
        onSubmit={submit}
        noValidate
        className="w-full max-w-[35rem] rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl"
      >
        <h2 className="truncate text-lg font-semibold">
          {alreadySold ? `Sale of ${holding.name}` : `Sell ${holding.name}`}
        </h2>
        <p className="mb-5 mt-1 text-sm text-neutral-500">
          {holding.quantity} bought
          {holding.purchaseDate && ` ${formatDate(holding.purchaseDate)}`} for{' '}
          {formatMoney(holding.pricePerItemCents / 100)} each
          {alreadySold && (
            <>
              {' · '}
              <button
                type="button"
                onClick={onEditPurchase}
                className="text-neutral-300 underline underline-offset-2 hover:text-white"
              >
                Edit purchase
              </button>
            </>
          )}
        </p>

        <div className="flex flex-col gap-5">
          <div className={`grid gap-3 ${alreadySold ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {!alreadySold && (
              <div>
                <label className={labelClass} htmlFor="sale-quantity">
                  Quantity (of {holding.quantity})
                </label>
                <div className={`${boxClass} flex items-center gap-1 p-1.5`}>
                  <StepButton label="Decrease quantity" onClick={() => changeQuantity(-1)}>
                    −
                  </StepButton>
                  <input
                    id="sale-quantity"
                    className="w-full min-w-0 bg-transparent text-center outline-none"
                    inputMode="numeric"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                  <StepButton label="Increase quantity" onClick={() => changeQuantity(1)}>
                    +
                  </StepButton>
                </div>
              </div>
            )}
            <div>
              <label className={labelClass} htmlFor="sale-price">
                Sold for (each)
              </label>
              <div className={`${boxClass} flex items-center gap-1.5 px-3`}>
                <span className="text-neutral-100">$</span>
                <input
                  id="sale-price"
                  autoFocus
                  className="w-full min-w-0 bg-transparent py-2.5 outline-none"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={pricePerItem}
                  onChange={(e) => setPricePerItem(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className={labelClass} htmlFor="sale-date">
                Sale date
              </label>
              <input
                id="sale-date"
                type="date"
                min={holding.purchaseDate ?? undefined}
                max={localDate()}
                className={`${boxClass} px-3 py-2.5 [color-scheme:dark]`}
                value={soldDate}
                onChange={(e) => setSoldDate(e.target.value)}
              />
            </div>
          </div>

          {/* Live profit preview */}
          <div className="flex items-end justify-between rounded-xl bg-neutral-950/70 px-4 py-4">
            <div>
              <p className="text-sm text-neutral-400">Profit</p>
              <p
                className={`mt-1 text-2xl font-semibold tabular-nums ${
                  result === null
                    ? ''
                    : result.profitCents >= 0
                      ? 'text-emerald-400'
                      : 'text-red-400'
                }`}
              >
                {result === null
                  ? '—'
                  : formatGain(result.profitCents / 100, result.costCents / 100)}
              </p>
            </div>
            <div className="text-right text-sm tabular-nums text-neutral-400">
              {result !== null && <p>You got {formatMoney(result.proceedsCents / 100)}</p>}
              {!alreadySold && spotEach !== null && (
                <p className="mt-1 text-neutral-500">Spot today {formatMoney(spotEach)} each</p>
              )}
            </div>
          </div>

          {(error ?? saveError) && <p className="text-sm text-red-400">{error ?? saveError}</p>}
        </div>

        {confirmingDelete ? (
          // While confirming a delete, this replaces the normal buttons.
          <div className="mt-6 flex items-center gap-3 rounded-xl bg-red-500/10 px-4 py-3">
            <p className="mr-auto text-sm text-red-200">
              Delete this for good? It also leaves the chart’s past.
            </p>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white"
            >
              Keep it
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="shrink-0 whitespace-nowrap rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-400"
            >
              Yes, delete
            </button>
          </div>
        ) : (
          <div className="mt-6 flex items-center justify-end gap-3">
            {alreadySold && (
              <div className="mr-auto flex gap-1">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={onUndo}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white"
                >
                  Undo sale
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-amber-300 px-5 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-amber-200"
            >
              {alreadySold ? 'Save changes' : 'Record sale'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default SellModal
