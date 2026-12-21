// When the owner finishes a sale from the overview, the scanner's cart still holds the same items.
// The overview marks the sale done here, and the scanner empties its cart the next time it opens.
let saleCompleted = false;

export function markSaleCompleted() {
  saleCompleted = true;
}

/** True once after a sale was completed elsewhere; resets itself. */
export function consumeSaleCompleted(): boolean {
  const done = saleCompleted;
  saleCompleted = false;
  return done;
}