import { useId, useState, type ReactNode } from 'react';

import { Button, Countdown } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const HOUR = 3_600_000;
const HOLD = 10 * 60_000;

export default function CountdownBasic(): ReactNode {
  const t = useDemoText('countdownBasic');
  const holdId = useId();
  // t:to
  const [sale] = useState(() => Date.now() + 51 * HOUR);
  const [hold, setHold] = useState(() => Date.now() + HOLD);
  // t:complete
  const [expired, setExpired] = useState(false);
  const restart = (ms: number): void => {
    setHold(Date.now() + ms);
    setExpired(false);
  };

  return (
    <div className="s-demo-wide">
      <p className="s-demo-row">
        <span className="s-demo-note">{t.sale}</span>
      </p>
      <p className="s-demo-row">
        <Countdown to={sale} label={t.sale} />
      </p>
      {/* t:clock */}
      <p className="s-demo-row" id={holdId}>
        <span className="s-demo-note">{t.hold}</span>
        <Countdown variant="clock" largest="minute" to={hold} label={t.hold} done={t.holdDone} onComplete={() => setExpired(true)} />
      </p>
      <p className="s-demo-row">
        <Button variant="primary" size="sm" aria-disabled={expired} aria-describedby={expired ? holdId : undefined}>
          {t.confirm}
        </Button>
        <Button size="sm" onClick={() => restart(10_000)}>
          {t.shorten}
        </Button>
        <Button size="sm" onClick={() => restart(HOLD)}>
          {t.again}
        </Button>
      </p>
    </div>
  );
}
