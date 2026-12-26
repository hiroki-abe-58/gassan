import { useState, type ReactNode } from 'react';

import { Barcode, Field, Input, Segmented, barcodeBars, type BarcodeFormat } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const SAMPLES: Record<BarcodeFormat, string> = { ean13: '4901234567894', ean8: '49012347', code128: 'ORDER-2026-0042' };
const FORMATS: readonly BarcodeFormat[] = ['ean13', 'ean8', 'code128'];

export default function BarcodeBasic(): ReactNode {
  const t = useDemoText('barcodeBasic');
  const [format, setFormat] = useState<BarcodeFormat>('ean13');
  const [value, setValue] = useState(SAMPLES.ean13);
  // t:invalid
  const valid = barcodeBars(value, format) !== null;
  const choose = (next: string): void => {
    const found = FORMATS.find((candidate) => candidate === next) ?? 'ean13';
    setFormat(found);
    setValue(SAMPLES[found]);
  };

  return (
    <div className="s-demo-wide">
      <Segmented aria-label={t.format} value={format} onValueChange={choose} options={FORMATS.map((each) => ({ value: each, label: t[each] }))} />
      <Field label={t.value} help={t.valueHelp}>
        {(control) => <Input {...control} name="code" autoComplete="off" value={value} onChange={(event) => setValue(event.target.value)} />}
      </Field>
      {/* t:label */}
      {valid ? <Barcode value={value} format={format} label={t.label} /> : null}
      <p className="s-demo-note" role="status">
        {valid ? '' : t.invalid}
      </p>
    </div>
  );
}
