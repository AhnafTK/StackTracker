import {
  formatDate,
  formatGain,
  formatMoney,
  holdingValue,
  iconLabel,
  isSold,
  saleResult,
  weightInOunces,
  type Holding,
  type SpotPrices
} from '../holdings'

interface Props {
  holdings: Holding[]
  prices: SpotPrices | null
  onAddClick: () => void
  /** Clicking a row opens it for editing (deleting is done from there too). */
  onEdit: (holding: Holding) => void
  /** Clicking a sold row opens its sale. */
  onEditSale: (holding: Holding) => void
}

// The list of holdings: one row per holding with its value and profit/loss,
// then anything sold, with what it sold for and the profit made.
function HoldingsList({
  holdings,
  prices,
  onAddClick,
  onEdit,
  onEditSale
}: Props): React.JSX.Element {
  const owned = holdings.filter((h) => !isSold(h))
  // Most recent sale first.
  const sold = holdings
    .filter(isSold)
    .sort((a, b) => (b.soldDate ?? '').localeCompare(a.soldDate ?? ''))

  return (
    <section className="w-full">
      <div className="flex items-center justify-between pb-3">
        <h2 className="text-lg font-semibold">Holdings</h2>
        <button
          onClick={onAddClick}
          className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-semibold text-neutral-900 hover:bg-amber-200"
        >
          + Add holding
        </button>
      </div>

      {owned.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-800 px-5 py-10 text-center text-sm text-neutral-500">
          {sold.length === 0
            ? 'No holdings yet. Click "+ Add holding" to add your first coin or bar.'
            : 'Everything has been sold. Click "+ Add holding" when you buy again.'}
        </p>
      ) : (
        <ul className="divide-y divide-neutral-800/70">
          {owned.map((h) => (
            <li key={h.id}>
              <HoldingRow holding={h} prices={prices} onClick={() => onEdit(h)} />
            </li>
          ))}
        </ul>
      )}

      {sold.length > 0 && (
        <>
          <h2 className="pb-3 pt-8 text-lg font-semibold">Sold</h2>
          <ul className="divide-y divide-neutral-800/70">
            {sold.map((h) => (
              <li key={h.id}>
                <SoldRow holding={h} onClick={() => onEditSale(h)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function HoldingRow({
  holding: h,
  prices,
  onClick
}: {
  holding: Holding
  prices: SpotPrices | null
  onClick: () => void
}): React.JSX.Element {
  const value = prices ? holdingValue(h, prices) : null
  const cost = (h.pricePerItemCents * h.quantity) / 100

  // e.g. "2 × 1 oz gold coin · 0.9999 fine"
  const ounces = Number(weightInOunces(h).toFixed(4))
  const details = `${h.quantity} × ${ounces} oz ${h.metal} ${h.form} · ${h.purity} fine`

  return (
    <Row
      holding={h}
      label={`Edit ${h.name}`}
      details={details}
      amount={value}
      gain={value !== null ? value - cost : null}
      cost={cost}
      onClick={onClick}
    />
  )
}

function SoldRow({
  holding: h,
  onClick
}: {
  holding: Holding
  onClick: () => void
}): React.JSX.Element {
  const { proceedsCents, costCents, profitCents } = saleResult(h)
  return (
    <Row
      holding={h}
      label={`Edit sale of ${h.name}`}
      details={`${h.quantity} × ${formatMoney((h.soldPricePerItemCents ?? 0) / 100)} · sold ${formatDate(h.soldDate ?? '')}`}
      amount={proceedsCents / 100}
      gain={profitCents / 100}
      cost={costCents / 100}
      onClick={onClick}
    />
  )
}

/** The layout shared by owned and sold rows: icon, name, an amount and the profit/loss. */
function Row({
  holding: h,
  label,
  details,
  amount,
  gain,
  cost,
  onClick
}: {
  holding: Holding
  label: string
  details: string
  amount: number | null
  gain: number | null
  cost: number
  onClick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-lg px-3 py-3.5 text-left transition hover:bg-neutral-800/40"
    >
      <HoldingIcon holding={h} />

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-neutral-100">{h.name}</p>
        <p className="truncate text-sm text-neutral-500">{details}</p>
      </div>

      <div className="shrink-0 text-right tabular-nums">
        <p className="font-semibold text-neutral-100">
          {amount === null ? '—' : formatMoney(amount)}
        </p>
        {gain !== null && (
          <p className={`text-sm ${gain >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatGain(gain, cost)}
          </p>
        )}
      </div>

      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 shrink-0 text-neutral-600 transition group-hover:translate-x-0.5 group-hover:text-neutral-400"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 6l6 6-6 6" />
      </svg>
    </button>
  )
}

/** A gold or silver badge: round for coins and rounds, square for bars. */
function HoldingIcon({ holding: h }: { holding: Holding }): React.JSX.Element {
  const shape = h.form === 'bar' ? 'rounded-lg' : 'rounded-full'
  const colors =
    h.metal === 'gold'
      ? 'from-yellow-200 via-amber-300 to-amber-500 text-amber-950/80'
      : 'from-neutral-100 via-neutral-300 to-neutral-500 text-neutral-800'
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center bg-gradient-to-br text-[11px] font-bold shadow-inner ${shape} ${colors}`}
      aria-hidden="true"
    >
      {iconLabel(h)}
    </span>
  )
}

export default HoldingsList
