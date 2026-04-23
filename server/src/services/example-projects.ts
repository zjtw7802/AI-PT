/**
 * PPT 示例项目元数据库
 * 基于 ppt-master 15个示例项目提取，用于 AI-PPT-Gen 大纲推荐功能
 */

export interface ExampleProject {
  id: string
  name: string
  nameZh: string
  description: string
  /** 风格分类 */
  category: 'consulting' | 'general' | 'creative' | 'academic' | 'brand'
  /** 行业 */
  industry: string
  /** 目标受众 */
  targetAudience: string
  /** 总页数 */
  totalPages: number
  /** 建议时长（分钟） */
  suggestedDuration: number
  /** 配色方案 */
  colorScheme: {
    primary: string
    secondary: string
    accent: string
    background: string
    text: string
  }
  /** 字体 */
  fonts: { heading: string; body: string }
  /** 使用的布局模板ID */
  layoutTemplate: string
  /** 内容结构 */
  contentStructure: Array<{
    section: string
    sectionZh: string
    pages: number
    /** 该章节的内容要点 */
    outline: string[]
    /** 对应的叙事弧线阶段 */
    storyPhase?: 'opening' | 'background' | 'core' | 'tension' | 'vision' | 'closing'
  }>
  /** 关键词标签 */
  tags: string[]
}

/** 所有示例项目 */
export const EXAMPLE_PROJECTS: ExampleProject[] = [
  // 1. PPT Master 项目介绍（清新科技风）
  {
    id: 'demo-ppt-master-intro',
    name: 'PPT Master Project Introduction',
    nameZh: 'PPT Master 项目介绍',
    description: 'AI 驱动的多格式 SVG 内容生成系统介绍，清新科技风格，适合开源项目介绍和技术产品推广',
    category: 'general',
    industry: '互联网/AI工具',
    targetAudience: '开发者、AI工具使用者、技术爱好者',
    totalPages: 10,
    suggestedDuration: 15,
    colorScheme: {
      primary: '#6366F1',
      secondary: '#06B6D4',
      accent: '#10B981',
      background: '#FAFBFC',
      text: '#1F2937',
    },
    fonts: { heading: 'system-ui', body: 'system-ui' },
    layoutTemplate: 'modern-tech',
    contentStructure: [
      {
        section: 'Cover',
        sectionZh: '封面',
        pages: 1,
        outline: ['项目名称+渐变装饰', 'AI协作Tagline', 'GitHub地址', '特性标签'],
        storyPhase: 'opening',
      },
      {
        section: 'Problem & Solution',
        sectionZh: '问题与方案',
        pages: 2,
        outline: ['传统PPT耗时4-8小时', '70%用户缺乏设计能力', 'PPT Master实现10x效率提升', '4-8h→30min对比'],
        storyPhase: 'background',
      },
      {
        section: 'System Architecture',
        sectionZh: '系统架构',
        pages: 2,
        outline: ['四角色协作流程图', 'Strategist/Executor/Optimizer角色详解'],
        storyPhase: 'core',
      },
      {
        section: 'Core Features',
        sectionZh: '核心特性',
        pages: 2,
        outline: ['六大核心能力', '10+种画布格式', '工具生态与图标库'],
        storyPhase: 'core',
      },
      {
        section: 'Quick Start & CTA',
        sectionZh: '快速开始与行动号召',
        pages: 2,
        outline: ['三步快速开始', 'Star支持/完善文档/欢迎贡献'],
        storyPhase: 'closing',
      },
    ],
    tags: ['AI工具', '开源', '技术介绍', '效率工具', 'PPT生成', '科技风'],
  },

  // 2. Git 入门介绍（像素复古游戏风）
  {
    id: 'pixel-git-introduction',
    name: 'Git Introduction - Complete Beginner Guide',
    nameZh: 'Git 入门完全指南',
    description: '以像素复古游戏风格介绍Git版本控制，用游戏存档比喻让概念更易理解，适合技术培训和入门教学',
    category: 'general',
    industry: '软件开发/编程教育',
    targetAudience: '编程初学者、开发者、学生',
    totalPages: 10,
    suggestedDuration: 20,
    colorScheme: {
      primary: '#39FF14',
      secondary: '#FF2E97',
      accent: '#00D4FF',
      background: '#0D1117',
      text: '#E6EDF3',
    },
    fonts: { heading: 'Consolas, monospace', body: 'system-ui, sans-serif' },
    layoutTemplate: 'pixel-retro',
    contentStructure: [
      {
        section: 'Cover & Navigation',
        sectionZh: '封面与学习导航',
        pages: 2,
        outline: ['像素游戏控制台封面', 'PRESS START TO LEARN', '学习导航：关键/建议/可选内容分级'],
        storyPhase: 'opening',
      },
      {
        section: 'What is Git',
        sectionZh: 'Git是什么',
        pages: 2,
        outline: ['版本控制系统定义', '90%+开发者使用Git数据可视化', 'VCS功能：追踪变更/回退/协作'],
        storyPhase: 'background',
      },
      {
        section: 'Core Concepts',
        sectionZh: '核心概念',
        pages: 3,
        outline: ['游戏存档比喻横向流程', '版本地狱对比（论文v1/v2/final）', 'Git工作流可视化时间线'],
        storyPhase: 'core',
      },
      {
        section: 'History & Comparison',
        sectionZh: '历史与对比',
        pages: 2,
        outline: ['Git诞生史：Linus 2005年创建', 'Git名字的多种含义趣闻', 'Git≠GitHub对比表格'],
        storyPhase: 'background',
      },
      {
        section: 'Summary',
        sectionZh: '总结',
        pages: 1,
        outline: ['三大要点回顾', 'GAME SAVED ✓', 'READY TO START YOUR GIT JOURNEY?'],
        storyPhase: 'closing',
      },
    ],
    tags: ['Git', '版本控制', '编程入门', '技术教学', '像素风', '游戏化学习'],
  },

  // 3. 地山谦卦深度研究（易理玄学风）
  {
    id: 'yili-hexagram-qian',
    name: 'Hexagram 15: Qian (Humility) - Deep Research',
    nameZh: '地山谦卦综合深度研究报告',
    description: '以易理玄学风格深度研究《周易》第十五卦地山谦，融合象数理占与现代管理学、心理学，20页学术研究PPT',
    category: 'academic',
    industry: '哲学/国学/文化研究',
    targetAudience: '国学爱好者、管理学研究者、哲学学者',
    totalPages: 20,
    suggestedDuration: 40,
    colorScheme: {
      primary: '#B8860B',
      secondary: '#C94C4C',
      accent: '#2D5A5A',
      background: '#0D1117',
      text: '#E8E4DC',
    },
    fonts: { heading: 'PingFang SC, Microsoft YaHei', body: 'PingFang SC, Microsoft YaHei' },
    layoutTemplate: 'classical-chinese',
    contentStructure: [
      {
        section: 'Opening & Overview',
        sectionZh: '开篇与总览',
        pages: 3,
        outline: ['封面：谦卦符号☷☶', '研究架构目录（八大模块）', '谦卦总览：唯一全吉之卦'],
        storyPhase: 'opening',
      },
      {
        section: 'Symbol & Structure',
        sectionZh: '符号学溯源',
        pages: 2,
        outline: ['「谦」字语源解构（言+兼）', '地中有山：卦画物理图景', '内刚外柔的卦象分析'],
        storyPhase: 'background',
      },
      {
        section: 'Cosmic Laws',
        sectionZh: '宇宙法则',
        pages: 2,
        outline: ['天道亏盈而益谦（热力学）', '地道变盈而流谦（流体动力学）', '鬼神害盈而福谦', '人道恶盈而好谦（社会交换理论）'],
        storyPhase: 'core',
      },
      {
        section: 'Six Lines Analysis',
        sectionZh: '六爻动力学',
        pages: 6,
        outline: ['六爻总览：从谦谦到鸣谦', '初六：潜龙内省策略', '六二：声望共鸣', '九三：劳谦君子（唯一阳爻核心）', '六四六五：中上层谦德实践', '上六：功成身退'],
        storyPhase: 'core',
      },
      {
        section: 'Hexagram Relations',
        sectionZh: '卦际关系',
        pages: 2,
        outline: ['综卦豫：内谦外豫', '错卦履：礼与德', '互卦解：化解困境'],
        storyPhase: 'tension',
      },
      {
        section: 'Modern Applications',
        sectionZh: '现代应用',
        pages: 3,
        outline: ['第五级领导力与劳谦映射', '达克效应与认知纠偏', '品牌"鸣谦"策略', '真谦与伪谦辨析'],
        storyPhase: 'vision',
      },
      {
        section: 'Conclusion',
        sectionZh: '结论',
        pages: 2,
        outline: ['通往有终的算法四大洞见', '君子有终·谦卦之道'],
        storyPhase: 'closing',
      },
    ],
    tags: ['周易', '易经', '谦卦', '国学', '管理哲学', '领导力', '玄学', '学术研究'],
  },

  // 4. 金刚经第一品研究（禅意学术风）
  {
    id: 'zen-diamond-sutra-study',
    name: 'Diamond Sutra Chapter 1 - Academic Study',
    nameZh: '《金刚经》第一品"法会因由分"研究',
    description: '禅意学术风格深度解析《金刚经》第一品，从日常行为发现般若智慧，融合学术分析与禅宗诠释，15页',
    category: 'academic',
    industry: '佛学/文化研究/哲学',
    targetAudience: '佛学研究者、禅宗爱好者、文化学者',
    totalPages: 15,
    suggestedDuration: 30,
    colorScheme: {
      primary: '#2E4A62',
      secondary: '#C9A962',
      accent: '#5D8C6A',
      background: '#F9F6F1',
      text: '#1E293B',
    },
    fonts: { heading: 'PingFang SC, Microsoft YaHei', body: 'PingFang SC, Microsoft YaHei' },
    layoutTemplate: 'zen-academic',
    contentStructure: [
      {
        section: 'Introduction',
        sectionZh: '引言',
        pages: 2,
        outline: ['《金刚经》作为大乘佛教基石', '空/无我/无相三核心', '第一品研究焦点与意义'],
        storyPhase: 'opening',
      },
      {
        section: 'Narrative Foundation',
        sectionZh: '叙事基础',
        pages: 3,
        outline: ['舍卫城祇园精舍历史背景', '佛陀日常行为序列分析', '乞食行走的深层教法意涵'],
        storyPhase: 'background',
      },
      {
        section: 'Prelude Meaning',
        sectionZh: '序幕意义',
        pages: 2,
        outline: ['法会因由的三层叙事功能', '道在平常：般若智慧的前语言呈现', '非二元智慧示范'],
        storyPhase: 'core',
      },
      {
        section: 'Multiple Perspectives',
        sectionZh: '多元解读',
        pages: 3,
        outline: ['六种汉译本比较（鸠摩罗什为主）', '印度/中国/禅宗注疏流变', '慧能与第一品禅意'],
        storyPhase: 'core',
      },
      {
        section: 'Conclusion',
        sectionZh: '结论',
        pages: 3,
        outline: ['研究发现概要四维度', '平凡生活即是道场', '般若之旅的起点：洗净双足安然坐下'],
        storyPhase: 'closing',
      },
    ],
    tags: ['金刚经', '佛学', '禅宗', '般若', '学术研究', '注疏', '中国佛教', '文化研究'],
  },

  // 5. Google年度工作汇报（谷歌品牌风）
  {
    id: 'google-annual-report',
    name: 'Google 2025 Annual Work Report',
    nameZh: 'Google 2025年度工作汇报',
    description: 'Google品牌色系高端咨询风格年度工作汇报，数据驱动展示三大核心项目成果，适合大厂员工述职',
    category: 'brand',
    industry: '互联网/云计算',
    targetAudience: '技术团队负责人、HR、高管',
    totalPages: 10,
    suggestedDuration: 20,
    colorScheme: {
      primary: '#4285F4',
      secondary: '#34A853',
      accent: '#FBBC04',
      background: '#FFFFFF',
      text: '#1A237E',
    },
    fonts: { heading: 'Google Sans, system-ui', body: 'system-ui' },
    layoutTemplate: 'google-brand',
    contentStructure: [
      {
        section: 'Cover',
        sectionZh: '封面',
        pages: 1,
        outline: ['姓名职级日期', 'Google Cloud Platform背景'],
        storyPhase: 'opening',
      },
      {
        section: 'Year in Review',
        sectionZh: '年度概览',
        pages: 1,
        outline: ['5个KPI卡片：3项目/42%成本降低/99.99%可用性/15+分享/8人指导'],
        storyPhase: 'background',
      },
      {
        section: 'Core Projects',
        sectionZh: '核心项目',
        pages: 3,
        outline: ['三大项目总览卡片', '智能资源调度系统详解（$28M节省）', '跨区域同步优化+自动化故障恢复'],
        storyPhase: 'core',
      },
      {
        section: 'Growth & Impact',
        sectionZh: '成长与影响',
        pages: 3,
        outline: ['技术成长四象限', '团队协作与影响力', '影响力数据看板6项KPI'],
        storyPhase: 'vision',
      },
      {
        section: 'Future Plans & Thanks',
        sectionZh: '未来规划与致谢',
        pages: 2,
        outline: ['2026年三大方向规划', '感谢词'],
        storyPhase: 'closing',
      },
    ],
    tags: ['年度汇报', '述职', 'Google', '云计算', '技术团队', '数据驱动', '绩效展示'],
  },

  // 6. Debug六步法（通用灵活+代码科技风）
  {
    id: 'general-debug-six-steps',
    name: 'Debug Six Steps - Expert Methodology',
    nameZh: 'Debug 六步法：高手都做对哪些事',
    description: '深色GitHub科技风格，系统化Debug方法论培训，适合技术团队内部分享，10页精炼内容',
    category: 'general',
    industry: '软件开发',
    targetAudience: '程序员、开发者、技术团队成员',
    totalPages: 10,
    suggestedDuration: 20,
    colorScheme: {
      primary: '#58a6ff',
      secondary: '#7ee787',
      accent: '#f0883e',
      background: '#0d1117',
      text: '#e6edf3',
    },
    fonts: { heading: 'SF Pro Display, system-ui', body: 'SF Pro Text, system-ui' },
    layoutTemplate: 'dark-tech',
    contentStructure: [
      {
        section: 'Cover & Concept',
        sectionZh: '封面与核心理念',
        pages: 2,
        outline: ['代码符号背景封面', '系统化Debug vs 瞎猜乱试对比'],
        storyPhase: 'opening',
      },
      {
        section: 'Six Steps',
        sectionZh: '六个步骤',
        pages: 6,
        outline: [
          '步骤1：厘清流程合理性（暂停思考）',
          '步骤2：厘清Bug在流程中的位置',
          '步骤3：排除法缩小范围（二分法）',
          '步骤4：验证假设（控制变量）',
          '步骤5：确认修正结果与副作用',
          '步骤6：全面测试与记录',
        ],
        storyPhase: 'core',
      },
      {
        section: 'Summary & Close',
        sectionZh: '总结与结尾',
        pages: 2,
        outline: ['Debug本质：先理解→再定位→后验证', '从修补匠到掌控系统的开发者'],
        storyPhase: 'closing',
      },
    ],
    tags: ['Debug', '编程', '软件开发', '技术培训', '方法论', '问题解决', '代码风'],
  },

  // 7. 重庆大学论文格式标准（通用学术风）
  {
    id: 'academic-cqu-thesis-format',
    name: 'Chongqing University Thesis Format Standards',
    nameZh: '重庆大学硕士论文撰写格式标准',
    description: '学术规范风格，系统讲解重庆大学博士/硕士学位论文撰写格式，11页实用参考，适合研究生培训',
    category: 'academic',
    industry: '学术教育',
    targetAudience: '研究生、博士生、学术写作者',
    totalPages: 11,
    suggestedDuration: 25,
    colorScheme: {
      primary: '#1A5F9E',
      secondary: '#E07C24',
      accent: '#38A169',
      background: '#F7F9FC',
      text: '#2D3748',
    },
    fonts: { heading: 'Microsoft YaHei, PingFang SC', body: 'Microsoft YaHei, PingFang SC' },
    layoutTemplate: 'academic-standard',
    contentStructure: [
      {
        section: 'Cover & Overview',
        sectionZh: '封面与结构概览',
        pages: 2,
        outline: ['封面：格式标准主题', '论文五大组成部分总览（前置/主体/参考/附录/致谢）'],
        storyPhase: 'opening',
      },
      {
        section: 'Front Matter',
        sectionZh: '前置部分',
        pages: 2,
        outline: ['封面/题名页/摘要/目次等8项内容', '中英文摘要字数规范（硕600-800字/博1200-1500字）'],
        storyPhase: 'core',
      },
      {
        section: 'Main Body & Figures',
        sectionZh: '主体与图表公式',
        pages: 2,
        outline: ['引言/正文/结论三部分规范', '图（编号2.1格式）/表（三线表）/公式格式要求'],
        storyPhase: 'core',
      },
      {
        section: 'References & Appendix',
        sectionZh: '参考文献与附录',
        pages: 2,
        outline: ['四种著录格式（顺序编码/著者年/APA/MLA）', '硕≥20篇博≥80篇', '附录类型与致谢规范'],
        storyPhase: 'core',
      },
      {
        section: 'Format & Checklist',
        sectionZh: '排版与检查清单',
        pages: 3,
        outline: ['A4页面参数（上30/下25/左右25mm）', '字体行距规范（小四宋体固定20磅）', '提交前自检10条要点'],
        storyPhase: 'closing',
      },
    ],
    tags: ['论文格式', '学术规范', '研究生', '重庆大学', '论文写作', '学位论文', '学术'],
  },

  // 8. 三大AI编程神器横向对比（通用灵活+科技）
  {
    id: 'general-ai-tools-comparison',
    name: 'AI Programming Tools Comparison: OpenSpec vs ZCF vs Spec Kit',
    nameZh: '三大AI编程神器横向对比',
    description: '科技蓝系通用灵活风格，多维度横向对比三大AI编程工具，含决策树和效率数据，适合技术社群分享',
    category: 'general',
    industry: 'AI工具/软件开发',
    targetAudience: '开发者、技术爱好者、AI编程工具用户',
    totalPages: 11,
    suggestedDuration: 22,
    colorScheme: {
      primary: '#2563EB',
      secondary: '#F97316',
      accent: '#10B981',
      background: '#F8FAFC',
      text: '#1E293B',
    },
    fonts: { heading: 'system-ui', body: 'system-ui' },
    layoutTemplate: 'general-flexible',
    contentStructure: [
      {
        section: 'Cover & Positioning',
        sectionZh: '封面与核心定位',
        pages: 2,
        outline: ['三工具封面', '三工具一句话核心定位对比'],
        storyPhase: 'opening',
      },
      {
        section: 'Tool Details',
        sectionZh: '工具详解',
        pages: 3,
        outline: ['Spec Kit详解（0→1新项目神器）', 'OpenSpec详解（存量项目专家）', 'ZCF详解（环境配置利器）'],
        storyPhase: 'background',
      },
      {
        section: 'Comparison & Strategy',
        sectionZh: '对比与策略',
        pages: 4,
        outline: ['核心区别5维度对比表', '效率对比数据', '组合使用三种策略', '选型决策树'],
        storyPhase: 'core',
      },
      {
        section: 'Summary',
        sectionZh: '总结',
        pages: 2,
        outline: ['完整7维度对照表', '三句话总结与建议'],
        storyPhase: 'closing',
      },
    ],
    tags: ['AI工具', '编程工具', '横向对比', '技术分享', '开发效率', 'Spec', '工具选型'],
  },

  // 9. 心理治疗中的依恋（顶级咨询风）
  {
    id: 'consulting-attachment-therapy',
    name: 'Attachment in Psychotherapy: From Nurturing to Healing',
    nameZh: '心理治疗中的依恋：从养育到治愈',
    description: '顶级咨询风格32页深度课程PPT，系统讲解依恋理论四大奠基者及临床实践，温暖专业的心理学培训材料',
    category: 'consulting',
    industry: '心理咨询/医疗健康',
    targetAudience: '心理治疗师、心理咨询师、心理学学生',
    totalPages: 32,
    suggestedDuration: 90,
    colorScheme: {
      primary: '#2E5C8E',
      secondary: '#3D8B7A',
      accent: '#E07843',
      background: '#F8FAFC',
      text: '#1E293B',
    },
    fonts: { heading: 'PingFang SC, Microsoft YaHei', body: 'PingFang SC, Microsoft YaHei' },
    layoutTemplate: 'consulting-warm',
    contentStructure: [
      {
        section: 'Theory Foundation',
        sectionZh: '理论基石',
        pages: 12,
        outline: [
          '依恋研究三大核心发现',
          '治疗关系作为发展熔炉',
          '非言语体验与未经思考的已知',
          'Bowlby依恋行为系统',
          'Ainsworth陌生情境四类型',
          'Mary Main成人依恋访谈AAI',
          'Fonagy心智化与反思功能',
        ],
        storyPhase: 'background',
      },
      {
        section: 'Self Dimensions',
        sectionZh: '自我的多重维度',
        pages: 6,
        outline: ['自我体验四领域：躯体/情绪/表征/反思', '依恋的神经生物学', '四种依恋模式2×2矩阵'],
        storyPhase: 'core',
      },
      {
        section: 'Clinical Applications',
        sectionZh: '临床应用',
        pages: 9,
        outline: [
          '情感调节与依恋策略',
          '治疗中的互为主体性',
          '构建安全基地评估方法',
          '冷漠型患者：从孤立到亲密',
          '迷恋型患者：为自己腾出空间',
          '未解决型患者：治愈创伤',
        ],
        storyPhase: 'core',
      },
      {
        section: 'Non-verbal & Integration',
        sectionZh: '非言语与整合',
        pages: 4,
        outline: ['被唤起/活现/具身化三通道', '容纳之窗与四种身体干预', '心智化与觉察双螺旋', '治疗师作为安全基地'],
        storyPhase: 'vision',
      },
      {
        section: 'Closing',
        sectionZh: '结语',
        pages: 1,
        outline: ['依恋关系是发展的熔炉也是治愈的容器'],
        storyPhase: 'closing',
      },
    ],
    tags: ['依恋理论', '心理治疗', '心智化', 'Bowlby', 'Fonagy', '心理咨询', '培训课件', '创伤'],
  },

  // 10. 构建有效AI代理（顶级咨询风）
  {
    id: 'consulting-building-effective-agents',
    name: 'Building Effective AI Agents - Anthropic Guide',
    nameZh: '构建有效的AI代理：Anthropic指南',
    description: '顶级咨询风格(MBB级)，基于Anthropic工程博客系统讲解AI Agent架构模式，15页技术分享精华',
    category: 'consulting',
    industry: 'AI/大模型/技术架构',
    targetAudience: 'AI开发者、技术架构师、产品经理',
    totalPages: 15,
    suggestedDuration: 30,
    colorScheme: {
      primary: '#D97757',
      secondary: '#4A90D9',
      accent: '#10B981',
      background: '#FFFFFF',
      text: '#1A1A2E',
    },
    fonts: { heading: 'Arial', body: 'Arial' },
    layoutTemplate: 'mbb-consulting',
    contentStructure: [
      {
        section: 'Opening & Summary',
        sectionZh: '开篇与核心摘要',
        pages: 3,
        outline: ['封面：Building Effective Agents', '核心洞察：简单可组合模式', '目录导航六大主题'],
        storyPhase: 'opening',
      },
      {
        section: 'Foundation',
        sectionZh: '基础概念',
        pages: 3,
        outline: ['Workflow vs Agent定义与对比', '复杂度递增原则决策矩阵', '增强型LLM三大模块'],
        storyPhase: 'background',
      },
      {
        section: 'Workflow Patterns',
        sectionZh: '五种工作流模式',
        pages: 4,
        outline: ['Prompt Chaining提示链', 'Routing路由分发', 'Parallelization并行化', 'Orchestrator-Workers+Evaluator-Optimizer'],
        storyPhase: 'core',
      },
      {
        section: 'Agents & Practice',
        sectionZh: 'Agent与实践',
        pages: 4,
        outline: ['自主代理循环流程', 'Agent适用场景与风险', '客服+编程代理案例', '工具设计ACI原则'],
        storyPhase: 'core',
      },
      {
        section: 'Summary',
        sectionZh: '总结',
        pages: 1,
        outline: ['三大核心原则：保持简单/透明可见/精心设计ACI'],
        storyPhase: 'closing',
      },
    ],
    tags: ['AI Agent', 'LLM', '架构设计', 'Anthropic', 'Claude', '技术分享', 'Workflow', 'MBB咨询'],
  },

  // 11. 甘孜州经济财政分析（顶级咨询风）
  {
    id: 'consulting-ganzhi-fiscal-analysis',
    name: 'Ganzi Prefecture Economic & Fiscal Analysis Report',
    nameZh: '甘孜藏族自治州经济财政分析报告',
    description: '政务级顶级咨询风格，系统分析甘孜州经济财政状况，含债务风险评估，17页数据驱动报告',
    category: 'consulting',
    industry: '政府/公共财政/区域经济',
    targetAudience: '政府领导、财政部门、发改委、投资机构',
    totalPages: 17,
    suggestedDuration: 35,
    colorScheme: {
      primary: '#1E3A5F',
      secondary: '#2E5A8B',
      accent: '#C41E3A',
      background: '#F5F7FA',
      text: '#1A1A2E',
    },
    fonts: { heading: 'Microsoft YaHei, system-ui', body: 'Microsoft YaHei, system-ui' },
    layoutTemplate: 'government-consulting',
    contentStructure: [
      {
        section: 'Cover & TOC & Summary',
        sectionZh: '封面目录执行摘要',
        pages: 3,
        outline: ['深蓝渐变封面', '八大板块导航目录', '核心发现：高依赖/低效率/强支持基准线'],
        storyPhase: 'opening',
      },
      {
        section: 'Economic Overview',
        sectionZh: '经济总体概况',
        pages: 3,
        outline: ['GDP580.52亿/增速5.4%/人均52370元', 'GDP与产业结构（三次产业15.68:28.58:55.74）', '人口与人均指标对比'],
        storyPhase: 'background',
      },
      {
        section: 'Fiscal Analysis',
        sectionZh: '财政收支分析',
        pages: 4,
        outline: ['财政收入60.53亿（税收比例优）', '财政支出454.49亿（人均全省最高）', '财政自给率13.32%（转移支付依赖）', '政府性基金分析（土地财政缺失）'],
        storyPhase: 'core',
      },
      {
        section: 'Debt Analysis',
        sectionZh: '债务风险评估',
        pages: 4,
        outline: ['债务规模157.4亿（一般债/专项债构成）', '举债能力：专项债比例严重不足', '债务风险：债务率35.35%低风险', '综合评价：优势7条+挑战5条'],
        storyPhase: 'tension',
      },
      {
        section: 'Conclusion',
        sectionZh: '结论',
        pages: 3,
        outline: ['资金获取情况', '关键指标汇总表', '定位：典型高转移支付依赖型民族地区'],
        storyPhase: 'closing',
      },
    ],
    tags: ['区域经济', '财政分析', '债务评估', '政务报告', '甘孜', '民族地区', '公共财政', '转移支付'],
  },

  // 12. 重庆市区域报告（顶级咨询风）
  {
    id: 'consulting-chongqing-regional-report',
    name: 'Chongqing 2025 Regional Analysis Report',
    nameZh: '重庆市2025年区域报告',
    description: '顶级咨询风格(MBB级)金融研究蓝系，全面分析重庆经济/财政/城投/银行/融资/风险，20页专业报告',
    category: 'consulting',
    industry: '金融/区域经济/城投',
    targetAudience: '金融机构、债券投资者、地方政府、分析师',
    totalPages: 20,
    suggestedDuration: 40,
    colorScheme: {
      primary: '#1E3A5F',
      secondary: '#4A90D9',
      accent: '#2ECC71',
      background: '#F8FAFC',
      text: '#334155',
    },
    fonts: { heading: 'PingFang SC, Microsoft YaHei', body: 'PingFang SC, Microsoft YaHei' },
    layoutTemplate: 'financial-research',
    contentStructure: [
      {
        section: 'Cover & TOC',
        sectionZh: '封面与目录',
        pages: 2,
        outline: ['封面含5大核心指标（GDP/收入/债务/人口/城投）', '7大模块目录'],
        storyPhase: 'opening',
      },
      {
        section: 'Economy',
        sectionZh: '经济情况',
        pages: 5,
        outline: ['GDP 32193亿（全国第17位/增速5.7%）', '38个辖区TOP10排名', '产业结构（三产57.1%主导）', '人口与房地产', '综合评分8.71（6维度雷达图）'],
        storyPhase: 'background',
      },
      {
        section: 'Fiscal & Debt',
        sectionZh: '财政及债务',
        pages: 4,
        outline: ['财政收入2595亿（全国19位）', '税收与土地财政（依赖度58.86%）', '债务余额14425亿（宽口径363.32%）'],
        storyPhase: 'core',
      },
      {
        section: 'LGFV & Banking',
        sectionZh: '城投与银行',
        pages: 4,
        outline: ['375家城投平台概览', '城投债5791亿存量结构', '城投利差72.21bp', '银行业8.12万亿总资产'],
        storyPhase: 'core',
      },
      {
        section: 'Financing & Risk & Closing',
        sectionZh: '融资风险与封底',
        pages: 5,
        outline: ['六大融资渠道', '风险：票据逾期96次41.56亿', '重点企业：高新9109/专精特新5591', '封底'],
        storyPhase: 'closing',
      },
    ],
    tags: ['重庆', '区域报告', '城投', '债券', '金融分析', '财政', '区域经济', '投资研究'],
  },

  // 13. 南欧江水电站战略评估（高端咨询风）
  {
    id: 'premium-nanoujiang-hydropower',
    name: 'Nam Ou Cascade Hydropower Strategic Assessment Report',
    nameZh: '南欧江梯级水电站项目战略评估报告',
    description: '"流域危机"主题高端咨询风格，分析老挝南欧江水电站主权债务危机与中国电建仲裁案，20页深度报告',
    category: 'consulting',
    industry: '能源/基础设施/国际投资',
    targetAudience: '政府决策者、金融机构高管、能源分析师、国际关系研究者',
    totalPages: 20,
    suggestedDuration: 45,
    colorScheme: {
      primary: '#1A6B7C',
      secondary: '#0D2B3E',
      accent: '#C9A227',
      background: '#F0F5F7',
      text: '#1A1F2E',
    },
    fonts: { heading: 'Microsoft YaHei, system-ui', body: 'Microsoft YaHei, system-ui' },
    layoutTemplate: 'premium-crisis',
    contentStructure: [
      {
        section: 'Cover & Overview',
        sectionZh: '封面与执行摘要',
        pages: 3,
        outline: ['深蓝渐变水坝封面', '六大章节导航目录', '执行摘要：1272MW/27.33亿投资/5.55亿索赔'],
        storyPhase: 'opening',
      },
      {
        section: 'Project Foundation',
        sectionZh: '项目基础',
        pages: 3,
        outline: ['项目战略定位：东南亚蓄电池', '梯级开发逻辑（一库七级540+732MW）', '关键技术参数表格'],
        storyPhase: 'background',
      },
      {
        section: 'Business & Finance',
        sectionZh: '商业与融资',
        pages: 2,
        outline: ['股权结构85:15+BOT商业模式', '融资架构27.33亿（国开行主导）'],
        storyPhase: 'background',
      },
      {
        section: 'Arbitration & Crisis',
        sectionZh: '仲裁案与危机',
        pages: 4,
        outline: ['SIAC仲裁案2020-2025时间轴', '5.55亿索赔明细拆解', '老挝宏观经济危机根源', '基普崩溃与EDL财务困境'],
        storyPhase: 'tension',
      },
      {
        section: 'Impact & Geopolitics',
        sectionZh: '影响与地缘政治',
        pages: 5,
        outline: ['债转股控制权转移（EDL-T案例）', '能源主权空心化', '环境社会影响三领域', '2025洪水事件案例'],
        storyPhase: 'core',
      },
      {
        section: 'Conclusions & Outlook',
        sectionZh: '结论与展望',
        pages: 3,
        outline: ['三大核心结论', '短中期战略展望', '附录数据表'],
        storyPhase: 'closing',
      },
    ],
    tags: ['水电站', '老挝', '一带一路', '债务危机', '仲裁', '能源地缘政治', '国际投资', '战略评估'],
  },

  // 14. 汽车认证五年战略规划（高端咨询风）
  {
    id: 'premium-auto-cert-strategy',
    name: 'Automotive Certification 5-Year Strategic Plan 2026-2030',
    nameZh: '汽车及零部件领域自愿性产品认证五年战略规划',
    description: 'McKinsey/BCG风格高端咨询，规划认证机构数字化+绿色+国际化战略，20页精炼战略汇报材料',
    category: 'consulting',
    industry: '汽车/认证/标准化',
    targetAudience: '认证机构高层、监管部门、行业协会',
    totalPages: 20,
    suggestedDuration: 40,
    colorScheme: {
      primary: '#003F6C',
      secondary: '#0076A8',
      accent: '#00A651',
      background: '#F8F9FA',
      text: '#1A1A2E',
    },
    fonts: { heading: 'Microsoft YaHei, system-ui', body: 'Microsoft YaHei, system-ui' },
    layoutTemplate: 'bcg-consulting',
    contentStructure: [
      {
        section: 'Cover & TOC & Summary',
        sectionZh: '封面目录执行摘要',
        pages: 3,
        outline: ['深蓝汽车轮廓封面', '六大战略板块目录', '执行摘要：NEV44%/L2-L3 50%/出口增速64.6%'],
        storyPhase: 'opening',
      },
      {
        section: 'Industry Trends',
        sectionZh: '行业发展趋势',
        pages: 4,
        outline: ['电动化/智能化/全球化三大趋势', '新能源汽车市场数据', '智能网联汽车L2/L3渗透率', '国际市场准入标准（欧盟/美国/东南亚）'],
        storyPhase: 'background',
      },
      {
        section: 'Digital Strategy',
        sectionZh: '数字化转型战略',
        pages: 3,
        outline: ['数字化三层架构（基础/能力/服务）', '认证全生命周期数字化平台', '远程审核+区块链+AI技术应用'],
        storyPhase: 'core',
      },
      {
        section: 'Innovation Products',
        sectionZh: '创新认证产品',
        pages: 3,
        outline: ['四大认证产品线矩阵', '绿色低碳认证（碳足迹/碳标签）', '安全性能认证（动力电池/自动驾驶/网络安全）'],
        storyPhase: 'core',
      },
      {
        section: 'International & Organization',
        sectionZh: '国际化与组织能力',
        pages: 4,
        outline: ['三大国际化战略支柱', '海外三阶段布局（东盟→中东→欧美）', '政策监管环境分析', '组织能力四大模块'],
        storyPhase: 'vision',
      },
      {
        section: 'Roadmap & Vision',
        sectionZh: '路线图与愿景',
        pages: 3,
        outline: ['五年实施路线图（2026-2030三阶段）', 'KPI仪表盘目标', '战略定位与愿景宣言'],
        storyPhase: 'closing',
      },
    ],
    tags: ['汽车认证', '战略规划', '新能源汽车', '智能网联', '数字化转型', '国际化', '碳足迹', '五年规划'],
  },

  // 15. 客户忠诚度项目（麦肯锡风）
  {
    id: 'mckinsey-customer-loyalty',
    name: 'Kimsoong Customer Loyalty Programme - Strategic Proposal',
    nameZh: 'Kimsoong客户忠诚度计划战略提案',
    description: '经典麦肯锡蓝风格，数据驱动分析客户留存问题，提出五大举措，8页精炼高管汇报材料',
    category: 'consulting',
    industry: '汽车零售/客户服务',
    targetAudience: '企业高管、客户服务部门主管',
    totalPages: 8,
    suggestedDuration: 20,
    colorScheme: {
      primary: '#005587',
      secondary: '#004D5C',
      accent: '#F5A623',
      background: '#FFFFFF',
      text: '#2C3E50',
    },
    fonts: { heading: 'Arial Bold', body: 'Arial' },
    layoutTemplate: 'mckinsey-classic',
    contentStructure: [
      {
        section: 'Cover',
        sectionZh: '封面',
        pages: 1,
        outline: ['战略提案封面', 'McKinsey Blue色块'],
        storyPhase: 'opening',
      },
      {
        section: 'Situation Analysis',
        sectionZh: '现状分析',
        pages: 3,
        outline: ['关键挑战：15%复购率/52%转投竞品/服务满意度低', '客户画像：48%<30岁/82%中等收入', '客户需求优先级矩阵（售后服务差距）', '流失原因帕累托分析（78%可控因素）'],
        storyPhase: 'background',
      },
      {
        section: 'Strategy & Initiatives',
        sectionZh: '战略与举措',
        pages: 2,
        outline: ['四大支柱战略目标架构图', '五大关键举措优先级矩阵（3年免费售后/20%折扣/置换/杂志/问卷）'],
        storyPhase: 'core',
      },
      {
        section: 'Implementation',
        sectionZh: '实施路线图',
        pages: 2,
        outline: ['Q1-Q4分阶段实施时间轴', 'KPI追踪：复购率15%→30%/满意度33%→60%'],
        storyPhase: 'closing',
      },
    ],
    tags: ['客户忠诚度', '麦肯锡', '汽车零售', '客户留存', '战略提案', 'MECE', '数据驱动', '高管汇报'],
  },
]

/**
 * 按行业/风格搜索相似项目
 * @param topic 搜索关键词（在tags/industry/description/nameZh中匹配）
 * @param industry 可选：按行业过滤
 * @param category 可选：按风格分类过滤
 * @returns 按匹配度排序的项目列表
 */
export function findSimilarProjects(
  topic: string,
  industry?: string,
  category?: string,
): ExampleProject[] {
  const keywords = topic
    .toLowerCase()
    .split(/[\s,，、]+/)
    .filter((k) => k.length > 0)

  const scored = EXAMPLE_PROJECTS.map((project) => {
    let score = 0

    // 类别过滤（硬过滤）
    if (category && project.category !== category) {
      return { project, score: -1 }
    }

    // 行业关键词匹配（软过滤）
    if (industry) {
      const industryLower = industry.toLowerCase()
      if (project.industry.toLowerCase().includes(industryLower)) {
        score += 5
      }
    }

    // 在各字段中搜索关键词
    const searchFields = [
      project.nameZh,
      project.name,
      project.description,
      project.industry,
      project.targetAudience,
      ...project.tags,
      ...project.contentStructure.flatMap((s) => [s.sectionZh, ...s.outline]),
    ]
      .join(' ')
      .toLowerCase()

    for (const keyword of keywords) {
      if (keyword.length < 2) continue

      // 在标签中匹配权重最高
      if (project.tags.some((t) => t.toLowerCase().includes(keyword))) {
        score += 3
      }
      // 在行业/受众中匹配
      if (
        project.industry.toLowerCase().includes(keyword) ||
        project.targetAudience.toLowerCase().includes(keyword)
      ) {
        score += 2
      }
      // 在名称中匹配
      if (project.nameZh.toLowerCase().includes(keyword) || project.name.toLowerCase().includes(keyword)) {
        score += 2
      }
      // 在描述/内容中匹配
      if (searchFields.includes(keyword)) {
        score += 1
      }
    }

    return { project, score }
  })

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.project)
}

/**
 * 按页数范围筛选项目
 */
export function filterByPageCount(
  min: number,
  max: number,
): ExampleProject[] {
  return EXAMPLE_PROJECTS.filter((p) => p.totalPages >= min && p.totalPages <= max)
}

/**
 * 获取所有行业分类列表
 */
export function getIndustries(): string[] {
  return [...new Set(EXAMPLE_PROJECTS.map((p) => p.industry))]
}

/**
 * 获取所有标签列表（去重）
 */
export function getAllTags(): string[] {
  return [...new Set(EXAMPLE_PROJECTS.flatMap((p) => p.tags))]
}
