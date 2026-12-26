import type { ReactNode } from 'react';

import { Cascader, Modal } from '@genelab/gassan';

import type { PageProps } from '../../routes';
import CascaderCategory from '../../demos/CascaderCategory';
import cascaderCategorySource from '../../demos/CascaderCategory.tsx?raw';
import MultiSelectTeam from '../../demos/MultiSelectTeam';
import multiSelectTeamSource from '../../demos/MultiSelectTeam.tsx?raw';
import SelectForm from '../../demos/SelectForm';
import selectFormSource from '../../demos/SelectForm.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';
import { Specimens } from '../../ui/Specimens';

export function SelectPage({ rest }: PageProps): ReactNode {
  const { nav, select: t } = useT();
  const { items, samples } = t.gallery;
  const sizes = [
    { value: 'sm', label: samples.sizeS },
    { value: 'md', label: samples.sizeM },
    { value: 'lg', label: samples.sizeL },
  ];
  const cities = [
    { value: 'sapporo', label: samples.citySapporo },
    { value: 'tokyo', label: samples.cityTokyo },
    { value: 'nagoya', label: samples.cityNagoya },
    { value: 'osaka', label: samples.cityOsaka },
    { value: 'fukuoka', label: samples.cityFukuoka },
  ];
  const regions = [
    { value: 'east', label: samples.regionEast, children: cities.slice(0, 2) },
    { value: 'west', label: samples.regionWest, children: cities.slice(2) },
  ];
  return (
    <ComponentPage
      path="/components/select"
      rest={rest}
      title={nav.pages.select}
      lead={t.lead}
      ids={['I-11', 'I-12', 'I-38', 'I-47', 'I-02', 'C-12']}
      overview={() => (
        <>
          <Section id="gallery" title={t.gallery.title} intro={t.gallery.intro}>
            <Specimens
              caption={t.gallery.title}
              items={[
                { label: items.select, render: (id) => <Modal.Select aria-labelledby={id} options={sizes} defaultValue="md" /> },
                { label: items.placeholder, render: (id) => <Modal.Select aria-labelledby={id} options={sizes} /> },
                { label: items.combobox, render: (id) => <Modal.Combobox aria-labelledby={id} options={cities} /> },
                {
                  label: items.multi,
                  render: (id) => <Modal.MultiSelect aria-labelledby={id} options={cities} defaultValue={['tokyo', 'osaka']} />,
                },
                {
                  label: items.cascader,
                  render: (id) => <Cascader aria-labelledby={id} options={regions} defaultValue={['east', 'tokyo']} />,
                },
                {
                  label: items.invalid,
                  render: (id) => <Modal.Select aria-labelledby={id} aria-invalid options={sizes} />,
                },
                {
                  label: items.disabled,
                  render: (id) => <Modal.Select aria-labelledby={id} disabled options={sizes} defaultValue="sm" />,
                },
              ]}
            />
          </Section>

          <Section id="modal" title={t.modal.title} intro={t.modal.intro}>
            <Example title={t.modal.exampleTitle} description={t.modal.exampleDescription} code={selectFormSource} demo="selectForm">
              <SelectForm />
            </Example>
          </Section>

          <Section id="multi" title={t.multi.title} intro={t.multi.intro}>
            <Example title={t.multi.exampleTitle} description={t.multi.exampleDescription} code={multiSelectTeamSource} demo="multiSelectTeam">
              <MultiSelectTeam />
            </Example>
            <Prose>
              <Paras items={t.multi.body} />
            </Prose>
          </Section>

          <Section id="cascader" title={t.cascader.title} intro={t.cascader.intro}>
            <Example title={t.cascader.exampleTitle} description={t.cascader.exampleDescription} code={cascaderCategorySource} demo="cascaderCategory">
              <CascaderCategory />
            </Example>
            <Prose>
              <Paras items={t.cascader.body} />
            </Prose>
          </Section>

          <Section id="keys" title={t.keys.title}>
            <DataTable
              caption={t.keys.tableCaption}
              head={[t.keys.head.key, t.keys.head.select, t.keys.head.combobox]}
              rows={t.keys.rows.map((row) => [<kbd key="key">{row.key}</kbd>, row.select, row.combobox])}
            />
            <DataTable
              caption={t.multi.keysCaption}
              head={[t.multi.keysHead.key, t.multi.keysHead.action]}
              rows={t.multi.keys.map((row) => [<kbd key="key">{row.key}</kbd>, row.action])}
            />
            <DataTable
              caption={t.cascader.keysCaption}
              head={[t.multi.keysHead.key, t.multi.keysHead.action]}
              rows={t.cascader.keys.map((row) => [<kbd key="key">{row.key}</kbd>, row.action])}
            />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="ModalSelectProps" title="Modal.Select" />
          <ApiTable name="SelectOption" />
          <ApiTable name="ModalComboboxProps" title="Modal.Combobox" />
          <ApiTable name="ModalMultiSelectProps" title="Modal.MultiSelect" />
          <ApiTable name="CascaderProps" title="Cascader" />
          <ApiTable name="CascaderOption" />
          <ApiTable name="ControlAria" />
        </>
      )}
      a11y={() => <SpecTable ids={['I-01', 'I-02', 'I-11', 'I-12', 'I-38', 'I-47', 'C-12', 'K-04']} caption={t.a11yCaption} />}
    />
  );
}
