# gassan

[English](./README.md) · [日本語](./README_ja.md) · **简体中文** · [繁體中文](./README_zh-Hant.md) · [한국어](./README_ko.md) · [ไทย](./README_th.md)

基于原生 `<dialog>`、面向 SaaS 的 React UI 库。

从模态框、表单部件、UI 部件、轻提示、命令面板，到登录、错误、价格页面，以及内含设置、成员、账单的应用外框，每一样都只需放一个组件。
焦点陷阱、Esc、背景 inert 化、top layer **一行都没有自己实现**，全部交给浏览器。
日语、中文、韩语的换行和无障碍，都写进了规范，并用测试验证。

- **模态框** — 五种类型。激活门控（不使用 `disabled`，做出“读到最后”“勾选之后”才能按下的按钮）。始终保持可访问名称（accessible name）完整的标题截断。8 种 `CloseReason`（拒绝关闭时必定给出理由）。按档位停靠的底部面板。不再写死 60% 的黑色、按意图划分的 4 级遮罩层（scrim）
- **表单部件** — 文本、密码、搜索、数值、验证码、复选框、单选、分段控件、评分、开关、标签组、滑块、下拉选择、组合框、带日本节假日和区间选择的日历、时间选择、标签、密码强度、文件。里面仍是原生元素，只重绘边框和标记，颜色跟随主题的强调色。列表和日历显示在 top layer，不会被模态框裁切。`Field` 还可以把标签放进输入框里，聚焦或输入后缩小并移到左上角（`labelPlacement="floating"`）
- **UI 部件** — 按钮、徽标、头像、进度、骨架屏、卡片、数值摘要、空状态、名称与值的列表、时间线、通知横幅、标签页、折叠面板、工具提示、弹出框、菜单、面包屑、分页、步骤条、页面标题栏、数据表格（排序、行选择、批量操作）、命令面板（⌘K）
- **轻提示** — 用计时条显示消失前的剩余时间。指针悬停或焦点位于其中时暂停，轻扫或手动都能关闭
- **页面模板** — 登录、创建账号、两步验证、重置密码、验证邮箱、退出登录、IANA 登记的全部 40 个 4xx / 5xx 与离线时的错误、维护、条款与隐私政策、常见问题、价格、联系我们、更新日志。以及应用外框，和其中的设置、成员、套餐与账单、初始设置、接受邀请页面
- **日语、中文、韩语的换行** — 无论按钮、标题、表格单元格还是图表摘要，文字都不会在词的中间换行。日语在文节边界处换行（是「プロフィールを｜編集」，而不是「プロフィールを編｜集」），中文在词的边界处换行，韩语只在空格处换行。泰语和英语交给浏览器处理，浏览器本来就能正确换行
- **动效与主题** — 可以从 4 个级别的动效中选择（始终遵从“减弱动态效果”的设置）。浅色与深色，以及任意主色。无论选择哪种颜色，文字与填充色都会被推导为满足 WCAG 对比度要求的颜色

**文档站点：<https://hiroki-abe-58.github.io/gassan/#/zh-Hans>**
— 以类似 Material Design 3 指南的形式，阅读设计理念（模态框存在的理由、四层模型、五种类型、无障碍）、
样式（遮罩层、颜色与对比度、主题、尺寸、换行、动效）、所有组件与表单部件的可运行示例与 API、页面模板，以及 393 项行为规范。
站点提供简体中文、[English](https://hiroki-abe-58.github.io/gassan/#/en)、[日本語](https://hiroki-abe-58.github.io/gassan/)、[繁體中文](https://hiroki-abe-58.github.io/gassan/#/zh-Hant)、[한국어](https://hiroki-abe-58.github.io/gassan/#/ko) 和 [ไทย](https://hiroki-abe-58.github.io/gassan/#/th) 版本（用顶栏的地球图标切换）。
站点还支持切换浅色 / 深色显示和主色。无论选择哪种颜色，文字与填充色都会被推导为满足 WCAG 对比度要求的颜色。
站点上的表格、数量和 API 说明全部在构建时从规范文档和类型定义生成，没有任何手写的数字。

完整设计见 [`modal.skill.md`](./modal.skill.md)（393 项行为表、决策矩阵、质量评分标准）。
使用 AI 编程时，请把这个文件放进上下文。

| 文档 | 内容 |
|---|---|
| [`docs/traceability.md`](./docs/traceability.md) | `modal.skill.md` 的 393 项行为分别由哪些测试、哪些 CSS 满足的对照表。由 `npm run check:trace` 机器校验 |
| [`docs/requirements-audit.md`](./docs/requirements-audit.md) | 拆解原始需求，逐行标明“已实现 / 通过组合实现 / 在路线图中”的审计表 |
| [`docs/control-recipes.md`](./docs/control-recipes.md) | 在模态框中放置 gassan 表单部件的最小示例，以及用其他库的组件补足 gassan 没有的部件时需要注意的地方 |
| [`docs/library-landscape.md`](./docs/library-landscape.md) | 原生 `<dialog>` / Base UI / React Aria / Radix 的比较（截至 2026-09-29，仅引用一手资料） |

规范（`modal.skill.md`）和 `docs/` 中的文件用日语撰写。
文档站点的说明文字已翻译为全部六种语言；引自规范的段落（行为的名称与要点、实现说明、API 说明）以日语原文显示。

---

## 安装

已发布到 npm：[`@genelab/gassan`](https://www.npmjs.com/package/@genelab/gassan)。

```bash
npm install @genelab/gassan
```

```tsx
import { Modal } from '@genelab/gassan';
import '@genelab/gassan/styles.css';
```

peer 依赖为 React 18.2 及以上（19 也可用）。产物已带有 `"use client"`，可在 Next.js App Router 中直接 import。

内置文案（读屏播报、按钮标签）默认是日语。
英文请用 `<GassanProvider labels={englishLabels}>` 包裹应用，两者都从包中导出。
其他语言请把自己的文案传给 `labels`（只覆盖部分条目也可以）。可以把文档站点的中文、韩语和泰语文案
（[`site/i18n/<lang>/`](https://github.com/hiroki-abe-58/gassan/tree/main/site/i18n) 下的 `gassan.ts`）作为起点。
日历的月份名称、星期和文件大小由 `labels.locale`（BCP 47，默认为 `ja-JP`）通过 `Intl` 生成。

---

## 最小示例

```tsx
function Example() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)}>打开</button>

      <Modal.Root kind="form" open={open} onOpenChange={setOpen}>
        <Modal.Header>
          <Modal.Controls end={<Modal.Close />} />
          <Modal.Title>编辑个人资料</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Modal.Field label="显示名称" required>
            {(control) => <Modal.Input {...control} />}
          </Modal.Field>
        </Modal.Body>

        <Modal.Footer>
          <Modal.Button variant="tertiary" closeOnClick="close-button">取消</Modal.Button>
          <Modal.Button variant="primary" onAction={save}>保存</Modal.Button>
        </Modal.Footer>
      </Modal.Root>
    </>
  );
}
```

**模态框要始终保持挂载。** 不要写成 `{open && <Modal.Root .../>}`。
条件挂载会让关闭动画从原理上无法绘制。

---

## 页面模板

在应用的根部放一个 `SiteProvider`（产品名称、标志、各个跳转地址、路由的链接组件），每个页面只需放一个组件。
模板的样式在 `templates.css` 中，在 `styles.css` 之后加载。

```tsx
import { SiteProvider, SignInPage } from '@genelab/gassan';
import '@genelab/gassan/styles.css';
import '@genelab/gassan/templates.css';

export function SignIn() {
  return (
    <SiteProvider name="Atlas" links={{ home: '/', signUp: '/signup', forgotPassword: '/forgot' }}>
      <SignInPage
        onSubmit={async ({ email, password }) => {
          const ok = await signIn(email, password);
          // 失败时显示默认的提示（不透露是哪一项错了）
          if (!ok) return { error: true };
        }}
      />
    </SiteProvider>
  );
}
```

登录之后，`AppShell` 提供左侧的导航栏、顶部栏，以及窄屏时的导航面板，其中的内容用 `SettingsPage`、`MembersPage`、`BillingPage`、`OnboardingPage`、`InviteAcceptPage`、`ChatPage`、`AssistantPage`、`MailboxPage`、`ApiKeysPage`、`AuditLogPage`、`NotificationSettingsPage`、`ResourceListPage`、`ResourceDetailPage`、`ResourceFormPage`、`DashboardPage`、`FileManagerPage`、`ImportPage` 填充。
只需传入数据和处理函数。处理函数返回 `{ error }` 时会播报这段文字，也不会重复提交。
日期和时间按 `SiteProvider` 的 `timeZone` 绘制。没有指定时按浏览者所在的时区绘制，在 hydration 完成之前按 UTC 绘制，因此服务端与浏览器的文字不会不一致。

---

## 五种类型

确定 `kind` 后，遮罩层、关闭方式和位置的默认值随之确定。如果同时符合多种类型，那其实是应该拆开的两个模态框。

| kind | 用途 | 遮罩层 | Esc | 点击背景 |
|---|---|---|:-:|:-:|
| `confirm` | 确认不可撤销的操作 | default | ○ | ○ |
| `form` | 输入 | default | ○ | **×** |
| `view` | 浏览、放大查看 | default | ○ | ○ |
| `consent` | 同意、必须确认的事项 | strong | **×** | **×** |
| `flow` | 多个步骤 | default | ○ | **×** |

即使设置为不可关闭，也不会默默忽略关闭操作。面板会抖动，并播报原因。

---

## 激活门控

这是 gassan 与其他库差别最大的部分。

```tsx
<Modal.Body readGate="read">
  {/* 很长的条款 */}
  <Modal.Consent gate="terms">我同意上述条款</Modal.Consent>
  <Modal.GateStatus />
</Modal.Body>

<Modal.Footer>
  <Modal.Button variant="primary" gate>同意并继续</Modal.Button>
</Modal.Footer>
```

**不使用 `disabled`。** 改用 `aria-disabled`。
`disabled` 的按钮无法获得焦点，用户也就失去了弄清“为什么按不了”的手段。
按下时，gassan 会播报原因，并把焦点移到卡住的位置。

**“已读完”的判定是逻辑或（OR）。**

1. 内容末尾的哨兵元素进入可视区域（鼠标、触摸）
2. 焦点到达内容末尾的标记（键盘、读屏软件）
3. 内容本来就不需要滚动

只看滚动位置来判定的话，用虚拟光标阅读的用户不会触发 scroll 事件，按钮将永远无法按下。

任意条件都可以用 `Modal.Gate` 注册。

```tsx
<Modal.Gate
  name="min-3"
  satisfied={selected.length >= 3}
  reason="请至少选择三项"
  focus={() => listRef.current?.focus()}
/>
```

**在注册完成之前，门控保持关闭。**

门控在子组件的 effect 中注册。服务端不会运行 effect，客户端在首次渲染时也还没有运行。
在这段时间里注册表是空的，但这意味着“还不知道”，而不是“没有条件”。
带 `gate` 的按钮在服务端输出的标记中也是 `aria-disabled="true"`，
挂载后再切换为实际的条件。如果一个门控都没有，那时就会变为可按。

| 写法 | 注册前 | 含义 |
|---|---|---|
| `gate` / `gate={true}` | 关闭 | 要检查的条件集合尚未确定 |
| `gate={['terms']}` | 关闭 | 未注册的名称按“未满足”处理 |
| `gate={[]}` | 打开 | 已确定没有任何条件，无需等待 |

服务端标记与客户端首次渲染一致，因此不会出现 hydration 不匹配。
原因文本可通过 `GassanProvider` 的 `unresolvedReason` 替换。

---

## 换行（日语、中文、韩语）

交给浏览器处理时，日语可以在任意两个字符之间换行，窄按钮就会显示成「プロフィールを編｜集」。
中文（「编辑个人资｜料」）和韩语（「프로필 편｜집」）也同样会在词的中间断开。
gassan 绝不在词的中间换行。标题、说明、按钮、输入框标签、表格单元格、图表摘要等组件渲染文字的地方全部适用。

| 语言 | 交给浏览器 | gassan |
|---|---|---|
| 日语 | 在任意两个字符之间换行 | 只在文节边界处换行：「プロフィールを｜編集」 |
| 中文（简体、繁体） | 在词的中间换行：「编辑个人资｜料」 | 只在词的边界处换行：「编辑个人｜资料」 |
| 韩语 | 在词的中间换行：「프로필 편｜집」 | 只在空格处换行：「프로필｜편집」 |
| 泰语、老挝语、高棉语、缅甸语 | 用词典查找词的边界（本来就正确） | 不做处理 |
| 英语等以空格分词的语言 | 在空格处换行（本来就正确） | 不做处理 |

这些规则是逐种语言在 Chrome 中把文字放进窄框、实测实际换行位置后确定的。
泰语等语言是有意不做处理的：对它们施加 `word-break: keep-all` 会压制浏览器自身基于词典的断行，反而导致在词的中间换行。

```tsx
// gassan 组件内部默认已启用。你自己的 UI 请使用 Phrase
const edit = (
  <button type="button">
    <Phrase>プロフィールを編集</Phrase>
  </button>
);

// 交还给浏览器处理（默认为 'phrase'）
const plain = <GassanProvider lineBreak="browser">{edit}</GassanProvider>;
```

- 语言由字符串中的字符决定：含假名即为日语，含谚文即为韩语，两者都不含而含汉字即为中文。即使漏写 `lang` 属性，结果也不会改变。
- 边界由 `Intl.Segmenter` 加字符类别规则确定（不增加依赖），并用 `<wbr aria-hidden="true">` 标记，文字设置 `word-break: keep-all`。比容器还长的文节仍会按字符换行，不会溢出。韩语不需要标记：仅靠 `keep-all` 就只会在空格处换行。
- 不向文本添加任何字符，因此可访问名称、复制的文本和搜索都不受影响。在 Chrome 中，普通的 `<wbr>` 会给可访问名称混入空格，所以加上了 `aria-hidden`。
- 服务端与客户端生成相同的标记。

---

## 组件

| 名称 | 作用 |
|---|---|
| `Modal.Root` | 第 1〜3 层：`<dialog>` / 遮罩层 / 面板 / 实时播报区域 |
| `Modal.Header` `Modal.Controls` | 头部，以及 1fr auto 1fr 的三个插槽 |
| `Modal.Back` `Modal.Close` `Modal.Indicator` | 返回 / 关闭 / 当前位置 |
| `Modal.Title` `Modal.Description` | 名称与说明（自动关联到 aria） |
| `Modal.Body` `Modal.Section` | 唯一的滚动区域及其小节 |
| `Modal.Footer` `Modal.Button` | 按钮层级、门控、防止重复提交 |
| `Modal.Gate` `Modal.Consent` `Modal.GateStatus` | 激活门控 |
| `Modal.Media` `Modal.Gallery` | 图片、视频、音频、轮播 |
| `Modal.Field` `Modal.Fieldset` | 为单个输入项和一组选项关联名称、帮助文字和错误信息 |
| `Modal.Input` `Modal.PasswordInput` `Modal.SearchInput` `Modal.Textarea` `Modal.NumberField` `Modal.CodeInput` | 文本输入 |
| `Modal.Checkbox` `Modal.CheckboxGroup` `Modal.RadioGroup` `Modal.Segmented` `Modal.Rating` `Modal.Switch` `Modal.Chips` | 选项 |
| `Modal.Slider` `Modal.RangeSlider` | 滑块（手柄和填充使用主题的颜色） |
| `Modal.Select` `Modal.Combobox` `Modal.DatePicker` | 把列表或日历显示在 top layer 的部件 |
| `Modal.FileDrop` | 文件放置区（拖放进来的文件也套用 `accept`） |
| `Modal.Table` `Modal.Alert` | 可横向滚动的表格、提交结果的汇总 |
| `Modal.Chart` | 用于你带来的图（任意库，或自己写的 SVG、canvas）的容器。关联名称（`label`）和趋势的文字替代（`summary`），并用 `<details>` 展开原始数据 |
| `Modal.Handle` | 底部面板（sheet）的拖动把手。有档位（detent）时是 `role="slider"` 的控件，没有时只是装饰性的抓取区域 |
| `ModalHost` `useModals` | 命令式 API（`await confirm()`） |
| `Modal.Calendar` `Modal.RangeCalendar` `Modal.DateRangePicker` `Modal.TimePicker` `Modal.ColorPicker` | 带日本节假日和区间选择的日历，以及按主题绘制的时间选择和颜色选择 |
| `Modal.TagInput` `Modal.PasswordStrength` | 标签（支持粘贴和输入法）与新密码的强度 |
| `Modal.NativeSelect` `Modal.EmailInput` `AddressFields` `NameFields` `BirthDateInput` `BankAccountFields` | 日本表单输入。在接收端统一全角与半角、连字符和假名（`Input` 的 `normalize` 以及 `toHalfWidth` 等函数），根据邮政编码填入地址，根据输入法转换前的读音填入注音假名。支持浏览器自动填充的原生 select、邮箱域名拼错时的建议、附带日本年号的出生日期，以及把邮储银行的记号与号码换算为转账信息的银行账户 |
| `Modal.MultiSelect` `Modal.DateTimePicker` `InlineEdit` `PaymentCardFields` | 第二批输入部件。把已选项以标签排列、选择后不关闭列表的多选框；把日期和时间合成一个值（`YYYY-MM-DDTHH:mm`）的输入框；以文字显示值、按下后就地变成输入框的编辑（Enter 保存，Esc 取消，保存失败时保留已输入的文字）；以及分隔卡号、识别卡品牌、支持浏览器银行卡自动填充的银行卡输入框（不向任何地方发送；`isCardNumber` 等函数也可用于服务器端校验） |
| `RichTextEditor` `RichTextContent` `sanitizeRichText` | 富文本。可以用加粗、标题、项目符号列表、引用、代码和链接来书写的输入框，值是只含固定元素的 HTML。粘贴的 HTML 先经过净化再放入，撤销由输入框自己记录。`RichTextContent` 不直接注入已保存的 HTML，而是把它绘制成 React 元素；`sanitizeRichText` 不使用 DOM，所以服务器也能在保存前做同样的检查 |
| `VideoPlayer` `AudioPlayer` | 视频与音频播放器。不使用浏览器自带的 controls：播放、播放位置、静音、音量、播放速度、字幕和全屏都用 gassan 的按钮、滑块和菜单来绘制，名称与按键（`k` / 空格、方向键、`m`、`f`，仅在焦点位于播放器内时生效）在任何浏览器和语言下都相同。控制栏始终显示在画面下方，不会叠在画面上再隐藏。播放位置的滑块会用文字读出位置（“1 分 23 秒，共 4 分 56 秒”）。不提供自动播放和循环 |
| `ImageZoom` `ImageViewer` `ImageCompare` | 可放大的图片、图片查看器和前后对比。放大只改变图片的大小，移动交给浏览器的滚动（手指、滚轮、按键、滚动条都照常可用）。可以用按钮、`+` / `-` / `0`、Ctrl（⌘）加滚轮、双指、双击来放大，无论哪种方式，指针下方的图片都不会移动。查看器是铺满窗口的模态框，用“上一个”“下一个”、方向键或手指来切换；只加载当前的一张和它两侧相邻的图片，打开之前不加载任何图片。前后对比的分隔线是叠在图片上的滑块，会用文字读出位置（“前 40%，后 60%”） |
| `Price` `RatingStars` `ProductCard` `ProductGrid` `RadioCards` | 用于销售界面的组件。价格（折扣不只靠删除线，还会用“现价”“原价”的文字来传达）、评分的星星（朗读为一句话）、商品卡片及其列表（把名称链接的可点击区域扩展到整张卡片，链接仍然只有一个）、卡片式选项（仍然是 radio，可以带说明、价格和色块） |
| `toast` `ToastHost` | 带剩余时间计时条的轻提示 |
| `Button` `ButtonLink` `IconButton` `CopyButton` `Badge` `Avatar` `AvatarGroup` `Kbd` `Divider` | 在页面上（模态框之外）使用的按钮和标记 |
| `Card` `Stat` `EmptyState` `DescriptionList` `Timeline` `Progress` `Spinner` `Skeleton` `Banner` | 容器、数值、进度与通知 |
| `Tabs` `Accordion` `Tooltip` `Popover` `Menu` `ContextMenu` `Breadcrumbs` `Pagination` `Steps` | 导航类部件，以及显示在触发元素旁边或右键点击位置的部件 |
| `PageHeader` `DataTable` `CommandPalette` | 页面标题栏、数据表格（排序、行选择、批量操作）、命令面板（⌘K） |
| `LineChart` `BarChart` `DonutChart` `Sparkline` `BarList` `Gauge` | 不依赖其他库、用 SVG 和 HTML 绘制的图表。可以用键盘遍历数据点并朗读数值，原始数据可展开为表格，颜色跟随主题 |
| `ScatterChart` `RadarChart` `Heatmap` `WaterfallChart` `ParetoChart` `FunnelChart` `FishboneDiagram` `GanttChart` | 分析用的图表：散点图与气泡图、雷达图、热力图（可用方向键逐格浏览的表格）、瀑布图、帕累托图、漏斗图、鱼骨图（因果图）和甘特图（标出周末、节假日和今天）。每个图都有名称和说明，并会朗读数值 |
| `Carousel` | 可以用手指滑动，也可以用上一个、下一个和圆点切换的轮播。自动播放时把停止按钮放在最前面，指针或焦点停留时暂停 |
| `ChatThread` `ChatComposer` `TypingIndicator` `ChatSuggestions` | 人与人之间的聊天以及与 AI 的对话。往上阅读时不移动位置，输入法组字中的 Enter 不会发送，边生成边显示的回答在写完后才朗读 |
| `Tour` | 逐个指出界面上的部件、按顺序介绍用法的导览。在遮罩层上开一个洞露出目标，把面板放在目标旁边，每换一步都会朗读。建立在模态框之上，所以打开期间页面停止响应，焦点只在导览内部循环 |
| `QrCode` | 把字符串（URL、身份验证器应用的设置、票券的编号等）当场生成二维码图片。没有依赖，内容不会发送到外部服务。支持版本 1〜40、4 个纠错等级。无论是深色还是强制颜色模式，颜色始终是白底黑色（反色的二维码，有的扫码器读不出来）。`qrMatrix` 返回深色模块的数组（想自己画到 canvas 或 PDF 时使用） |
| `Barcode` | 把编号或字符串当场生成一维条形码的图片（SVG）。用于商品编码（EAN / JAN）、订单编号、会员卡、票券。没有依赖。支持 EAN-13、EAN-8（JAN）和 Code 128。EAN 会补上或检查校验位。Code 128 会把连续的数字压缩，让图片变短。在条的下方，用文字显示同样的内容。无论是深色还是强制颜色模式，颜色始终是白底黑色。`barcodeBars` 返回条的排列（想自己绘制或检查值时使用） |
| `DiffView` | 逐行展示两个字符串的差异（确认条款或设置的变更、文档的变更历史、审计日志的变更前后）。没有依赖。新增的行和删除的行，用底色、符号（+ / −）和读屏播报的文字来表示，行内有变化的词也会加深。离变更较远的行会省略，可以用按钮全部显示。`diffLines` 返回行的数组（想自己绘制时使用） |
| `SignaturePad` | 在框内用手指、笔或鼠标描画来签名的区域（电子合同、签收签名、同意）。没有依赖。值是按相对于框的比例保存的线条数组，不依赖屏幕的大小。用键盘也能写（方向键和 Space）。可以一笔一笔地撤销、全部清除。`signatureSvg` 把线条变成一张 SVG 的字符串（在服务器上也能运行） |
| `Countdown` | 倒数距离结束时刻的剩余时间，每秒一次（促销的结束、预约时段的保留、重新发送之前的等待时间）。按单位分开的格子，或可以放在句子里的时钟形式（9:59）。即使剩余时间减少，格子的数量也不会变。不会每秒播报，只播报时间节点（剩余 10 分钟、1 分钟等）和结束。到 0 时调用 `onComplete`。在服务器上也能绘制，不会出现 hydration 不匹配 |
| `SeatMap` | 把电影院、剧场、交通工具的座位，按实际的排列展示出来供用户选择（过道、已售的座位、票价的分区、可选数量的上限）。用方向键移到相邻的座位，按 Space 选中。分区不只靠颜色，也会用文字和播报表示。较宽的座位表可以横向滚动 |
| `Poll` | 显示问题和选项，投票后同一个容器会切换为结果（单选或多选、已结束的投票）。投票之前不显示结果。每项结果用文字写出名称、票数和占比，横条画在文字下方。自己投的选项不只靠颜色，还会用标记和播报表示 |
| `TransferList` | 从大量项目中选出若干项，移到已选一侧。两个列表加中间的按钮（权限、表格中显示的列、发送对象）。每个列表只占一个 Tab 停靠点，按 Space 选中，按 Enter 或按钮移动。无法移动的项目留在原来一侧，值的顺序与 `items` 一致 |
| `Cascader` | 沿着层级（大类 → 中类 → 小类）逐级选择，最终选定一个末级选项。各层级按列排开。焦点始终留在按钮上，↑ ↓ 在列内移动，→ ← 进入和返回层级。值是从根开始的 `value` 数组，只有末级选项可以选定 |
| `CodeBlock` `TreeView` `NotificationCenter` `Checklist` | 带复制按钮的代码块、可用方向键和输入字符移动的树形视图、从铃铛打开的通知列表，以及完成一步后把焦点移到下一步的入门清单 |
| `ScrollArea` `PageScrollbar` | 自行绘制的滚动条，在各浏览器和操作系统中外观一致（滚动本身仍交给浏览器）。模态框正文、列表、聊天、表格等组件内部的滚动也使用同样的滚动条 |
| `Toolbar` `SplitPane` `BottomNav` `VirtualList` | 应用界面的基础：用方向键移动的工具栏，可拖动分隔线、用键盘调整或折叠的拆分窗格，手机上的底部导航，以及无论有几千条都只绘制可见行的列表 |
| `SortableList` `KanbanBoard` | 由用户决定顺序的界面：可通过拖动把手、把手的菜单或 Alt + 方向键调整顺序的列表，以及在各列之间移动卡片的看板。每次移动后都会播报新的位置 |
| `Scheduler` | 把日程排在日期与时间上的界面：可切换月、周、日、列表 4 种视图。日程可通过拖动、拖动下边缘调整时长，或 Alt + 方向键移动；可选择空闲时段，每次移动后都会播报新的日期与时间 |
| `FileBrowser` `UploadList` | 与文件有关的界面：把同一批文件和文件夹以表格或网格显示的文件列表（文件夹排在前面；点击名称打开，可选择，每项都有操作菜单；只在拖动文件期间叠加显示放置区），以及正在上传的文件列表（播报整体进度的摘要，显示每个文件的进度条，取消、重试、移除按钮的名称中带有文件名） |
| `parseCsv` `toCsv` `decodeCsv` `readCsvFile` | CSV 的读写。读取时能处理引号内的分隔符与换行，并自动识别分隔符（逗号、制表符、分号）和字符编码（UTF-8、Shift_JIS、UTF-16）；写出时加上 BOM 与 CRLF，并防止看起来像公式的单元格被电子表格软件当作公式执行 |
| `ChatWidget` | 网站右下角的聊天机器人。从圆形悬浮按钮打开非模态的小窗口，可展开为右侧面板；在手机宽度下变为全屏的底部面板 |
| `SiteProvider` `SignInPage` `SignUpPage` `TwoFactorPage` `ForgotPasswordPage` `ResetPasswordPage` `VerifyEmailPage` `SignOutPage` | 登录与账号相关的页面（`templates.css`） |
| `AuthDialog` `EmailFirstPage` `MagicLinkPage` `PhoneSignInPage` `QuickSignUpPage` `RegistrationWizardPage` `PasskeyPromptPage` `AccountChooserPage` `ReauthDialog` `GuestAccountCard` | 登录与注册入口的多种形式：从页头打开的对话框、先询问邮箱的登录、无需密码的邮件链接与短信验证码、只填邮箱的临时注册与边填边保存的分步正式注册、通行密钥、账号选择、重新验证与登录过期、游客购买后创建账号 |
| `RegistrationPresetPage` `REGISTRATION_PRESETS` `OccupationField` `PurposeField` `PepsField` `TaxResidencyField` `UsPersonField` `DeclarationField` `MyNumberField` `CompanyFields` `IdentityMethodField` `GuardianFields` `MarketingConsentField` | 按行业的正式注册。在只填邮箱的临时注册之后，按 15 个行业（银行、证券、加密资产、汇款、信用卡、网购、酒类、企业服务、回收、在线问诊、婚恋交友、招聘、租房、票务、手机）组织日本法律在交易前要求的步骤与字段，并以法律依据说明为何询问。未成年人的监护人同意、年龄下限与身份验证方式（随施行日期切换）也按行业设置。为 2026 年 10 月时的参考，并非法律意见 |
| `OrderReviewPage` `CookieConsent` `ExternalTransmissionList` `CancelSubscriptionPage` | 购买与同意：日本《特定商业交易法》第 12 条之 6 要求的订单最终确认页面（每个须显示的事项各占一个带标题的小节）；Cookie 与外部发送的同意横幅，“全部允许”与“仅允许必要项”分量相同，并可在窗口中按类别选择；《电气通信事业法》第 27 条之 12 要求公布的发送对象列表；以及按原因、挽留方案（仅一次）、确认的顺序进行、始终不隐藏出口的解约流程。为 2026 年 10 月时的参考，并非法律意见 |
| `ProductListPage` `ProductDetailPage` | 商品列表与商品详情。列表依次是筛选（窄屏时放在由“筛选”按钮打开的面板里）、件数、排序、商品列表和分页。详情包括图片（点击打开查看器）、选项、数量、库存、加入购物车、商品介绍、规格、评价和相关商品。商品的数据、筛选与排序的计算、购物车都留给应用自己处理 |
| `CartPage` `CheckoutPage` `OrderDetailPage` | 购买用的页面。购物车包括商品列表（数量、删除）、金额、优惠券和前往结算的按钮。结算页在一页内询问联系方式、收货地址（可由邮政编码查询，也可从已保存的地址中选择）、配送方式和支付方式，始终显示订单内容，然后进入最终确认（`OrderReviewPage`）。订单详情以与最终确认相同的形式显示订单号、状态、配送进度（步骤与物流跟踪）、商品和金额。购物车的内容、运费与折扣的计算、支付（页面不接收卡号）、订单的保存都留给应用自己处理 |
| `TimeSlots` `BookingPage` `BookingDetailPage` `toICalendar` | 预约用的组件和页面。时段是从固定的时间选项中选一个的 radio 组（值为 24 小时制的 `HH:mm`，显示方式遵循语言的习惯；已约满的时段不移除，保留为不可选）。预约页在一页内询问服务项目、服务人员、日期（日历）、时间（时段）和顾客信息，并始终显示预约内容。每次变更都会通知，由应用重新传入当天的时段。预约详情显示预约号、状态、日期和时间（附上时区名称）、地点、变更与取消的规定，并可获取日历文件（.ics）。`toICalendar` 返回其内容（RFC 5545）。可预约的时段、预约的保存、确认邮件、支付都留给应用自己处理 |
| `TableOfContents` `ArticleCard` `ArticleGrid` `ArticleListPage` `ArticlePage` `DocsPage` `richTextOutline` | 阅读用的组件和页面。目录是把指向页面内各个标题的链接排列起来的导航，用 `aria-current="location"` 标示当前正在阅读的章节，按下链接后把焦点移到标题上（正文在容器内滚动时也会跟踪）。文章卡片把图片、分类、标题、摘要、作者、发布日期和阅读时间归拢在一张卡片里，并把标题链接的可点击区域扩展到整张卡片。文章列表显示分类导航、置顶的一篇、卡片网格和分页。文章在行长易读的正文之外，附上目录、标签、作者介绍、上一篇与下一篇文章、相关文章。文档把侧边导航、正文和目录排在一起，面包屑和上一页、下一页根据导航的顺序生成，容器较窄时把导航收进侧边面板。`richTextOutline` 从富文本的正文中取出标题，以可以用作目录的形式返回。文章的数据、正文、分页、搜索都留给应用自己处理 |
| `ReactionButton` `Post` `CommentThread` `FeedPage` `PostDetailPage` `ProfilePage` | 社区用的部件与页面。带数字的切换按钮用于点赞、转发和收藏，用 `aria-pressed` 传达状态，并用颜色、图标的填充和数字的粗细表示按下的状态。帖子把作者、时间（“5分钟前”）、正文、图片，以及只有你传入的操作按钮合在一起。评论串把回复做成嵌套的列表，在回复框打开、发送、关闭的过程中交接焦点。动态不会擅自插入新帖子，后续内容用按钮加载。帖子详情显示帖子及其评论。在个人资料页，关注按钮用文字说明按下后会发生什么。帖子的数据、保存、通知都留给应用自己处理 |
| `HeroSection` `FeatureSection` `TestimonialSection` `CtaSection` `WaitlistForm` `WaitlistPage` | 落地页的区块与候补名单。首屏按阅读顺序放置短语、页面的 `h1`、说明、一个主要按钮、注记和图片，在宽的容器里图片会移到文字旁边。功能区块是列表，标题本身就是链接（不重复“了解更多”）。案例区块用 `figure` 和 `blockquote` 书写客户的话，并把标志做成以公司名称为替代文本的列表。只有行动号召区块有底色。候补名单只询问邮箱地址，登记成功后，表单会换成结果（如果返回了，还有排位）并接收焦点。没有会动的东西、自动切换的东西或向上跳的数字。文案、图片、登记的保存都留给应用自己处理 |
| `ArticleFeedback` `NpsSurvey` `HelpCenterPage` `TicketListPage` `TicketDetailPage` | 支持用的部件与页面。“有帮助吗”的提问是一个以问题为名称的分组，里面是“有”和“没有”；回答后会换成感谢的话并接收焦点（只有在回答“没有”之后，才可以显示去咨询的链接）。问卷是 0〜10 的 11 个单选按钮，一开始不选中任何一个，也不按分数上色。帮助中心由搜索、分类列表、热门文章和去咨询的引导组成。咨询列表不只用颜色，还用文字写出状态，并用标记提示未读的回复。详情页把往来内容做成 `article` 的列表，回复发送失败时保留写好的内容。“标记为已解决”和“重新打开咨询”是同一位置上会变化的一个按钮。回答与咨询的保存、统计都留给应用自己处理 |
| `ImageCropper` `renderImage` `cropPixels` | 图片的裁剪、旋转与翻转。拖动图片上的框来移动，用四角和四边的手柄改变大小。框和手柄都是按钮，也可以用方向键移动（按住 Shift 移动得更多）。作为不用拖动的操作方式，提供位置与大小的数值输入框。`aspect` 固定宽高比，`shape="round"` 显示为圆形。旋转每次 90 度。值是相对于旋转、翻转之后的图片的比例，所以不受图片像素数和屏幕上显示大小的影响。`renderImage` 用 Canvas 2D 把裁剪、旋转、翻转应用到像素上并返回 `Blob`，`cropPixels` 返回像素范围（在服务器上裁剪时使用）。没有增加依赖 |
| `ImageAdjustPanel` `ImageFilterPicker` `ImagePreview` `ImageHistogram` | 照片的色彩调整与滤镜。`ImageAdjustPanel` 是亮度、对比度、饱和度、色温、色调、褪色、怀旧的滑块（原生 range）。`ImageFilterPicker` 把正在编辑的图片套上各个滤镜后的缩略图排列出来（原生 radio。内置 7 个滤镜，也可以添加自己的滤镜）。`ImagePreview` 不重新生成像素，就地显示裁剪、旋转、翻转、调整和滤镜的效果。`ImageHistogram` 绘制亮度的分布，由 `readImageHistogram` 统计。调整只使用逐像素的一次式（颜色矩阵），屏幕（SVG 滤镜）和导出（`renderImage` 的 `adjustments` / `filter`）使用同一个矩阵，所以看到的就是导出的。没有增加依赖 |
| `LayerPanel` `MaskPainter` | 照片的图层与蒙版。`LayerPanel` 可以选择图层、切换显示、锁定、调整顺序（拖动、菜单或 Alt + 方向键）、就地更改名称、更改不透明度。值由使用方持有，每次更改时，都会告知更改后的数组以及更改了什么。`MaskPainter` 用画笔在图片上涂抹，标出范围（用于在生成式 AI 的重新绘制中决定要修改的地方）。提供画笔和橡皮擦、粗细、撤销、重做、全部清除，只用方向键和 Space / Enter 也能涂抹。值是按相对于图片的比例保存的笔画数组，所以与图片的像素数无关。叠加后的图片用 `flattenLayers` 导出，蒙版用 `renderMask` 导出（涂抹处为白色，其余为黑色；也可以选择反转或透明）。没有增加依赖（Canvas 2D） |
| `PhotoEditorPage` | 照片编辑页面。用标签页切换裁剪（旋转、翻转）、颜色调整和滤镜，应用到 1 张照片上。编辑以值（`PhotoEdits`）保存，只在保存时才生成像素，所以看到的图片就是保存的图片。自带撤销和重做：连续拖动同一个滑块或裁剪框的部分，一次撤销就能回去；选择比例会和因此改变的裁剪框一起撤销。“查看原来的颜色”在保留裁剪的情况下，与应用调整和滤镜之前的图片对比。保存时，把导出的图片（`Blob`）和编辑的值交给 `onSave`。如果返回 `error` 或图片无法导出，会在页面上方显示原因，并保留编辑 |
| `GenerationQueue` `ThumbnailGrid` | 生成式 AI 创作界面的部件。`GenerationQueue` 是把提交的生成任务逐行列出的队列。显示名称、补充说明、阶段（等待中、百分比、完成、失败）和进度条，并朗读整体摘要（“剩余 2 个，1 个失败”）。取消、重新生成、移除按钮的名称里带有该行的名称。部件本身不生成（内容和进度由使用方传入）。`ThumbnailGrid` 把图片排成网格。格子的数量由容器的宽度决定，说明和每张图片的操作放在图片下方。传入 `onOpen` 后，图片会变成可以按下的按钮。操作让图片消失时，焦点会移到同一位置的图片 |
| `GenerationStudioPage` | 图片生成页面。把提示词和设置（尺寸、张数、种子、不希望出现的内容）的表单、队列和结果列表合在一个页面里。页面本身不生成（不带 API）。按“生成”时把值交给 `onGenerate`，队列（`jobs`）和结果（`results`）由使用方传入。提示词为空时不会提交，而是回到输入框。提示词和设置在提交后仍然保留。按下结果图片，可以在查看器里放大查看。每张图片的操作通过 `resultActions` 传入 |
| `InpaintPage` | 重绘图片局部的页面（局部重绘）。在图片上涂抹范围，写下提示词，然后按“重绘”。页面本身不生成（不持有 API）。它把提示词和涂抹的范围交给 `onGenerate`，重绘后的图片（`result`）由使用方传入。没有涂抹范围，或（默认情况下）提示词为空时，不会提交。`result` 到来后，页面切换为前后对比，以及“使用这张图片”和“返回修改”。返回后，涂抹的范围和提示词仍然保留 |
| `VideoEditorPage` | 视频编辑页面。把预览、素材和字幕面板、时间轴、字幕编辑，用一个值（`VideoProject`：轨道和片段、字幕、标记）和撤销记录组织在一起。页面本身不合成视频。这个值是一张“用哪个素材、从哪里到哪里、在什么时候出现”的表，保存时交给 `onSave`（导出成视频由使用方完成）。可以移动、分割、添加、删除片段，在时间轴上移动字幕，添加并修改标记，以及撤销和重做。已知素材的片段不能拉长到素材之外。预览上会叠加正在编辑的字幕 |
| `AudioEditorPage` | 音频编辑页面。把时间轴、混音器、素材列表，用一个值（`AudioProject`：轨道和片段、每条轨道的音量、声像、静音、独奏、总音量、标记）和撤销记录组织在一起。页面本身不播放声音。这个值是一张“用哪个素材、从哪里到哪里、在什么时候、以多大的音量播放”的表，保存时交给 `onSave`（播放声音和导出由使用方完成）。播放位置（`currentTime`）、是否正在播放（`playing`）、电平表的音量大小（`levels`）由使用方传入。可以移动、分割、添加、删除片段，调节音量的平衡，添加并修改标记，以及撤销和重做。素材带有音频的峰值时，会在片段上画出波形 |
| `TwoFactorSetupPage` | 设置两步验证的页面（身份验证器应用）。把设置（`otpauth://` 的 URI）当场画成二维码，密钥不会发送到外部服务。为了无法扫码的人，同样的密钥也以文字显示，并提供在同一设备的应用中打开的链接。验证码通过后，显示备用验证码（可复制，也可保存为文件） |
| `InvoicePage` | 阅读一张账单的页面。列出编号和日期、收单方和开具方（登记号）、明细，以及各税率的计税金额和税额。页面不计算税额，而是原样写出开具方算好的数值。低税率在该行的税率旁用文字写明。传入的值可以满足日本合格发票（适格请求书）的记载事项 |
| `Waveform` `readAudioPeaks` | 音频的波形与选区。`Waveform` 把峰值（`peaks`，0 到 1 的数字数组）画成竖条，并在上面叠加播放位置和选区。传入 `onSeek` 后，整个波形成为播放位置的滑块；传入 `selection` 或 `onSelectionChange` 后，会出现选区的 2 个手柄（都可以用键盘移动，并朗读时间）。部件本身不播放音频，也不解码（位置和峰值由使用方传入）。`readAudioPeaks` 在浏览器里解码音频文件，返回峰值和时长 |
| `MediaTimeline` | 多轨道的时间线（视频与音频的编辑）。每条轨道（`tracks`）是一个列表，片段按时间顺序排列。传入什么，就能做什么：传入 `onSelect` 可以选中片段；传入 `onClipChange` 可以移动（拖动、移到别的轨道、Alt + 方向键），并用选中片段两端的手柄改变长度；传入 `onClipSplit` 可以在播放位置分割；传入 `onSeek` 后，刻度带成为播放位置的滑块。带有放大和缩小的按钮。同一条轨道上的片段不会重叠（会靠到最近的空位）。传入 `markers` 后，刻度带下方会出现标记行（传入 `onMarkerSelect` 后可以按下，传入 `onMarkerChange` 后可以移动，传入 `onMarkerAdd` 后可以在播放位置添加）。给片段加上音频的峰值（`peaks`）后，会在名称的下方绘制波形。部件不改写 `tracks` 和 `markers`，只通知结果（不播放，也不导出） |
| `Mixer` | 混音器。把通道（`channels`）横向排开，每个通道带音量（纵向推子）、声像、静音、独奏和电平表。只显示传入了值的操作（`pan`、`muted`、`solo`、`level`）。每次改动都通过 `onChannelsChange(next, { id, kind })` 通知。部件不保存值，也不发声。`mixerGain(channel, channels)` 返回考虑了静音与独奏之后的音量 |
| `LevelMeter` | 电平表（`role="meter"`）。把振幅（`level`，0～1）换算成 dB（-60～0），作为条的长度和朗读的值。1 及以上读作“削波”，并改变颜色。传入两个值时画左右两条。也可以纵向放置 |
| `CaptionEditor` | 字幕编辑。在列表里修改带时间的行（`cues`：开始、结束、正文）。时间栏以“1:23.4”的形式显示，在失去焦点或按 Enter 时读取，用 ↑↓ 移动一个步长。结束不晚于开始的行算作错误，与上一行重叠的行只给出提示。给 `currentTime` 所在的行加上标记，传入 `onSeek` 后显示“跳到此处”。每次改动都通过 `onCuesChange(next, { id, kind })` 通知。`parseCaptions(text)` 和 `formatCaptions(cues, format)` 读写 WebVTT 与 SRT |
| `ErrorPage` `MaintenancePage` `ServiceStatusPage` `DocumentPage` `FaqPage` `PricingPage` `ContactPage` `ChangelogPage` `SearchPage` | 错误、维护与公开页面 |
| `AppShell` `SettingsPage` `MembersPage` `BillingPage` `OnboardingPage` `InviteAcceptPage` `ChatPage` `AssistantPage` `MailboxPage` `ApiKeysPage` `AuditLogPage` `NotificationSettingsPage` `ResourceListPage` `ResourceDetailPage` `ResourceFormPage` `DashboardPage` `FileManagerPage` `ImportPage` | 应用外框及其中的页面 |
| `GassanProvider` | 替换界面文案（默认日语，随附 `englishLabels`），并切换换行方式（`lineBreak`） |
| `Phrase` `splitPhrases` | 让你自己的 UI 中的日语、中文和韩语文字也采用同样的换行方式（gassan 组件内部默认已启用） |

表单部件还有不带 `Modal` 的中性名称（`Field`、`Input`、`Select`、`Calendar` …），在页面上也能直接使用。
表单部件里面是原生元素，直接展开 `Modal.Field` 的 render prop 参数来接收。
选项组（单选、多选、评分、双手柄滑块）用 `Modal.Fieldset`（`fieldset` / `legend`）命名，而不是 `label`。
列表和日历通过 popover API 显示在 top layer，打开时按 Esc 只会关闭列表。
gassan 没有的部件（如可多选的组合框），同样把其他库的组件包起来即可。示例见 [`docs/control-recipes.md`](./docs/control-recipes.md)。

```tsx
<Modal.Field label="配送方式">
  {(control) => <Modal.Select {...control} value={shipping} onValueChange={setShipping} options={SHIPPING} />}
</Modal.Field>

<Modal.Fieldset label="价格区间">
  <Modal.RangeSlider value={price} onValueChange={setPrice} min={0} max={10000} step={500} showValue />
</Modal.Fieldset>
```

```tsx
<Modal.Chart
  label="月度销售额（万元）"
  summary="3 月最高，为 120 万元。4 月以后基本持平在 100 万元左右。"
  data={<Modal.Table label="原始数据"><table>{/* … */}</table></Modal.Table>}
>
  <MyBarChart />  {/* SVG / canvas / 任意库。默认 aria-hidden */}
</Modal.Chart>
```

```tsx
import { LineChart } from '@genelab/gassan';

<LineChart
  label="每月销售额"
  description="销售额在 3 月最高。"
  data={[
    { month: '1月', revenue: 1180, cost: 820 },
    { month: '2月', revenue: 1240, cost: 850 },
    { month: '3月', revenue: 1520, cost: 900 },
  ]}
  x="month"
  series={[
    { key: 'revenue', label: '销售额' },
    { key: 'cost', label: '费用' },
  ]}
  area
  table
/>
```

---

## `data-*` 的透传

所有组件都会把 `data-*` 原样传给宿主元素，可直接用作 E2E 测试的选择器。

```tsx
<Modal.Root data-testid="confirm" open={open} onOpenChange={setOpen}>
  <Modal.Footer>
    <Modal.Button variant="primary" data-testid="confirm-ok">OK</Modal.Button>
  </Modal.Footer>
</Modal.Root>
```

只有两类不会透传，而且都**不会被默默丢弃，开发时会给出警告**。

| 传入的内容 | 结果 | 应改用 |
|---|---|---|
| `data-kind` 等 gassan 内部使用的名称 | 被忽略（否则会破坏内部状态） | 换一个名称 |
| `aria-label` 等 `data-` 以外的带连字符的 prop | 被忽略 | 名称用 `label` 或 `Modal.Title`，说明用 `aria-describedby` |

TypeScript 不会对带连字符的 JSX 属性名做多余属性检查，
所以**这些都不会报类型错误。** 既然类型拦不住，运行时就不保持沉默。

---

## 底部面板与档位（detent）

`placement="sheet"` 会让面板从底部升起。传入 `detents` 后，面板会停在这些高度。

```tsx
<Modal.Root
  open={open}
  onOpenChange={setOpen}
  placement="sheet"
  swipeToDismiss
  detents={['peek', 'half', 'full']}
  defaultDetent="half"
  onDetentChange={(d) => console.log(d)}
>
  <Modal.Handle />
  <Modal.Header>
    <Modal.Title>路线</Modal.Title>
  </Modal.Header>
  <Modal.Body>{/* … */}</Modal.Body>
</Modal.Root>
```

有三条约定。

1. **快速向下轻扫不会关闭，而是下降一档。** 既然有档位，用户轻扫时的意图是“缩小一点”。
   只有在最低一档继续向下轻扫时才会关闭。
2. **把手不只能拖动。** 有档位时它是 `role="slider"`，
   方向键、Home / End 和点击都能切换档位。不让无法拖动的人失去操作途径。
3. **不指定档位时，高度和以前一样随内容而定。** 把手退化为装饰（`aria-hidden`）。
   不能操作的东西不会被当作控件读出来。

目标档位的判定被拆成了纯函数 `resolveDetents` / `snapToDetent`（可单独 import）。

---

## 命令式 API

```tsx
const modals = useModals();
const ok = await modals.confirm({ title: '确定要删除吗？', tone: 'danger' });
```

在应用根部放置一个 `<ModalHost />`。即使同时请求两个，也会一个接一个地显示。

---

## 浏览器要求

使用了 `<dialog>` `showModal()` `@starting-style` `transition-behavior: allow-discrete` `:has()` `@container`。
它们都已是 Baseline（`<dialog>` 自 2022 年起，其余自 2023〜2024 年起）。

只有退出动画用到的 CSS `overlay` 属性在 MDN 上是 **Limited availability（不属于 Baseline）**。
因此 gassan 带有 JS 回退方案：收到关闭请求后添加 `data-exiting`，在 dialog 仍处于打开状态时绘制退出状态，
等待 `--g-dur-out`（在 `prefers-reduced-motion` 下不等待）后再调用 `close()`。
`onExited`、内容重置、焦点恢复和解除滚动锁定，全部在 `close()` 之后进行。

`requestClose()` 是 Baseline 2025，`closedby` 是 Limited availability。两者都没有使用，
而是拦下 `cancel`，统一交给自己的 `requestClose(reason)` 处理（详见 [`docs/library-landscape.md`](./docs/library-landscape.md)）。

在较旧的环境中只会退化为“没有动画的模态框”，打开、关闭和无障碍都能保持。

---

## 开发

```bash
npm install
npm run dev              # examples/react 的演示（Vite），用于真机检查
npm run site:dev         # 在本地打开文档站点（http://localhost:5180）
npm run site:build       # 把站点输出到 site/dist（用 npm run site:preview 预览）
npm run verify           # typecheck → lint → test → trace → docs → build → dist / SSR / pack 检查
npm run check:consumer   # 实际安装 tarball，从外部验证（需要网络）
```

文档站点位于 `site/`。它在构建时读取规范、追踪表、验证报告和 `src` 中的类型定义，
组装出表格和 API 参考（`site/plugins/gassan-data.ts`）。
每个演示显示的代码就是正在运行的演示文件本身（`?raw`），示例与代码不会不一致。
推送到 `main` 后，GitHub Actions 会构建站点并发布到 GitHub Pages。

`examples/css-check.html` 可以直接在浏览器中打开。
它用于目视检查 jsdom 无法验证的部分：top layer、退出动画、遮罩层的浓度等。

哪些已经验证、哪些尚未验证，分别写在 [`VERIFICATION.md`](./VERIFICATION.md) 中。
**“测试是绿的”与“有保证”是两回事**，
因此只能在真实浏览器中确认的 18 个项目被单独列在该文件的第 3 节。

变更记录见 [`CHANGELOG.md`](./CHANGELOG.md)，到 v1.0 为止的发布计划见 [`ROADMAP.md`](./ROADMAP.md)。

---

## 许可证

MIT。全文见 [`LICENSE`](./LICENSE)。
