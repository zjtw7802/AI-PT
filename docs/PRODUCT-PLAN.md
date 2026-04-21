# AI-PPT-Gen 产品规划文档

## 一、产品定位

**一句话描述**：AI 驱动的 PPT 智能生成助手，通过引导式交互帮助用户快速生成专业级 HTML 演示文稿。

**目标用户**：自用（财务/业务专家，需要频繁制作汇报 PPT）

**核心价值**：
- 将"写 PPT"从创作型工作变成"确认型"工作
- AI 理解业务文档，自动提炼结构化汇报内容
- 生成即可用的专业级演示文稿

---

## 二、三大核心场景

### 场景 A：文档驱动生成（Document-to-PPT）

**用户画像**：已有详细工作文档（Word/PDF/文本），需要将其转化为汇报 PPT

**流程设计**：
```
上传文档 → AI 解析文档 → 提取关键信息摘要 
→ 用户确认/修改摘要 → 收集汇报参数 → 生成大纲 
→ 用户确认/调整大纲 → 生成完整 PPT → 预览/编辑/导出
```

**详细步骤**：
1. **文档上传**：支持 .docx / .pdf / .txt / .md，可多文件上传
2. **AI 文档解析**：提取核心内容、数据、结论
3. **关键信息确认**：展示 AI 提取的摘要，用户可编辑
4. **汇报参数设置**：
   - 汇报主题（AI 建议 + 用户修改）
   - 汇报对象（领导/客户/团队/其他）
   - 汇报时长（5min/10min/15min/30min/自定义）
   - 重点内容（多选标记 + 优先级排序）
   - 语言风格（正式/简洁/数据驱动/叙事型）
5. **大纲生成与确认**：AI 生成结构化大纲，用户可拖拽调整
6. **PPT 生成**：基于确认的大纲和内容生成 Reveal.js PPT
7. **预览与微调**：实时预览，支持单页编辑

### 场景 B：引导式从零创建（Guided Creation）

**用户画像**：只有一个抽象目标（如"年度财务总结"），需要引导式补充信息

**流程设计**：
```
输入目标 → AI 提问引导 → 逐步补充信息 
→ AI 生成内容框架 → 用户确认 → 生成大纲 
→ 用户确认/调整 → 生成完整 PPT → 预览/编辑/导出
```

**详细步骤**：
1. **目标输入**：用户输入一句话描述（如"Q1 财务分析汇报"）
2. **智能引导问答**（AI 根据领域自动生成追问）：
   - 汇报主题细化
   - 汇报对象及其关注点
   - 汇报时长要求
   - 核心重点（AI 建议选项 + 自定义）
   - 领域专业内容收集（数据、案例、成果等）
   - 有无需要规避的内容
3. **信息汇总确认**：所有收集信息的结构化展示
4. **大纲生成与确认**：同场景 A
5. **PPT 生成**：同场景 A
6. **预览与微调**：同场景 A

### 场景 C：PPT 美化升级（Beautify & Optimize）

**用户画像**：已有一版 PPT，但样式不够专业或内容逻辑需要优化

**流程设计**：
```
上传现有 PPT → AI 分析现状 → 诊断报告（样式+逻辑）
→ 用户选择优化项 → 执行美化/重组 → 预览对比 → 导出
```

**详细步骤**：
1. **PPT 上传**：支持 .pptx / .html / .pdf
2. **AI 诊断分析**：
   - 样式诊断：配色协调性、字体一致性、排版专业度、视觉层次
   - 内容诊断：逻辑连贯性、信息密度、重点突出度、过渡自然度
3. **诊断报告展示**：可视化评分 + 具体建议
4. **优化项选择**：
   - 全面美化（样式 + 内容全部优化）
   - 仅样式美化（保留内容，优化视觉）
   - 仅逻辑优化（保留样式，调整内容结构）
   - 自定义选择
5. **执行优化**：AI 执行选定的优化方案
6. **Before/After 对比预览**：左右对比或滑动对比
7. **确认导出**

---

## 三、技术架构

### 整体架构图
```
┌─────────────────────────────────────────────────┐
│                   Frontend (Next.js)             │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │ 引导式   │ │ 文档上传  │ │ PPT 预览/编辑    │ │
│  │ 交互界面 │ │ 解析界面  │ │ (Reveal.js)      │ │
│  └──────────┘ └──────────┘ └──────────────────┘ │
└───────────────────┬─────────────────────────────┘
                    │ API Routes
┌───────────────────┴─────────────────────────────┐
│                Backend (Next.js API)             │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │ 文档解析  │ │ AI 编排   │ │ PPT 生成引擎     │ │
│  │ Service   │ │ Service   │ │ (Reveal.js)      │ │
│  └──────────┘ └──────────┘ └──────────────────┘ │
└───────────────────┬─────────────────────────────┘
                    │
┌───────────────────┴─────────────────────────────┐
│              External Services                    │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │ OpenAI   │ │ 文件存储  │ │ 模板库           │ │
│  │ GPT-4    │ │ (Local)   │ │ (内置主题)       │ │
│  └──────────┘ └──────────┘ └──────────────────┘ │
└─────────────────────────────────────────────────┘
```

### 技术栈
| 层级 | 技术选型 | 说明 |
|------|----------|------|
| 前端框架 | Next.js 14 (App Router) | SSR + 客户端交互 |
| UI 组件 | Tailwind CSS + Radix UI | 设计系统基础 |
| PPT 渲染 | Reveal.js | HTML 演示引擎 |
| 后端 | Next.js API Routes | Serverless 函数 |
| AI | OpenAI GPT-4 API | 内容生成/分析 |
| 文档解析 | mammoth (docx) + pdf-parse | 文档内容提取 |
| 状态管理 | Zustand | 轻量级状态管理 |
| 文件存储 | 本地文件系统 | 自用无需云存储 |

---

## 四、数据模型

### 核心实体

```typescript
// 项目/会话
interface Project {
  id: string;
  type: 'document-to-ppt' | 'guided-creation' | 'beautify';
  status: 'drafting' | 'generating' | 'preview' | 'completed';
  createdAt: Date;
  updatedAt: Date;
}

// 汇报参数
interface PresentationConfig {
  projectId: string;
  theme: string;           // 汇报主题
  audience: string;        // 汇报对象
  duration: number;        // 时长（分钟）
  keyPoints: string[];     // 重点内容
  style: 'formal' | 'concise' | 'data-driven' | 'narrative';
  language: 'zh' | 'en';
}

// PPT 大纲
interface Outline {
  projectId: string;
  sections: OutlineSection[];
}

interface OutlineSection {
  id: string;
  title: string;
  order: number;
  keyPoints: string[];
  estimatedDuration: number; // 秒
  slides: SlideOutline[];
}

interface SlideOutline {
  id: string;
  title: string;
  type: 'title' | 'content' | 'data' | 'chart' | 'summary' | 'transition';
  content: string;
  notes: string;          // 演讲者备注
}

// 最终 PPT
interface Presentation {
  projectId: string;
  themeId: string;
  slides: Slide[];
  metadata: PresentationConfig;
}

interface Slide {
  id: string;
  html: string;           // Reveal.js 兼容的 HTML
  css?: string;           // 单页自定义样式
  notes?: string;         // 演讲者备注
  transition?: string;    // 过渡动画
}
```

---

## 五、AI Prompt 策略

### 文档分析 Prompt
```
角色：你是一位资深的演示文稿策划专家。
任务：分析以下工作文档，提取可用于 PPT 汇报的核心信息。
要求：
1. 识别文档的核心主题和关键论点
2. 提取关键数据和指标
3. 梳理逻辑结构（问题→分析→结论/建议）
4. 标注可视化机会（图表、流程图等）
5. 以结构化 JSON 返回
```

### 大纲生成 Prompt
```
角色：你是一位资深的演示文稿策划专家。
任务：基于以下信息，生成一份专业的 PPT 大纲。
汇报主题：{theme}
汇报对象：{audience}
汇报时长：{duration} 分钟
重点内容：{keyPoints}
要求：
1. 每张幻灯片的信息密度适中，不超过 3 个核心要点
2. 逻辑清晰：背景→现状→分析→结论→行动
3. 为每张幻灯片标注建议的展示类型
4. 包含演讲者备注
5. 总时长控制在 {duration} 分钟内
```

### 内容生成 Prompt
```
角色：你是一位资深的演示文稿内容撰写专家。
任务：基于确认的大纲，为每张幻灯片生成详细内容。
要求：
1. 标题简洁有力（不超过 10 个字）
2. 要点用短句，不写长段落
3. 数据用对比/变化突出重点
4. 保持全文语气一致（{style}）
5. 输出 Reveal.js 兼容的 HTML 结构
```

---

## 六、PPT 主题模板

### 内置主题
1. **商务蓝**：深蓝主色，适合正式汇报、年度总结
2. **科技灰**：暗色背景，适合技术分享、产品演示
3. **简约白**：纯白底，适合数据展示、财务报告
4. **活力橙**：橙色点缀，适合项目汇报、团队分享
5. **专业绿**：绿色系，适合可持续发展、ESG 报告

### 主题结构
每个主题包含：
- 配色方案（主色/辅助色/强调色/背景色/文字色）
- 字体方案（标题字体/正文字体/代码字体）
- 布局模板（封面/目录/内容/图表/过渡/结束）
- 动画预设（入场/出场/过渡）

---

## 七、页面路由设计

```
/                          → 首页（三大场景入口）
/create/document           → 场景A：文档驱动生成
/create/document/upload    → 文档上传
/create/document/review    → 文档分析结果确认
/create/document/config    → 汇报参数设置
/create/document/outline   → 大纲确认
/create/document/generate  → PPT 生成中
/create/guided             → 场景B：引导式创建
/create/guided/goal        → 输入目标
/create/guided/interview   → AI 引导问答
/create/guided/summary     → 信息汇总确认
/create/guided/outline     → 大纲确认
/create/guided/generate    → PPT 生成中
/create/beautify           → 场景C：美化升级
/create/beautify/upload    → 上传现有 PPT
/create/beautify/diagnose  → AI 诊断分析
/create/beautify/options   → 选择优化项
/create/beautify/execute   → 执行优化
/preview/:id               → PPT 预览
/preview/:id/edit          → PPT 编辑
/history                   → 历史项目列表
```

---

## 八、关键交互设计原则

1. **引导而非表单**：不用传统表单，用对话式/卡片式引导收集信息
2. **AI 先给建议**：每个步骤 AI 先给默认建议，用户只需确认或微调
3. **随时可回退**：步骤之间可自由跳转，已填信息不丢失
4. **实时预览**：大纲和内容变更后实时刷新预览
5. **渐进式披露**：不一次展示所有选项，根据上下文逐步展开
6. **操作可撤回**：关键操作支持撤销

---

## 九、MVP 范围（第一版）

### 包含
- [x] 首页三场景入口
- [x] 场景 A 完整流程（文档驱动）
- [x] 场景 B 完整流程（引导创建）
- [x] 场景 C 基础流程（仅样式美化）
- [x] 3 个内置主题
- [x] Reveal.js 实时预览
- [x] 基础编辑（单页内容修改）
- [x] 导出 HTML
- [x] 本地存储历史记录

### 不包含（后续迭代）
- [ ] 导出 PPTX 格式
- [ ] 多人协作
- [ ] 自定义主题编辑器
- [ ] 图表自动生成（ECharts 集成）
- [ ] 演讲者模式
- [ ] 语音练习/计时功能

---

## 十、开发计划

### Phase 1：基础框架 + 设计系统
- Next.js 项目初始化
- 设计系统建立（色彩/字体/组件库）
- 首页三场景入口 UI

### Phase 2：场景 B（引导创建）—— 最快验证 AI 能力
- 引导式问答交互
- AI 大纲生成
- AI 内容生成
- Reveal.js PPT 渲染

### Phase 3：场景 A（文档驱动）
- 文档上传解析
- AI 文档分析
- 信息确认流程
- 复用 Phase 2 的生成引擎

### Phase 4：场景 C（美化）
- PPT 上传解析
- AI 诊断分析
- 样式优化执行
- Before/After 对比

### Phase 5：打磨
- 历史记录管理
- 编辑功能增强
- 主题扩展
- 性能优化
