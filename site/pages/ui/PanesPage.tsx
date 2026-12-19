import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import BottomNavApp from '../../demos/BottomNavApp';
import bottomNavAppSource from '../../demos/BottomNavApp.tsx?raw';
import SplitWorkspace from '../../demos/SplitWorkspace';
import splitWorkspaceSource from '../../demos/SplitWorkspace.tsx?raw';
import ToolbarEditor from '../../demos/ToolbarEditor';
import toolbarEditorSource from '../../demos/ToolbarEditor.tsx?raw';
import VirtualOrders from '../../demos/VirtualOrders';
import virtualOrdersSource from '../../demos/VirtualOrders.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-36', 'U-37', 'U-38', 'U-39'];

export function UiPanesPage({ rest }: PageProps): ReactNode {
  const { nav, uiPanes: t } = useT();
  return (
    <ComponentPage
      path="/ui/panes"
      rest={rest}
      title={nav.pages.uiPanes}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="toolbar" title={t.toolbar.title} intro={t.toolbar.intro}>
            <Example title={t.toolbar.exampleTitle} description={t.toolbar.exampleDescription} code={toolbarEditorSource} demo="toolbarEditor">
              <ToolbarEditor />
            </Example>
            <DataTable caption={t.toolbar.keysCaption} head={[t.toolbar.head.key, t.toolbar.head.action]} rows={t.toolbar.rows.map((row) => [row.key, row.action])} />
            <Prose>
              <Paras items={t.toolbar.notes} />
            </Prose>
          </Section>

          <Section id="split" title={t.split.title} intro={t.split.intro}>
            <Example title={t.split.exampleTitle} description={t.split.exampleDescription} code={splitWorkspaceSource} demo="splitWorkspace">
              <SplitWorkspace />
            </Example>
            <DataTable caption={t.split.keysCaption} head={[t.split.head.key, t.split.head.action]} rows={t.split.rows.map((row) => [row.key, row.action])} />
            <Prose>
              <Paras items={t.split.notes} />
            </Prose>
          </Section>

          <Section id="bottom-nav" title={t.bottomNav.title} intro={t.bottomNav.intro}>
            <Example title={t.bottomNav.exampleTitle} description={t.bottomNav.exampleDescription} code={bottomNavAppSource} demo="bottomNavApp">
              <BottomNavApp />
            </Example>
            <Prose>
              <Paras items={t.bottomNav.notes} />
            </Prose>
          </Section>

          <Section id="virtual-list" title={t.virtualList.title} intro={t.virtualList.intro}>
            <Example title={t.virtualList.exampleTitle} description={t.virtualList.exampleDescription} code={virtualOrdersSource} demo="virtualOrders">
              <VirtualOrders />
            </Example>
            <Prose>
              <Paras items={t.virtualList.notes} />
            </Prose>
          </Section>

          <Section id="choose" title={t.choose.title}>
            <DataTable caption={t.choose.tableCaption} head={[t.choose.head.part, t.choose.head.when]} rows={t.choose.rows.map((row) => [row.part, row.when])} />
          </Section>

          <Section id="usage" title={t.codeCaption}>
            <CodeBlock lang="tsx" code={t.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="ToolbarProps" title="Toolbar" />
          <ApiTable name="ToolbarGroupProps" title="ToolbarGroup" />
          <ApiTable name="SplitPaneProps" title="SplitPane" />
          <ApiTable name="BottomNavProps" title="BottomNav" />
          <ApiTable name="BottomNavItem" />
          <ApiTable name="VirtualListProps" title="VirtualList" />
          <ApiTable name="VirtualListHandle" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
