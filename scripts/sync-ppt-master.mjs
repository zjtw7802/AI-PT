#!/usr/bin/env node

/**
 * ppt-master 模板自动同步脚本
 *
 * 从 ppt-master 源库同步模板资源到 AI-PPT-Gen 项目。
 * 支持增量同步、差异检查、dry-run 模式。
 *
 * 用法:
 *   node scripts/sync-ppt-master.mjs              # 执行同步
 *   node scripts/sync-ppt-master.mjs --check      # 仅检查差异
 *   node scripts/sync-ppt-master.mjs --dry-run    # 显示操作但不执行
 *   node scripts/sync-ppt-master.mjs icons        # 只同步 icons 任务
 */

import fs from 'fs/promises'
import fsc from 'fs'
import path from 'path'
import crypto from 'crypto'
import { execSync } from 'child_process'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')

// ─── 工具函数 ───────────────────────────────────────────────────────────────

/** 计算文件内容的 MD5 哈希（忽略行尾差异） */
function fileHash(content) {
  // 归一化行尾：CRLF → LF，确保不同行尾的文件比较结果一致
  const normalized = typeof content === 'string'
    ? content.replace(/\r\n/g, '\n')
    : content.toString().replace(/\r\n/g, '\n')
  return crypto.createHash('md5').update(normalized).digest('hex').slice(0, 12)
}

/** 递归扫描目录，返回相对路径列表 */
async function scanDir(dir, baseDir = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...await scanDir(fullPath, baseDir))
    } else if (entry.isFile()) {
      files.push(path.relative(baseDir, fullPath).replace(/\\/g, '/'))
    }
  }
  return files
}

/** 根据 glob 模式过滤文件（简化版，支持 * 和 **） */
function matchPattern(filePath, pattern) {
  // 将 glob 模式转为正则
  const regexStr = pattern
    .replace(/\./g, '\\.')
    .replace(/\*\*/g, '{{GLOBSTAR}}')
    .replace(/\*/g, '[^/]*')
    .replace(/\{\{GLOBSTAR\}\}/g, '.*')
    .replace(/\{([^}]+)\}/g, (_, group) => `(${group.split(',').join('|')})`)
  const regex = new RegExp(`^${regexStr}$`)
  return regex.test(filePath)
}

/** 格式化文件大小 */
function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** 带颜色的控制台输出 */
const color = {
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  cyan: (s) => `\x1b[36m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
}

// ─── 同步任务执行 ─────────────────────────────────────────────────────────────

/**
 * 同步图标资源（文件级增量同步）
 */
async function syncIcons(taskConfig, sourceRoot, isDryRun) {
  const sourceDir = path.resolve(sourceRoot, taskConfig.source)
  const targetDir = path.resolve(PROJECT_ROOT, taskConfig.target)

  // 检查源目录
  try {
    await fs.access(sourceDir)
  } catch {
    console.error(color.red(`  ✗ 源目录不存在: ${sourceDir}`))
    return { added: 0, updated: 0, deleted: 0, unchanged: 0 }
  }

  // 扫描源目录和目标目录
  const sourceFiles = (await scanDir(sourceDir)).filter(f => f.endsWith('.svg'))
  const targetFiles = (await scanDir(targetDir)).filter(f => f.endsWith('.svg'))

  const sourceSet = new Set(sourceFiles)
  const targetSet = new Set(targetFiles)

  const added = []       // 源有目标没有
  const updated = []     // 两边都有但内容不同
  const deleted = []     // 目标有源没有
  const unchanged = []   // 两边都有且内容相同

  // 检测新增和更新
  for (const relPath of sourceFiles) {
    const srcFilePath = path.join(sourceDir, relPath)
    const tgtFilePath = path.join(targetDir, relPath)

    if (!targetSet.has(relPath)) {
      added.push(relPath)
    } else {
      // 比较文件内容哈希
      const srcContent = await fs.readFile(srcFilePath)
      const tgtContent = await fs.readFile(tgtFilePath)
      const srcHash = fileHash(srcContent)
      const tgtHash = fileHash(tgtContent)

      if (srcHash !== tgtHash) {
        updated.push(relPath)
      } else {
        unchanged.push(relPath)
      }
    }
  }

  // 检测删除
  for (const relPath of targetFiles) {
    if (!sourceSet.has(relPath)) {
      deleted.push(relPath)
    }
  }

  // 执行同步（非 dry-run 时）
  if (!isDryRun) {
    // 复制新增文件
    for (const relPath of added) {
      const srcFilePath = path.join(sourceDir, relPath)
      const tgtFilePath = path.join(targetDir, relPath)
      await fs.mkdir(path.dirname(tgtFilePath), { recursive: true })
      await fs.copyFile(srcFilePath, tgtFilePath)
    }

    // 复制更新文件
    for (const relPath of updated) {
      const srcFilePath = path.join(sourceDir, relPath)
      const tgtFilePath = path.join(targetDir, relPath)
      await fs.copyFile(srcFilePath, tgtFilePath)
    }

    // 删除目标中多余的文件
    for (const relPath of deleted) {
      const tgtFilePath = path.join(targetDir, relPath)
      await fs.unlink(tgtFilePath)
    }

    // 同步 README.md 等非 SVG 文件（仅复制，不删除目标多余的）
    const sourceNonSvg = (await scanDir(sourceDir)).filter(f => !f.endsWith('.svg'))
    for (const relPath of sourceNonSvg) {
      const srcFilePath = path.join(sourceDir, relPath)
      const tgtFilePath = path.join(targetDir, relPath)
      const srcContent = await fs.readFile(srcFilePath)
      let shouldCopy = false
      try {
        const tgtContent = await fs.readFile(tgtFilePath)
        if (fileHash(srcContent) !== fileHash(tgtContent)) shouldCopy = true
      } catch {
        shouldCopy = true
      }
      if (shouldCopy) {
        await fs.mkdir(path.dirname(tgtFilePath), { recursive: true })
        await fs.copyFile(srcFilePath, tgtFilePath)
      }
    }

    // 执行 postScript
    if (taskConfig.postScript) {
      const scriptPath = path.resolve(PROJECT_ROOT, taskConfig.postScript)
      console.log(color.cyan(`  → 执行后置脚本: ${taskConfig.postScript}`))
      try {
        execSync(`node "${scriptPath}"`, { cwd: PROJECT_ROOT, stdio: 'inherit' })
      } catch (err) {
        console.error(color.red(`  ✗ 后置脚本执行失败: ${err.message}`))
      }
    }
  }

  return {
    added: added.length,
    updated: updated.length,
    deleted: deleted.length,
    unchanged: unchanged.length,
    addedFiles: added,
    updatedFiles: updated,
    deletedFiles: deleted,
  }
}

/**
 * 同步手动更新型资源（布局/图表/示例）
 * 只做差异检测和报告，提示用户手动更新 TypeScript 配置
 */
async function syncManual(taskName, taskConfig, sourceRoot, isDryRun) {
  const sourceDir = path.resolve(sourceRoot, taskConfig.source)

  // 检查源目录
  try {
    await fs.access(sourceDir)
  } catch {
    console.error(color.red(`  ✗ 源目录不存在: ${sourceDir}`))
    return { sourceCount: 0, status: 'error' }
  }

  // 扫描源目录
  const sourceFiles = await scanDir(sourceDir)

  // 尝试读取之前同步的状态
  const versionFilePath = path.resolve(PROJECT_ROOT, 'ppt-master-sync.json')
  let prevCount = 0
  try {
    const versionData = JSON.parse(await fs.readFile(versionFilePath, 'utf-8'))
    prevCount = versionData.synced?.[taskName]?.count || 0
  } catch {
    // 版本文件不存在，首次同步
  }

  const currentCount = sourceFiles.length
  const diff = currentCount - prevCount

  // 查找索引文件
  const indexFiles = sourceFiles.filter(f => f.endsWith('_index.json') || f === 'index.json')
  const svgFiles = sourceFiles.filter(f => f.endsWith('.svg'))
  const mdFiles = sourceFiles.filter(f => f.endsWith('.md'))
  const otherFiles = sourceFiles.filter(f => !f.endsWith('.svg') && !f.endsWith('.md') && !f.endsWith('.json'))

  console.log(`  源文件统计: ${svgFiles.length} SVG, ${mdFiles.length} MD, ${indexFiles.length} 索引, ${otherFiles.length} 其他`)

  if (diff !== 0) {
    const arrow = diff > 0 ? '↑' : '↓'
    console.log(color.yellow(`  ${arrow} 文件数量变化: ${prevCount} → ${currentCount} (${diff > 0 ? '+' : ''}${diff})`))
    console.log(color.yellow(`  ⚠ 需要手动更新: ${taskConfig.output}`))
  } else {
    console.log(color.green(`  ✓ 文件数量未变化: ${currentCount}`))
  }

  // 列出索引文件供参考
  if (indexFiles.length > 0) {
    console.log(color.dim(`  索引文件: ${indexFiles.join(', ')}`))
  }

  return {
    sourceCount: currentCount,
    prevCount,
    diff,
    status: diff !== 0 ? 'changed' : 'unchanged',
    indexFiles,
  }
}

// ─── 主流程 ────────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2)
  const isDryRun = args.includes('--dry-run')
  const isCheck = args.includes('--check')
  const taskFilter = args.find(a => !a.startsWith('--'))

  console.log(color.bold('\n📋 ppt-master 模板同步工具'))
  console.log('━'.repeat(50))

  // 1. 加载配置
  const configPath = path.resolve(__dirname, 'ppt-master-sync.config.mjs')
  let config
  try {
    const configModule = await import(`file://${configPath.replace(/\\/g, '/')}`)
    config = configModule.default
  } catch (err) {
    console.error(color.red(`✗ 无法加载配置文件: ${err.message}`))
    process.exit(1)
  }

  // 2. 检查源目录
  const sourceRoot = config.sourceDir
  try {
    await fs.access(sourceRoot)
    console.log(color.green(`✓ 源目录存在: ${sourceRoot}`))
  } catch {
    console.error(color.red(`✗ 源目录不存在: ${sourceRoot}`))
    console.error(color.red('  请确认 ppt-master 已在本地克隆并路径正确。'))
    process.exit(1)
  }

  // 模式提示
  if (isCheck) {
    console.log(color.cyan('🔍 检查模式 — 仅显示差异，不执行同步\n'))
  } else if (isDryRun) {
    console.log(color.cyan('🎭 Dry-run 模式 — 显示操作但不执行\n'))
  }

  // 3. 执行同步任务
  const results = {}
  const taskNames = Object.keys(config.tasks).filter(name => {
    if (taskFilter) return name === taskFilter
    return true
  })

  if (taskFilter && taskNames.length === 0) {
    console.error(color.red(`✗ 未找到任务: ${taskFilter}`))
    console.error(`  可用任务: ${Object.keys(config.tasks).join(', ')}`)
    process.exit(1)
  }

  for (const taskName of taskNames) {
    const taskConfig = config.tasks[taskName]
    console.log(`\n${color.bold(`▸ ${taskName}`)} — ${taskConfig.description}`)

    if (taskName === 'icons' && taskConfig.target) {
      // 图标任务：文件级增量同步
      const result = await syncIcons(taskConfig, sourceRoot, isDryRun || isCheck)
      results[taskName] = result

      if (result.added > 0) console.log(color.green(`  + 新增: ${result.added} 文件`))
      if (result.updated > 0) console.log(color.yellow(`  ~ 更新: ${result.updated} 文件`))
      if (result.deleted > 0) console.log(color.red(`  - 删除: ${result.deleted} 文件`))
      if (result.unchanged > 0) console.log(color.dim(`  = 未变化: ${result.unchanged} 文件`))
      if (result.added === 0 && result.updated === 0 && result.deleted === 0) {
        console.log(color.green('  ✓ 所有文件已是最新'))
      }
    } else {
      // 手动更新型任务
      const result = await syncManual(taskName, taskConfig, sourceRoot, isDryRun || isCheck)
      results[taskName] = result
    }
  }

  // 4. 更新版本跟踪文件（非 check 模式）
  if (!isCheck) {
    const versionFilePath = path.resolve(PROJECT_ROOT, config.versionFile)
    let versionData = {}

    try {
      versionData = JSON.parse(await fs.readFile(versionFilePath, 'utf-8'))
    } catch {
      // 首次创建
    }

    const now = new Date().toISOString()
    versionData.lastSync = now
    versionData.source = sourceRoot

    if (!versionData.synced) versionData.synced = {}

    for (const taskName of taskNames) {
      const result = results[taskName]
      if (!versionData.synced[taskName]) versionData.synced[taskName] = {}

      if (taskName === 'icons') {
        const totalFiles = (result.added || 0) + (result.updated || 0) + (result.unchanged || 0)
        const prevCount = versionData.synced[taskName].count || 0
        versionData.synced[taskName] = {
          count: isDryRun ? prevCount : totalFiles,
          lastSync: now,
          lastChange: (result.added > 0 || result.updated > 0 || result.deleted > 0) ? now : (versionData.synced[taskName].lastChange || now),
        }
      } else {
        versionData.synced[taskName] = {
          count: result.sourceCount || 0,
          lastSync: now,
          lastChange: result.status === 'changed' ? now : (versionData.synced[taskName]?.lastChange || now),
        }
      }
    }

    if (!isDryRun) {
      await fs.writeFile(versionFilePath, JSON.stringify(versionData, null, 2) + '\n')
      console.log(color.dim(`\n  版本跟踪已更新: ${config.versionFile}`))
    } else {
      console.log(color.dim(`\n  [dry-run] 版本跟踪将更新: ${config.versionFile}`))
    }
  }

  // 5. 输出变更报告
  console.log('\n' + '━'.repeat(50))
  console.log(color.bold('📊 同步报告'))

  let hasChanges = false
  for (const taskName of taskNames) {
    const result = results[taskName]
    const taskConfig = config.tasks[taskName]

    if (taskName === 'icons') {
      const totalChanges = (result.added || 0) + (result.updated || 0) + (result.deleted || 0)
      if (totalChanges > 0) {
        hasChanges = true
        console.log(`  ${color.yellow(taskName)}: +${result.added} ~${result.updated} -${result.deleted}`)
      } else {
        console.log(`  ${color.green(taskName)}: 无变更`)
      }
    } else {
      if (result.status === 'changed') {
        hasChanges = true
        console.log(`  ${color.yellow(taskName)}: 文件数 ${result.prevCount} → ${result.sourceCount} (需手动更新)`)
      } else if (result.status === 'unchanged') {
        console.log(`  ${color.green(taskName)}: 无变更 (${result.sourceCount} 文件)`)
      } else {
        console.log(`  ${color.red(taskName)}: 检查失败`)
      }
    }
  }

  // 提示手动更新
  const manualTasks = taskNames.filter(n => config.tasks[n].manualUpdate && results[n]?.status === 'changed')
  if (manualTasks.length > 0) {
    console.log(color.yellow('\n⚠ 以下任务需要手动更新 TypeScript 配置:'))
    for (const taskName of manualTasks) {
      console.log(color.yellow(`  • ${taskName} → ${config.tasks[taskName].output}`))
    }
  }

  if (!hasChanges) {
    console.log(color.green('\n✓ 所有资源已是最新，无需同步'))
  } else if (isDryRun) {
    console.log(color.cyan('\n🎭 以上为 dry-run 预览，未实际执行同步'))
  } else if (isCheck) {
    console.log(color.cyan('\n🔍 以上为检查结果，未执行同步'))
  } else {
    console.log(color.green('\n✓ 同步完成'))
  }

  console.log('')
}

main().catch(err => {
  console.error(color.red(`\n✗ 同步失败: ${err.message}`))
  if (err.stack) console.error(color.dim(err.stack))
  process.exit(1)
})

