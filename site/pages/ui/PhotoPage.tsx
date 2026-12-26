import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import ImageAdjustBasic from '../../demos/ImageAdjustBasic';
import imageAdjustBasicSource from '../../demos/ImageAdjustBasic.tsx?raw';
import ImageFilterBasic from '../../demos/ImageFilterBasic';
import imageFilterBasicSource from '../../demos/ImageFilterBasic.tsx?raw';
import ImageHistogramBasic from '../../demos/ImageHistogramBasic';
import imageHistogramBasicSource from '../../demos/ImageHistogramBasic.tsx?raw';
import ImageCropperAvatar from '../../demos/ImageCropperAvatar';
import imageCropperAvatarSource from '../../demos/ImageCropperAvatar.tsx?raw';
import ImageCropperBasic from '../../demos/ImageCropperBasic';
import imageCropperBasicSource from '../../demos/ImageCropperBasic.tsx?raw';
import LayerPanelBasic from '../../demos/LayerPanelBasic';
import layerPanelBasicSource from '../../demos/LayerPanelBasic.tsx?raw';
import MaskPainterBasic from '../../demos/MaskPainterBasic';
import maskPainterBasicSource from '../../demos/MaskPainterBasic.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-60', 'U-61', 'U-62', 'U-63', 'U-64', 'U-65', 'U-66'];

export function UiPhotoPage({ rest }: PageProps): ReactNode {
  const { nav, uiPhoto: t } = useT();
  return (
    <ComponentPage
      path="/ui/photo"
      rest={rest}
      title={nav.pages.uiPhoto}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="cropper" title={t.cropper.title} intro={md(t.cropper.intro)}>
            <Example title={t.cropper.exampleTitle} description={t.cropper.exampleDescription} code={imageCropperBasicSource} demo="imageCropperBasic">
              <ImageCropperBasic />
            </Example>
          </Section>

          <Section id="avatar" title={t.avatar.title} intro={md(t.avatar.intro)}>
            <Example title={t.avatar.exampleTitle} description={t.avatar.exampleDescription} code={imageCropperAvatarSource} demo="imageCropperAvatar">
              <ImageCropperAvatar />
            </Example>
          </Section>

          <Section id="adjust" title={t.adjust.title} intro={md(t.adjust.intro)}>
            <Example title={t.adjust.exampleTitle} description={t.adjust.exampleDescription} code={imageAdjustBasicSource} demo="imageAdjustBasic">
              <ImageAdjustBasic />
            </Example>
          </Section>

          <Section id="filters" title={t.filters.title} intro={md(t.filters.intro)}>
            <Example title={t.filters.exampleTitle} description={t.filters.exampleDescription} code={imageFilterBasicSource} demo="imageFilterBasic">
              <ImageFilterBasic />
            </Example>
          </Section>

          <Section id="histogram" title={t.histogram.title} intro={md(t.histogram.intro)}>
            <Example title={t.histogram.exampleTitle} description={t.histogram.exampleDescription} code={imageHistogramBasicSource} demo="imageHistogramBasic">
              <ImageHistogramBasic />
            </Example>
          </Section>

          <Section id="layers" title={t.layers.title} intro={md(t.layers.intro)}>
            <Example title={t.layers.exampleTitle} description={t.layers.exampleDescription} code={layerPanelBasicSource} demo="layerPanelBasic">
              <LayerPanelBasic />
            </Example>
          </Section>

          <Section id="mask" title={t.mask.title} intro={md(t.mask.intro)}>
            <Example title={t.mask.exampleTitle} description={t.mask.exampleDescription} code={maskPainterBasicSource} demo="maskPainterBasic">
              <MaskPainterBasic />
            </Example>
          </Section>

          <Section id="render" title={t.render.title}>
            <Prose>
              <Paras items={t.render.body} />
            </Prose>
          </Section>

          <Section id="keys" title={t.keys.title} intro={t.keys.intro}>
            <DataTable
              caption={t.keys.tableCaption}
              head={[t.keys.head.part, t.keys.head.key, t.keys.head.action]}
              rows={t.keys.rows.map((row) => [row.part, <kbd key="key">{row.key}</kbd>, row.action])}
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
          <ApiTable name="ImageCropperProps" title="ImageCropper" />
          <ApiTable name="ImageCrop" />
          <ApiTable name="ImageAdjustPanelProps" title="ImageAdjustPanel" />
          <ApiTable name="ImageAdjustments" />
          <ApiTable name="ImageFilterPickerProps" title="ImageFilterPicker" />
          <ApiTable name="ImageFilter" />
          <ApiTable name="ImagePreviewProps" title="ImagePreview" />
          <ApiTable name="ImageHistogramProps" title="ImageHistogram" />
          <ApiTable name="ImageHistogramData" title="readImageHistogram" />
          <ApiTable name="RenderImageOptions" title="renderImage" />
          <ApiTable name="ImageEditOptions" />
          <ApiTable name="CropPixels" title="cropPixels" />
          <ApiTable name="LayerPanelProps" title="LayerPanel" />
          <ApiTable name="ImageLayer" />
          <ApiTable name="FlattenLayersOptions" title="flattenLayers" />
          <ApiTable name="FlattenLayer" />
          <ApiTable name="MaskPainterProps" title="MaskPainter" />
          <ApiTable name="MaskStroke" />
          <ApiTable name="RenderMaskOptions" title="renderMask" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
