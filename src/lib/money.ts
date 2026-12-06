const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export interface FormatINROptions {
  showZeroDecimals?: boolean;
}

/**
 * Formats integer paise into Indian Rupee currency display
 * (e.g. 10000 -> "₹100", 10050 -> "₹100.50", -10000 -> "-₹100").
 */
export function formatINR(paise: number, opts?: FormatINROptions): string {
  if (typeof paise !== "number" || !Number.isFinite(paise)) {
    throw new RangeError("paise must be a finite number");
  }

  const intPaise = Math.round(paise) || 0;
  const rupees = intPaise / 100;
  const showZeroDecimals = opts?.showZeroDecimals ?? false;
  const formatter =
    showZeroDecimals || intPaise % 100 !== 0
      ? inrDecimalFormatter
      : inrWholeFormatter;

  return formatter.format(rupees);
}

/**
 * Converts a rupee amount into integer paise using nearest-integer rounding.
 */
export function rupeesToPaise(rupees: number): number {
  if (typeof rupees !== "number" || !Number.isFinite(rupees)) {
    throw new RangeError("rupees must be a finite number");
  }

  return Math.round(rupees * 100) || 0;
}

/**
 * Converts integer paise into rupees.
 */
export function paiseToRupees(paise: number): number {
  if (typeof paise !== "number" || !Number.isFinite(paise)) {
    throw new RangeError("paise must be a finite number");
  }

  return paise / 100 || 0;
}

/**
 * Computes integer discount percentage (rounded down) when MRP exceeds selling price.
 */
export function discountPercent(mrpPaise: number, pricePaise: number): number {
  if (
    !Number.isFinite(mrpPaise) ||
    !Number.isFinite(pricePaise) ||
    mrpPaise <= 0 ||
    pricePaise >= mrpPaise
  ) {
    return 0;
  }
  if (pricePaise <= 0) {
    return 100;
  }

  return Math.floor(((mrpPaise - pricePaise) * 100) / mrpPaise);
}
