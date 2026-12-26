import { useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

import { useControllable } from './internal/controllable';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { seatFirst, seatMove, seatToggle, type SeatPosition } from './internal/seats';
import { useLabels } from './labels';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface SeatMapSeat {
  /** 席を見分ける値（value に入る）。表の中で重ならないこと。 */
  id: string;
  /** 席の番号（席の中に出す。「3」）。読み上げは、行の名前と合わせて「A 列 3 番」。 */
  label: string;
  /** 埋まっている席。見せるが、選べない。 */
  taken?: boolean;
  /** 区分（zones の id）。料金の違いなどを色で分ける。 */
  zone?: string;
}

export interface SeatMapRow {
  /** 行の名前（「A」）。行の手前に出す。 */
  label: string;
  /** 席を、手前から順に。null は空き（通路）。 */
  seats: readonly (SeatMapSeat | null)[];
}

export interface SeatMapZone {
  id: string;
  /** 区分の名前（凡例と読み上げに出す。「S 席 8,000 円」）。 */
  label: string;
  /** 色（CSS の色）。省くと、グラフの色を順に使う。 */
  color?: string;
}

export interface SeatMapProps extends DataAttributes {
  /** 表の名前（読み上げる。「座席」）。 */
  label: string;
  /** 行を、前から順に。 */
  rows: readonly SeatMapRow[];
  /** 選んでいる席の id。 */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (ids: string[]) => void;
  /** 選べる数の上限。1 のときは、ほかの席を押すと選び替える。2 以上のときは、上限で止めて知らせる。 */
  max?: number;
  /** 席の区分（料金など）。凡例に出し、席の色と読み上げに使う。 */
  zones?: readonly SeatMapZone[];
  /** 前にあるもの（「スクリーン」「ステージ」）。表の上に出す。 */
  front?: ReactNode;
  className?: string;
}

/** 区分の色。省いたら、グラフの色（8 色）を順に使う。 */
const zoneColor = (zone: SeatMapZone, index: number): string => zone.color ?? `var(--g-chart-${String((index % 8) + 1)})`;

/**
 * 座席の表（U-83）。映画館・ホール・乗り物の席を、並びのまま見せて選ぶ。
 * 席の格子（role="grid"）で、Tab で止まるのは 1 席だけ。矢印で隣の席へ（通路は飛ばす）、Home / End で行の端へ、
 * Ctrl + Home / End で表の端へ移り、Space か Enter で選ぶ・外す。埋まっている席にも移れる（埋まっていると読み上げる）。
 */
export function SeatMap({ label, rows, value, defaultValue, onValueChange, max, zones = [], front, className, ...rest }: SeatMapProps): ReactNode {
  const labels = useLabels();
  const [selected, setSelected] = useControllable<readonly string[]>(value, defaultValue ?? [], (next) => onValueChange?.([...next]));
  const cells = useRef(new Map<string, HTMLElement>());
  const [stop, setStop] = useState<SeatPosition | null>(null);
  const [focused, setFocused] = useState<SeatPosition | null>(null);
  const [hovered, setHovered] = useState<SeatPosition | null>(null);
  const [blocked, setBlocked] = useState(false);

  const grid = rows.map((row) => row.seats);
  const columns = Math.max(1, ...grid.map((seats) => seats.length));
  const seatAt = (position: SeatPosition | null): SeatMapSeat | null => (position ? (rows[position.row]?.seats[position.column] ?? null) : null);
  const isSelected = (seat: SeatMapSeat): boolean => seat.taken !== true && selected.includes(seat.id);
  const zoneOf = (seat: SeatMapSeat): { label: string; color: string } | null => {
    const index = zones.findIndex((zone) => zone.id === seat.zone);
    const zone = zones[index];
    return zone ? { label: zone.label, color: zoneColor(zone, index) } : null;
  };
  const nameOf = (row: SeatMapRow, seat: SeatMapSeat): string =>
    labels.seatMapSeat(row.label, seat.label, [zoneOf(seat)?.label, seat.taken ? labels.seatMapTaken : undefined].filter((note) => note !== undefined));

  // Tab で止まる席。最後に居た席、無ければ選んでいる初めの席、それも無ければ表の初めの席
  const firstSelected = (): SeatPosition | null => {
    for (const [row, seats] of grid.entries()) {
      const column = seats.findIndex((seat) => seat !== null && isSelected(seat));
      if (column >= 0) return { row, column };
    }
    return null;
  };
  const tab = seatAt(stop) ? stop : (firstSelected() ?? seatFirst(grid));

  const press = (seat: SeatMapSeat): void => {
    if (seat.taken) return;
    // 選んでいた席が埋まったら、選んでいるものとして扱わない。上限の数に数えず、知らせる値からも落とす
    // （利用者は、埋まった席を自分では外せない）。この表に無い id は残す（選んだ席を、いくつかの表で分けて持てる）
    const taken = new Set(grid.flatMap((seats) => seats.flatMap((entry) => (entry?.taken ? [entry.id] : []))));
    const next = seatToggle(selected.filter((id) => !taken.has(id)), seat.id, max);
    setBlocked(next === null);
    if (next !== null) setSelected(next);
  };
  const onKeyDown = (event: ReactKeyboardEvent, position: SeatPosition, seat: SeatMapSeat): void => {
    if (event.key === ' ' || event.key === 'Enter') {
      press(seat);
    } else if (event.altKey || (event.key.startsWith('Arrow') && (event.ctrlKey || event.metaKey))) {
      // Alt・Ctrl・⌘ を押しながらの矢印は、ブラウザの操作（戻る・進む）。奪わない
      return;
    } else if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      const next = seatMove(grid, position, event.key, event.ctrlKey || event.metaKey);
      const cell = next ? cells.current.get(`${String(next.row)}-${String(next.column)}`) : undefined;
      cell?.focus();
      // focus だけでは、少しでも見えている席は送られない。手前に残る行の名前の下に隠れないよう、席の scroll-margin まで見える所へ送る
      cell?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    } else {
      return;
    }
    event.preventDefault();
  };

  // 居た席が通路に変わると、同じ節が使い回されて blur が来ない。席でなくなった位置は、居ないものとして扱う
  const active = (seatAt(focused) ? focused : null) ?? hovered;
  const activeRow = active ? rows[active.row] : undefined;
  const activeSeat = seatAt(active);
  const notice = blocked && max !== undefined ? labels.seatMapMax(max) : '';
  const same = (a: SeatPosition | null, row: number, column: number): boolean => a?.row === row && a.column === column;

  return (
    <div {...domPassthrough(rest, 'SeatMap')} className={cx('g-seats', className)}>
      <div className="g-seats-scroll">
        <div className="g-seats-plan">
          {front === undefined ? null : <div className="g-seats-front">{front}</div>}
          <div
            role="grid"
            aria-label={label}
            aria-multiselectable={max === 1 ? undefined : true}
            className="g-seats-grid"
            style={{ '--g-seats-columns': columns } as CSSProperties}
            onPointerLeave={() => setHovered(null)}
          >
            {rows.map((row, r) => (
              <div key={`r-${String(r)}`} role="row" className="g-seats-row">
                <span className="g-seats-row-label" aria-hidden="true">
                  {row.label}
                </span>
                {Array.from({ length: columns }, (_, c) => {
                  const key = `${String(r)}-${String(c)}`;
                  const seat = row.seats[c] ?? null;
                  if (seat === null) return <span key={key} aria-hidden="true" />;
                  const zone = zoneOf(seat);
                  return (
                    <span
                      key={key}
                      ref={(node) => {
                        if (node) cells.current.set(key, node);
                        else cells.current.delete(key);
                      }}
                      role="gridcell"
                      tabIndex={same(tab, r, c) ? 0 : -1}
                      aria-label={nameOf(row, seat)}
                      aria-selected={seat.taken ? undefined : isSelected(seat)}
                      aria-disabled={seat.taken ? true : undefined}
                      className="g-seats-seat"
                      style={zone ? ({ '--g-seat-color': zone.color } as CSSProperties) : undefined}
                      data-active={same(active, r, c) ? '' : undefined}
                      onClick={() => press(seat)}
                      onKeyDown={(event) => onKeyDown(event, { row: r, column: c }, seat)}
                      onFocus={() => {
                        setFocused({ row: r, column: c });
                        setStop({ row: r, column: c });
                        setBlocked(false);
                      }}
                      onBlur={() => setFocused((current) => (same(current, r, c) ? null : current))}
                      onPointerEnter={() => setHovered({ row: r, column: c })}
                    >
                      {seat.label}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="g-seats-foot">
        <ul className="g-seats-legend">
          {zones.length === 0 ? (
            <li>
              <span className="g-seats-swatch" aria-hidden="true" />
              {labels.seatMapAvailable}
            </li>
          ) : (
            zones.map((zone, index) => (
              <li key={zone.id}>
                <span className="g-seats-swatch" aria-hidden="true" style={{ '--g-seat-color': zoneColor(zone, index) } as CSSProperties} />
                {zone.label}
              </li>
            ))
          )}
          <li>
            <span className="g-seats-swatch" data-state="selected" aria-hidden="true" />
            {labels.seatMapSelected}
          </li>
          <li>
            <span className="g-seats-swatch" data-state="taken" aria-hidden="true" />
            {labels.seatMapTaken}
          </li>
        </ul>
        {/* 指している席（色だけに頼らず、区分を字でも出す）。上限で選べなかったときは、その知らせ */}
        <span className="g-seats-readout" aria-hidden="true">
          {notice || (activeRow && activeSeat ? nameOf(activeRow, activeSeat) : '')}
        </span>
      </div>
      <span className="g-sr-only" role="status">
        {notice}
      </span>
    </div>
  );
}
