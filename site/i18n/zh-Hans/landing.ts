import type ja from '../ja/landing';

export default {
  lead: '首屏、功能、案例和行动号召这几个区块，是介绍产品的页面（落地页）的部件。候补名单是在正式发布之前或邀请制期间，只收集邮箱地址的页面。它们都放在公开页面的外框（`SiteLayout`）里。',
  sections: {
    title: '落地页的区块',
    intro:
      '把 `HeroSection`、`FeatureSection`、`TestimonialSection`、`CtaSection` 在 `SiteLayout` 里从上到下排开。区块相邻时，之间的间距会自动留出。内容（文案、去向、图片）通过 props 传入。示例里的按钮连到其他示例（注册、价格、联系我们）。',
    code: `import { CtaSection, FeatureSection, HeroSection, SiteLayout, TestimonialSection } from '@genelab/gassan';

<SiteLayout current="/">
  <HeroSection
    variant="split"
    eyebrow="新功能：预约页面上线了"
    title="把团队的工作放在一个地方"
    description="在同一个界面处理客户、预约和账单。"
    primary={{ label: '免费开始', href: '/sign-up' }}
    secondary={{ label: '查看价格', href: '/pricing' }}
    note="无需信用卡"
    media={<img src="/screenshot.png" alt="客户列表界面" />}
  />
  <FeatureSection
    title="让每天的工作更轻松"
    features={[
      { icon: <UsersIcon />, title: '客户管理', description: '把联系方式和往来记录汇总在一起。', href: '/features/customers' },
      { icon: <CalendarIcon />, title: '预约', description: '从查看空档到确认，都在一个页面完成。' },
    ]}
  />
  <TestimonialSection
    title="客户的声音"
    logos={[{ name: 'Borealis', src: '/logos/borealis.svg' }]}
    testimonials={[
      {
        quote: '注册中途离开的人明显减少了。',
        name: '佐藤葵',
        role: '设计负责人，Borealis',
        link: { label: '阅读 Borealis 的案例', href: '/cases/borealis' },
      },
    ]}
  />
  <CtaSection
    title="先免费试用"
    description="5 分钟就能开始使用。"
    primary={{ label: '免费开始', href: '/sign-up' }}
    secondary={{ label: '咨询销售', href: '/contact' }}
  />
</SiteLayout>`,
  },
  soon: {
    title: '首屏里的候补名单',
    intro:
      '在发布前的页面上，可以用候补名单的表单（`WaitlistForm`）代替首屏的按钮。`HeroSection` 和 `CtaSection` 会把作为子元素传入的内容放在按钮下方、备注上方。在示例中，任何地址都可以登记。',
    code: `import { HeroSection, WaitlistForm } from '@genelab/gassan';

<HeroSection
  eyebrow="即将发布"
  title="不错过任何一个预约"
  description="发布准备就绪后，我们会按登记的先后顺序邀请你。"
  note="登记免费。除通知外，我们不会发送其他邮件。"
>
  <WaitlistForm
    count={waiting}
    onSubmit={async ({ email }) => {
      const result = await joinWaitlist(email);
      if (!result.ok) return { error: result.message };
      return { position: result.position };
    }}
  />
</HeroSection>`,
  },
  waitlist: {
    title: '候补名单',
    intro:
      '`WaitlistPage` 是只有标题、说明和登记表单的页面。登记成功后，表单会换成结果（通知的邮箱，以及已知时的排位）。在示例中，输入以“taken”开头的地址，可以看到登记失败时的样子。',
    code: `import { WaitlistPage } from '@genelab/gassan';

<WaitlistPage
  count={waiting}
  sender="no-reply@example.com"
  onSubmit={async ({ email }) => {
    const result = await joinWaitlist(email);
    if (!result.ok) return { error: result.message };
    return { position: result.position };
  }}
  done={<a href={shareUrl}>告诉朋友</a>}
/>`,
  },
  behavior: {
    title: '设计思路',
    body: [
      '区块是只接收内容并加以排列的部件。看到的顺序和阅读的顺序一致（短语 → 标题 → 说明 → 按钮 → 备注 → 图片），不用 CSS 调换顺序。',
      '强调按钮（primary）在一个区块里只有一个。按钮绘制为通往去向的链接（经过 `SiteProvider` 的 `linkComponent`）。',
      '首屏的标题就是页面的标题（`h1`）。页面另有标题时，设为 `headingLevel={2}`。功能、案例和行动号召区块，是以标题为名称的区块（`section`）。',
      '功能的标题比区块标题低一级。有详情页时，标题本身就是链接。如果按功能的数量重复“了解详情”，屏幕阅读器读到的就是一串同名的链接。',
      '功能的图标是装饰，不会被朗读。不要只靠图标传达含义（务必写上标题和说明）。',
      '客户的声音是 `figure`，话语是 `blockquote`，说话的人是 `figcaption`。头像是装饰（名字就显示在旁边）。通往案例的链接，要用“阅读 Borealis 的案例”这样能看出是哪个案例的文字。',
      '徽标是带名称的列表。图片的替代文字是公司名称。不传图片时，以文字显示名称。徽标图片的颜色（在深色模式下的显示）由传入方准备。',
      '布局由区块自身的宽度决定，而不是屏幕。`variant="split"` 的首屏在窄的地方，图片也会移到文字下方。功能按 1 列 → 2 列 → 传入的列数（`columns`）变化；客户的声音则由卡片的最小宽度决定列数。',
      '只有行动号召区块用底色包裹。声音的卡片只用 1px 的线和表面的颜色。',
      '候补名单只询问邮箱地址（以及对条款和隐私政策的同意）。登记成功后，把表单换成结果，并把焦点移到结果上。`onSubmit` 返回 `{ position }` 时显示排位，返回 `{ error }` 时显示原因。',
      '不提供会动的背景、自动切换的客户声音，以及数字递增的效果。',
    ],
  },
  a11yCaption: '落地页的区块与候补名单的行为',
  samples: {
    hero: {
      eyebrow: '新功能：预约页面上线了',
      title: '把团队的工作放在一个地方',
      description: '在同一个界面处理客户、预约和账单。输入更少，下一步该做什么始终看得见。',
      primary: '免费开始',
      secondary: '查看价格',
      note: '无需信用卡。14 天内可试用全部功能。',
    },
    features: {
      eyebrow: '功能',
      title: '让每天的工作更轻松',
      description: '常用的东西，做成不用犹豫的样子。',
      items: {
        customers: { title: '客户管理', description: '把联系方式和往来记录按人汇总。查找、筛选、导出都在同一张表里完成。' },
        booking: { title: '预约', description: '从查看空档到确认，都在一个页面完成。已约满的时段也不会消失，不容易按错。' },
        billing: { title: '价格与账单', description: '提前显示下次扣款的金额和日期。增加席位之前，就能知道费用会变多少。' },
        chat: { title: '聊天', description: '团队的对话就在工作旁边。可以从上次读到的地方接着读。' },
        files: { title: '文件', description: '用文件夹分类存放资料。能看到上传进度和失败的原因。' },
        audit: { title: '审计日志', description: '记录谁在什么时候做了什么。可按时间段和人员筛选，并导出为 CSV。' },
      },
    },
    voices: {
      eyebrow: '案例',
      title: '客户的声音',
      description: '从小团队到几百人的公司。',
      items: {
        sato: {
          quote: '注册中途离开的人明显减少了。没想到只是少问几项，变化会这么大。',
          name: '佐藤葵',
          role: '设计负责人，Borealis',
          link: '阅读 Borealis 的案例',
        },
        mori: {
          quote: '过去有一半的咨询是“接下来该做什么”。现在界面会先把它说出来。',
          name: '森阳斗',
          role: '客户支持，Lumina',
          link: '阅读 Lumina 的案例',
        },
        hayashi: {
          quote: '只用键盘就能用到最后，所以我们可以把同一个工具交给公司里的每个人。',
          name: '林美绪',
          role: '信息系统，Kanata',
          link: '阅读 Kanata 的案例',
        },
      },
    },
    cta: {
      title: '先免费试用',
      description: '5 分钟就能开始使用。团队人数增加，也只按实际使用的席位付费。',
      primary: '免费开始',
      secondary: '咨询销售',
      note: '14 天免费。中途停用也不会产生费用。',
    },
    soon: {
      eyebrow: '即将发布',
      title: '不错过任何一个预约',
      description: '从查看空档到确认，都在一个页面完成。发布准备就绪后，我们会按登记的先后顺序邀请你。',
      note: '登记免费。除通知外，我们不会发送其他邮件。',
      features: {
        title: '发布时可以使用的功能',
        items: {
          slots: { title: '时段', description: '已约满的时段也保留显示。空余数量用时段上方的一行文字说明。' },
          calendar: { title: '日历文件', description: '可以把已确认的预约加入自己的日历。' },
          reminder: { title: '提前一天提醒', description: '在预约的前一天通过邮件提醒。' },
        },
      },
    },
    waitlist: {
      taken: '这个地址已经登记过了。',
      share: '这个示例没有推荐页面',
      shareLink: '告诉朋友',
    },
  },
} satisfies typeof ja;
