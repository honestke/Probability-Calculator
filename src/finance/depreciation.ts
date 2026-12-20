/**
 * Depreciation matching Excel's SLN, SYD, DDB and DB functions, with full schedules.
 */

function assertAsset(cost: number, salvage: number, life: number): void {
  if (!(cost > 0)) throw new RangeError('Cost must be greater than 0');
  if (!(salvage >= 0) || salvage > cost)
    throw new RangeError('Salvage value must be between 0 and the cost');
  if (!(life >= 1) || !Number.isInteger(life))
    throw new RangeError('Useful life must be a whole number of at least 1');
}

function assertPeriod(per: number, life: number): void {
  if (!Number.isInteger(per) || per < 1 || per > life)
    throw new RangeError('Period must be a whole number within the life');
}

/** Excel SLN(cost, salvage, life). */
export function sln(cost: number, salvage: number, life: number): number {
  assertAsset(cost, salvage, life);
  return (cost - salvage) / life;
}

/** Excel SYD(cost, salvage, life, per). */
export function syd(cost: number, salvage: number, life: number, per: number): number {
  assertAsset(cost, salvage, life);
  assertPeriod(per, life);
  return ((cost - salvage) * (life - per + 1) * 2) / (life * (life + 1));
}

/** Excel DDB(cost, salvage, life, period, [factor]): never depreciates below salvage. */
export function ddb(cost: number, salvage: number, life: number, per: number, factor = 2): number {
  assertAsset(cost, salvage, life);
  assertPeriod(per, life);
  if (!(factor > 0)) throw new RangeError('Factor must be greater than 0');
  let book = cost;
  let dep = 0;
  for (let p = 1; p <= per; p++) {
    dep = Math.min(book * (factor / life), Math.max(0, book - salvage));
    book -= dep;
  }
  return dep;
}

/**
 * Excel DB(cost, salvage, life, period, [month]): fixed-declining balance with
 * the rate rounded to three decimals, as Excel does. `month` is the number of
 * months in the first year; a partial first year adds a final partial period.
 */
export function db(cost: number, salvage: number, life: number, per: number, month = 12): number {
  assertAsset(cost, salvage, life);
  if (!(month >= 1 && month <= 12))
    throw new RangeError('Months in the first year must be from 1 to 12');
  const last = month === 12 ? life : life + 1;
  if (!Number.isInteger(per) || per < 1 || per > last)
    throw new RangeError('Period must be a whole number within the life');
  const r = Math.round((1 - (salvage / cost) ** (1 / life)) * 1000) / 1000;
  let total = 0;
  let dep = 0;
  for (let p = 1; p <= per; p++) {
    if (p === 1) dep = (cost * r * month) / 12;
    else if (p === life + 1) dep = ((cost - total) * r * (12 - month)) / 12;
    else dep = (cost - total) * r;
    total += dep;
  }
  return dep;
}

export type DepreciationMethod = 'sln' | 'syd' | 'ddb' | 'db';

export interface DepreciationRow {
  period: number;
  depreciation: number;
  accumulated: number;
  bookValue: number;
}

export function depreciationSchedule(
  method: DepreciationMethod,
  cost: number,
  salvage: number,
  life: number,
): DepreciationRow[] {
  assertAsset(cost, salvage, life);
  const rows: DepreciationRow[] = [];
  let accumulated = 0;
  for (let p = 1; p <= life; p++) {
    const dep =
      method === 'sln'
        ? sln(cost, salvage, life)
        : method === 'syd'
          ? syd(cost, salvage, life, p)
          : method === 'ddb'
            ? ddb(cost, salvage, life, p)
            : db(cost, salvage, life, p);
    accumulated += dep;
    rows.push({ period: p, depreciation: dep, accumulated, bookValue: cost - accumulated });
  }
  return rows;
}
