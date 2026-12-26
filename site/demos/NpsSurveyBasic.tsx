import type { ReactNode } from 'react';

import { Card, NpsSurvey, toast } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function NpsSurveyBasic(): ReactNode {
  const t = useDemoText('npsSurveyBasic');

  return (
    <div className="s-demo-wide">
      <Card title={t.title}>
        <NpsSurvey
          // t:submit
          onSubmit={() => {
            toast(t.received);
          }}
        />
      </Card>
    </div>
  );
}
