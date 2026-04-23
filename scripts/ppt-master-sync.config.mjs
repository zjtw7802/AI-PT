/**
 * ppt-master 模板自动同步配置
 *
 * 定义从 ppt-master 源库到 AI-PPT-Gen 的资源同步任务。
 * 由 sync-ppt-master.mjs 读取使用。
 */

export default {
  /** ppt-master 源目录（绝对路径） */
  sourceDir: 'D:/ppt-model/ppt-master-main/skills/ppt-master',

  /** AI-PPT-Gen 项目根目录（相对于脚本位置自动推算） */

  /** 同步任务配置 */
  tasks: {
    icons: {
      /** 相对于 sourceDir 的源路径 */
      source: 'templates/icons',
      /** 相对于项目根目录的目标路径 */
      target: 'public/icons',
      /** 同步完成后执行的脚本（相对于项目根目录） */
      postScript: 'scripts/gen-icon-manifest.mjs',
      /** 文件匹配模式 */
      pattern: '**/*.svg',
      /** 描述 */
      description: 'SVG 图标库（chunk / tabler-filled / tabler-outline）',
    },
    layouts: {
      source: 'templates/layouts',
      /** 输出目标：需要手动更新 TypeScript 配置 */
      output: 'server/src/services/export/ppt-master-templates.ts',
      pattern: '**/*.{svg,json,md}',
      description: '布局模板（含 layouts_index.json 索引）',
      /** 标记为需要手动处理（TypeScript 配置无法自动生成） */
      manualUpdate: true,
    },
    charts: {
      source: 'templates/charts',
      output: 'server/src/services/export/chart-themes.ts',
      pattern: '**/*.{svg,json,md}',
      description: '图表模板（含 charts_index.json 索引）',
      manualUpdate: true,
    },
    examples: {
      /** 相对于 ppt-master 项目根目录（sourceDir 的上级） */
      source: '../../examples',
      output: 'server/src/services/export/example-projects.ts',
      pattern: '**/*.{md,json,pptx}',
      description: '示例项目元数据',
      manualUpdate: true,
    },
  },

  /** 版本跟踪文件（相对于项目根目录） */
  versionFile: 'ppt-master-sync.json',
}
