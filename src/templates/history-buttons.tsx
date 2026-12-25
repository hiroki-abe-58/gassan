import type { ReactNode } from 'react';

import { IconButton } from '../button';
import { REDO_ICON, UNDO_ICON, type UndoHistory } from '../internal/history';
import { PathIcon } from '../internal/icons';
import { useLabels } from '../labels';
import { Tooltip } from '../overlay';

type Direction = 'undo' | 'redo';

/** 「元に戻す」「やり直す」のボタン。戻す先が無い間は、押せない（Tab では止まる）。編集の画面の、見出しの横に置く。 */
export function HistoryButtons({ history, onStep }: { history: Pick<UndoHistory<object>, 'canUndo' | 'canRedo'>; onStep: (direction: Direction) => void }): ReactNode {
  const labels = useLabels();
  const button = (direction: Direction, name: string, icon: string, enabled: boolean): ReactNode => (
    <Tooltip content={name}>
      <IconButton label={name} aria-disabled={enabled ? undefined : true} onClick={() => onStep(direction)}>
        <PathIcon d={icon} />
      </IconButton>
    </Tooltip>
  );
  return (
    <>
      {button('undo', labels.richTextUndo, UNDO_ICON, history.canUndo)}
      {button('redo', labels.richTextRedo, REDO_ICON, history.canRedo)}
    </>
  );
}
