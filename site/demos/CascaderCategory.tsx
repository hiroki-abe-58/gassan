import { useState, type ReactNode } from 'react';

import { Cascader, Modal, Phrase, type CascaderOption } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

export default function CascaderCategory(): ReactNode {
  const t = useDemoText('cascaderCategory');
  const [category, setCategory] = useState<string[]>([]);

  // t:options
  const options: CascaderOption[] = [
    {
      value: 'appliance',
      label: t.names.appliance,
      children: [
        {
          value: 'kitchen',
          label: t.names.kitchen,
          children: [
            { value: 'rice-cooker', label: t.names.riceCooker },
            { value: 'microwave', label: t.names.microwave },
            { value: 'kettle', label: t.names.kettle },
          ],
        },
        {
          value: 'cleaning',
          label: t.names.cleaning,
          children: [
            { value: 'vacuum', label: t.names.vacuum },
            { value: 'washer', label: t.names.washer },
          ],
        },
        {
          value: 'air',
          label: t.names.air,
          children: [
            { value: 'aircon', label: t.names.aircon },
            { value: 'purifier', label: t.names.purifier, disabled: true },
          ],
        },
      ],
    },
    {
      value: 'furniture',
      label: t.names.furniture,
      children: [
        { value: 'desk', label: t.names.desk },
        { value: 'chair', label: t.names.chair },
        { value: 'shelf', label: t.names.shelf },
      ],
    },
    { value: 'gift', label: t.names.gift },
  ];

  return (
    <div className="s-demo-wide">
      {/* t:value */}
      <Modal.Field label={t.label} help={t.help}>
        {(control) => <Cascader {...control} name="category" options={options} value={category} onValueChange={setCategory} placeholder={t.placeholder} />}
      </Modal.Field>
      <p className="s-demo-note" role="status">
        <Phrase>{category.length === 0 ? t.none : fmt(t.chosen, category.join(' > '))}</Phrase>
      </p>
    </div>
  );
}
