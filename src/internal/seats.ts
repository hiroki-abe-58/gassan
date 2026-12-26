/**
 * 座席の表（U-83）の計算。DOM を使わない。
 * 行は、席と空き（通路。null）の並び。位置は、行の番号と、その行の中の番号。
 */

export interface SeatPosition {
  row: number;
  column: number;
}

type SeatRows = readonly (readonly (object | null)[])[];

const seatColumns = (row: readonly (object | null)[] | undefined): number[] =>
  (row ?? []).flatMap((seat, column) => (seat === null ? [] : [column]));

/** いちばん近い席の列。同じ近さなら、手前（小さい列）。席が無ければ null。 */
const nearestColumn = (columns: readonly number[], column: number): number | null =>
  columns.reduce<number | null>((best, candidate) => (best === null || Math.abs(candidate - column) < Math.abs(best - column) ? candidate : best), null);

/** 表の初めの席。席が 1 つも無ければ null。 */
export function seatFirst(rows: SeatRows): SeatPosition | null {
  for (const [row, seats] of rows.entries()) {
    const column = seatColumns(seats)[0];
    if (column !== undefined) return { row, column };
  }
  return null;
}

/**
 * キーで移る先。空き（通路）と、席の無い行は飛ばす。移れなければ null。
 * 左右は同じ行の隣の席、上下は隣の行のいちばん近い列の席、Home / End は行の端、corner（Ctrl / ⌘）つきは表の端。
 */
export function seatMove(rows: SeatRows, from: SeatPosition, key: string, corner = false): SeatPosition | null {
  const here = seatColumns(rows[from.row]);
  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    const column = key === 'ArrowRight' ? here.find((candidate) => candidate > from.column) : here.filter((candidate) => candidate < from.column).at(-1);
    return column === undefined ? null : { row: from.row, column };
  }
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    const step = key === 'ArrowDown' ? 1 : -1;
    for (let row = from.row + step; row >= 0 && row < rows.length; row += step) {
      const column = nearestColumn(seatColumns(rows[row]), from.column);
      if (column !== null) return { row, column };
    }
    return null;
  }
  if (key === 'Home' || key === 'End') {
    if (!corner) {
      const column = key === 'Home' ? here[0] : here.at(-1);
      return column === undefined ? null : { row: from.row, column };
    }
    const order = key === 'Home' ? rows.map((_, row) => row) : rows.map((_, row) => rows.length - 1 - row);
    for (const row of order) {
      const columns = seatColumns(rows[row]);
      const column = key === 'Home' ? columns[0] : columns.at(-1);
      if (column !== undefined) return { row, column };
    }
  }
  return null;
}

/**
 * 席を押した後の、選んでいる席。上限で選べないときは null。
 * 選んでいる席は外す。上限が 1 のときは、選び替える。
 */
export function seatToggle(value: readonly string[], id: string, max?: number): string[] | null {
  if (value.includes(id)) return value.filter((selected) => selected !== id);
  if (max === 1) return [id];
  if (max !== undefined && value.length >= max) return null;
  return [...value, id];
}
