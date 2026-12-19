import { useId, useState, type ReactNode } from 'react';

import { Modal, RichTextContent, RichTextEditor } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function RichTextArticle(): ReactNode {
  const t = useDemoText('richTextArticle');
  const [body, setBody] = useState(t.initial);
  const previewId = useId();

  return (
    <div className="s-demo-wide">
      {/* t:value */}
      <Modal.Field label={t.body} help={t.help}>
        {(control) => <RichTextEditor {...control} name="body" value={body} onValueChange={setBody} placeholder={t.placeholder} />}
      </Modal.Field>
      <section className="s-rich-preview" aria-labelledby={previewId}>
        <p className="s-rich-caption" id={previewId}>
          {t.preview}
        </p>
        {/* t:content */}
        <RichTextContent html={body} />
      </section>
      <p className="s-rich-caption">{t.html}</p>
      <pre className="s-demo-log s-rich-html">{body}</pre>
    </div>
  );
}
