import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import BarcodeBasic from '../../demos/BarcodeBasic';
import barcodeBasicSource from '../../demos/BarcodeBasic.tsx?raw';
import ImageCompareGrade from '../../demos/ImageCompareGrade';
import imageCompareGradeSource from '../../demos/ImageCompareGrade.tsx?raw';
import ImageViewerThumbs from '../../demos/ImageViewerThumbs';
import imageViewerThumbsSource from '../../demos/ImageViewerThumbs.tsx?raw';
import ImageZoomPhoto from '../../demos/ImageZoomPhoto';
import imageZoomPhotoSource from '../../demos/ImageZoomPhoto.tsx?raw';
import QrCodeBasic from '../../demos/QrCodeBasic';
import qrCodeBasicSource from '../../demos/QrCodeBasic.tsx?raw';
import SignatureBasic from '../../demos/SignatureBasic';
import signatureBasicSource from '../../demos/SignatureBasic.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-48', 'U-49', 'U-50', 'U-78', 'U-81', 'U-80'];

export function UiImagePage({ rest }: PageProps): ReactNode {
  const { nav, uiImage: t } = useT();
  return (
    <ComponentPage
      path="/ui/image"
      rest={rest}
      title={nav.pages.uiImage}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="zoom" title={t.zoom.title} intro={md(t.zoom.intro)}>
            <Example title={t.zoom.exampleTitle} description={t.zoom.exampleDescription} code={imageZoomPhotoSource} demo="imageZoomPhoto">
              <ImageZoomPhoto />
            </Example>
          </Section>

          <Section id="viewer" title={t.viewer.title} intro={md(t.viewer.intro)}>
            <Example title={t.viewer.exampleTitle} description={t.viewer.exampleDescription} code={imageViewerThumbsSource} demo="imageViewerThumbs">
              <ImageViewerThumbs />
            </Example>
          </Section>

          <Section id="compare" title={t.compare.title} intro={md(t.compare.intro)}>
            <Example title={t.compare.exampleTitle} description={t.compare.exampleDescription} code={imageCompareGradeSource} demo="imageCompareGrade">
              <ImageCompareGrade />
            </Example>
          </Section>

          <Section id="qr" title={t.qr.title} intro={md(t.qr.intro)}>
            <Example title={t.qr.exampleTitle} description={t.qr.exampleDescription} code={qrCodeBasicSource} demo="qrCodeBasic">
              <QrCodeBasic />
            </Example>
            <Prose>
              <Paras items={t.qr.notes} />
            </Prose>
            <CodeBlock lang="tsx" code={t.qr.code} />
          </Section>

          <Section id="barcode" title={t.barcode.title} intro={md(t.barcode.intro)}>
            <Example title={t.barcode.exampleTitle} description={t.barcode.exampleDescription} code={barcodeBasicSource} demo="barcodeBasic">
              <BarcodeBasic />
            </Example>
            <Prose>
              <Paras items={t.barcode.notes} />
            </Prose>
            <CodeBlock lang="tsx" code={t.barcode.code} />
          </Section>

          <Section id="signature" title={t.signature.title} intro={md(t.signature.intro)}>
            <Example title={t.signature.exampleTitle} description={t.signature.exampleDescription} code={signatureBasicSource} demo="signatureBasic">
              <SignatureBasic />
            </Example>
            <Prose>
              <Paras items={t.signature.notes} />
            </Prose>
            <CodeBlock lang="tsx" code={t.signature.code} />
          </Section>

          <Section id="keys" title={t.keys.title} intro={t.keys.intro}>
            <DataTable
              caption={t.keys.tableCaption}
              head={[t.keys.head.part, t.keys.head.key, t.keys.head.action]}
              rows={t.keys.rows.map((row) => [<code key="part">{row.part}</code>, <kbd key="key">{row.key}</kbd>, row.action])}
            />
          </Section>

          <Section id="behavior" title={t.behavior.title}>
            <Prose>
              <Paras items={t.behavior.body} />
            </Prose>
          </Section>

          <Section id="usage" title={t.codeCaption}>
            <CodeBlock lang="tsx" code={t.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="ImageZoomProps" title="ImageZoom" />
          <ApiTable name="ImageViewerProps" title="ImageViewer" />
          <ApiTable name="ViewerImage" />
          <ApiTable name="ImageCompareProps" title="ImageCompare" />
          <ApiTable name="CompareImage" />
          <ApiTable name="QrCodeProps" title="QrCode" />
          <ApiTable name="BarcodeProps" title="Barcode" />
          <ApiTable name="SignaturePadProps" title="SignaturePad" />
          <ApiTable name="SignatureSvgOptions" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
