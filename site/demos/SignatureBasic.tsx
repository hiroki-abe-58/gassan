import { useState, type ReactNode } from 'react';

import { Button, SignaturePad, signatureSvg, type SignatureStroke } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function SignatureBasic(): ReactNode {
  const t = useDemoText('signatureBasic');
  const [strokes, setStrokes] = useState<SignatureStroke[]>([]);
  const [saved, setSaved] = useState<string | null>(null);

  return (
    <div className="s-demo-sign">
      {/* t:label */}
      <SignaturePad label={t.label} value={strokes} onValueChange={setStrokes} />
      {/* t:save */}
      <Button variant="primary" aria-disabled={strokes.length === 0 ? true : undefined} onClick={() => setSaved(signatureSvg(strokes))}>
        {t.save}
      </Button>
      {saved === null ? null : (
        <p className="s-demo-note">
          {t.saved}
          <img className="s-demo-sign-paper" src={`data:image/svg+xml,${encodeURIComponent(saved)}`} alt={t.savedAlt} />
        </p>
      )}
    </div>
  );
}
