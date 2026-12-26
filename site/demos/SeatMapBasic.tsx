import { useState, type ReactNode } from 'react';

import { SeatMap, type SeatMapRow } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const MAX = 4;
const TAKEN = new Set(['A-4', 'A-5', 'B-2', 'C-6', 'C-7', 'D-1', 'E-4', 'E-5']);
// t:rows
const ROWS: SeatMapRow[] = ['A', 'B', 'C', 'D', 'E'].map((row, index) => ({
  label: row,
  seats: [1, 2, null, 3, 4, 5, 6, null, 7, 8].map((number) => {
    if (number === null) return null;
    const id = `${row}-${String(number)}`;
    return { id, label: String(number), zone: index < 3 ? 'standard' : 'premium', taken: TAKEN.has(id) };
  }),
}));

export default function SeatMapBasic(): ReactNode {
  const t = useDemoText('seatMapBasic');
  const [seats, setSeats] = useState<string[]>(['B-5', 'B-6']);

  return (
    <div className="s-demo-wide">
      {/* t:zones */}
      <SeatMap
        label={t.label}
        front={t.front}
        rows={ROWS}
        zones={[
          { id: 'standard', label: t.standard },
          { id: 'premium', label: t.premium },
        ]}
        max={MAX}
        value={seats}
        onValueChange={setSeats}
      />
      {/* t:summary */}
      <p className="s-demo-note">{seats.length === 0 ? t.none : `${t.picked} ${seats.join(' ')} (${String(seats.length)} / ${String(MAX)})`}</p>
    </div>
  );
}
