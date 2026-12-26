import { useState, type ReactNode } from 'react';

import { Card, Poll } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const CLOSED_VOTES = [52, 31, 44, 68];

export default function PollBasic(): ReactNode {
  const t = useDemoText('pollBasic');
  const [votes, setVotes] = useState([42, 67, 18]);
  const [voted, setVoted] = useState<string[]>([]);
  // t:options
  const options = t.options.map((label, index) => ({ id: String(index), label, votes: votes[index] ?? 0 }));

  return (
    <div className="s-demo-wide">
      <Card title={t.title}>
        <Poll
          question={t.question}
          options={options}
          voted={voted}
          footer={t.remaining}
          // t:vote
          onVote={(ids) => {
            setVotes((current) => current.map((count, index) => (ids.includes(String(index)) ? count + 1 : count)));
            setVoted(ids);
          }}
        />
      </Card>
      <Card title={t.closedTitle}>
        {/* t:closed */}
        <Poll
          question={t.closedQuestion}
          options={t.closedOptions.map((label, index) => ({ id: String(index), label, votes: CLOSED_VOTES[index] ?? 0 }))}
          multiple
          voters={120}
          voted={['0', '3']}
          closed
        />
      </Card>
    </div>
  );
}
