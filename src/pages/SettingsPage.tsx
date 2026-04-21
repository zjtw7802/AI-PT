import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import {
  loadProfile, saveProfile, loadPreferences, clearPreferences,
  getTopPreferences,
} from '@/lib/store'
import type { UserProfile, UserPreference } from '@/lib/types'
import {
  ArrowLeft, Save, User, Building2, Briefcase, Globe,
  Palette, Clock, Languages, Users, Brain, Trash2,
  ChevronDown, AlertTriangle, Check, Info, Shield
} from 'lucide-react'

const INDUSTRY_OPTIONS = [
  '互联网/科技', '金融/银行', '医疗/健康', '教育/培训',
  '制造/工业', '零售/电商', '房地产', '咨询/专业服务',
  '媒体/娱乐', '政府/公共事业', '其他',
]

const STYLE_OPTIONS = [
  { value: 'business', label: '正式商务' },
  { value: 'tech', label: '科技现代' },
  { value: 'creative', label: '创意设计' },
  { value: 'minimal', label: '简约清晰' },
  { value: 'academic', label: '学术严谨' },
]

const THEME_OPTIONS = [
  { value: 'business-blue', label: '商务蓝' },
  { value: 'tech-gray', label: '科技灰' },
  { value: 'minimal-white', label: '简约白' },
  { value: 'energy-orange', label: '活力橙' },
]

const DURATION_OPTIONS = ['5', '10', '15', '20', '30']

/* ========== COMPONENT ========== */
export function SettingsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [profile, setProfile] = useState<UserProfile>(loadProfile)
  const [preferences, setPreferences] = useState<UserPreference[]>(loadPreferences)
  const [hasChanges, setHasChanges] = useState(false)
  const [clearPrefsDialog, setClearPrefsDialog] = useState(false)
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'about'>('profile')
  const [audienceInput, setAudienceInput] = useState('')

  // Track changes
  useEffect(() => {
    const original = loadProfile()
    setHasChanges(JSON.stringify(profile) !== JSON.stringify(original))
  }, [profile])

  const updateField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setProfile(prev => ({ ...prev, [key]: value }))
  }

  const addAudience = () => {
    if (audienceInput.trim() && !profile.commonAudiences.includes(audienceInput.trim())) {
      updateField('commonAudiences', [...profile.commonAudiences, audienceInput.trim()])
      setAudienceInput('')
    }
  }

  const removeAudience = (a: string) => {
    updateField('commonAudiences', profile.commonAudiences.filter(x => x !== a))
  }

  const handleSave = () => {
    saveProfile(profile)
    setHasChanges(false)
    toast({ type: 'success', title: '设置已保存', description: '你的全局配置已更新' })
  }

  const handleClearPreferences = () => {
    clearPreferences()
    setPreferences([])
    toast({ type: 'success', title: '偏好数据已清除' })
  }

  const topPrefs = {
    style: getTopPreferences('style', 3),
    audience: getTopPreferences('audience', 3),
    theme: getTopPreferences('theme', 3),
    duration: getTopPreferences('duration', 3),
    content: getTopPreferences('content', 5),
  }

  const TABS = [
    { id: 'profile' as const, label: '个人背景', icon: User },
    { id: 'preferences' as const, label: 'AI 学习记录', icon: Brain },
    { id: 'about' as const, label: '关于', icon: Info },
  ]

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-16 container mx-auto px-6 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-1.5 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4" />
              首页
            </Button>
            <div className="w-px h-5 bg-border" />
            <div>
              <h1 className="text-heading text-foreground">设置</h1>
              <p className="text-caption text-muted-foreground">配置全局知识和偏好，让 AI 更懂你</p>
            </div>
          </div>
          {activeTab === 'profile' && (
            <Button
              variant="premium"
              size="sm"
              onClick={handleSave}
              disabled={!hasChanges}
              className="gap-1.5"
            >
              <Save className="w-4 h-4" />
              保存设置
            </Button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border w-fit mb-8">
          {TABS.map(tab => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-caption font-medium transition-all duration-200 cursor-pointer",
                  activeTab === tab.id
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* ===== Tab: Profile ===== */}
        {activeTab === 'profile' && (
          <div className="space-y-6 animate-slide-up">
            {/* Tip */}
            <div className="flex items-start gap-3 p-4 rounded-xl border border-primary/20 bg-primary/5">
              <Shield className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground">全局知识</p>
                <p className="text-caption text-muted-foreground">
                  以下信息将作为 AI 生成 PPT 的上下文参考。配置后无需每次重复说明，AI 会自动运用这些信息来个性化你的演示文稿。所有数据仅存储在本地。
                </p>
              </div>
            </div>

            {/* Personal info */}
            <section className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                个人信息
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-caption font-medium text-foreground mb-1.5 block">姓名</label>
                  <input
                    value={profile.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="你的姓名"
                    className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground"
                  />
                </div>
                <div>
                  <label className="text-caption font-medium text-foreground mb-1.5 block">职位/角色</label>
                  <input
                    value={profile.role}
                    onChange={(e) => updateField('role', e.target.value)}
                    placeholder="例如：产品经理、技术总监"
                    className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground"
                  />
                </div>
                <div>
                  <label className="text-caption font-medium text-foreground mb-1.5 block flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    公司
                  </label>
                  <input
                    value={profile.company}
                    onChange={(e) => updateField('company', e.target.value)}
                    placeholder="你所在的公司"
                    className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground"
                  />
                </div>
                <div>
                  <label className="text-caption font-medium text-foreground mb-1.5 block flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" />
                    部门
                  </label>
                  <input
                    value={profile.department}
                    onChange={(e) => updateField('department', e.target.value)}
                    placeholder="例如：产品部、技术部"
                    className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="text-caption font-medium text-foreground mb-1.5 block flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  行业
                </label>
                <div className="relative">
                  <select
                    value={profile.industry}
                    onChange={(e) => updateField('industry', e.target.value)}
                    className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border outline-none appearance-none cursor-pointer"
                  >
                    <option value="">选择行业</option>
                    {INDUSTRY_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="text-caption font-medium text-foreground mb-1.5 block">个人简介（可选）</label>
                <textarea
                  value={profile.bio}
                  onChange={(e) => updateField('bio', e.target.value)}
                  placeholder="简要介绍你的职责范围、专业领域等。AI 会基于此优化内容策略。"
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all resize-none placeholder:text-muted-foreground"
                />
              </div>
            </section>

            {/* Audiences */}
            <section className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-muted-foreground" />
                常见汇报对象
              </h2>
              <p className="text-caption text-muted-foreground">配置后，创建 PPT 时可快速选择，AI 会据此调整语言和内容策略</p>

              <div className="flex flex-wrap gap-2">
                {profile.commonAudiences.map(a => (
                  <span key={a} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-secondary text-caption text-foreground">
                    {a}
                    <button onClick={() => removeAudience(a)} className="text-muted-foreground hover:text-destructive cursor-pointer">
                      <span className="text-xs">×</span>
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  value={audienceInput}
                  onChange={(e) => setAudienceInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addAudience())}
                  placeholder="例如：CEO、直属领导、客户..."
                  className="flex-1 h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary outline-none placeholder:text-muted-foreground"
                />
                <Button variant="outline" onClick={addAudience}>添加</Button>
              </div>
            </section>

            {/* Defaults */}
            <section className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Palette className="w-4 h-4 text-muted-foreground" />
                默认偏好
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-caption font-medium text-foreground mb-1.5 block">默认风格</label>
                  <div className="relative">
                    <select
                      value={profile.preferredStyle}
                      onChange={(e) => updateField('preferredStyle', e.target.value)}
                      className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border outline-none appearance-none cursor-pointer"
                    >
                      {STYLE_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="text-caption font-medium text-foreground mb-1.5 block">默认主题</label>
                  <div className="relative">
                    <select
                      value={profile.preferredTheme}
                      onChange={(e) => updateField('preferredTheme', e.target.value)}
                      className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border outline-none appearance-none cursor-pointer"
                    >
                      {THEME_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="text-caption font-medium text-foreground mb-1.5 block flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    默认时长
                  </label>
                  <div className="flex items-center gap-2">
                    {DURATION_OPTIONS.map(d => (
                      <button
                        key={d}
                        onClick={() => updateField('defaultDuration', d)}
                        className={cn(
                          "flex-1 h-10 rounded-xl text-sm font-medium transition-all cursor-pointer border",
                          profile.defaultDuration === d
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-secondary text-muted-foreground hover:border-muted-foreground/30"
                        )}
                      >
                        {d}'
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Save hint */}
            {hasChanges && (
              <div className="flex items-center justify-between p-4 rounded-xl border border-warning/20 bg-warning/5 animate-slide-up">
                <p className="text-caption text-warning font-medium">有未保存的更改</p>
                <Button variant="premium" size="sm" onClick={handleSave} className="gap-1.5">
                  <Save className="w-4 h-4" />
                  保存
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ===== Tab: Preferences ===== */}
        {activeTab === 'preferences' && (
          <div className="space-y-6 animate-slide-up">
            <div className="flex items-start gap-3 p-4 rounded-xl border border-primary/20 bg-primary/5">
              <Brain className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground">AI 偏好学习</p>
                <p className="text-caption text-muted-foreground">
                  系统会自动记录你在创建 PPT 过程中的选择偏好（如风格、时长、受众等），并在未来的创建中优先推荐。数据仅存储在本地，你可以随时清除。
                </p>
              </div>
            </div>

            {preferences.length === 0 ? (
              <div className="text-center py-16">
                <Brain className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-body font-medium text-foreground mb-1">暂无学习数据</p>
                <p className="text-caption text-muted-foreground">开始创建 PPT 后，系统会自动记录你的偏好</p>
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(topPrefs).map(([category, prefs]) => {
                  if (prefs.length === 0) return null
                  const labels: Record<string, string> = {
                    style: '风格偏好',
                    audience: '受众偏好',
                    theme: '主题偏好',
                    duration: '时长偏好',
                    content: '内容偏好',
                  }
                  return (
                    <div key={category} className="rounded-xl border border-border bg-card p-5">
                      <h3 className="text-sm font-semibold text-foreground mb-3">{labels[category] || category}</h3>
                      <div className="space-y-2">
                        {prefs.map((pref, i) => (
                          <div key={i} className="flex items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-caption text-foreground font-medium">{pref.value}</span>
                                <span className="text-micro text-muted-foreground">使用 {pref.count} 次</span>
                              </div>
                              <div className="mt-1 w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-primary/40 transition-all"
                                  style={{ width: `${Math.min((pref.count / (prefs[0]?.count || 1)) * 100, 100)}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}

                <div className="flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => setClearPrefsDialog(true)} className="gap-1.5 text-muted-foreground">
                    <Trash2 className="w-3.5 h-3.5" />
                    清除所有偏好数据
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===== Tab: About ===== */}
        {activeTab === 'about' && (
          <div className="space-y-6 animate-slide-up max-w-xl">
            <section className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-sm font-semibold text-foreground">关于 AI-PPT Gen</h2>
              <div className="space-y-3 text-caption text-muted-foreground">
                <p>AI-PPT Gen 是一款智能演示文稿生成工具，通过 AI 驱动的对话式交互帮助你快速创建专业级 PPT。</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-secondary/50">
                    <p className="text-foreground font-medium text-sm mb-1">版本</p>
                    <p>MVP v0.1.0</p>
                  </div>
                  <div className="p-3 rounded-lg bg-secondary/50">
                    <p className="text-foreground font-medium text-sm mb-1">输出格式</p>
                    <p>HTML (Reveal.js)</p>
                  </div>
                  <div className="p-3 rounded-lg bg-secondary/50">
                    <p className="text-foreground font-medium text-sm mb-1">数据存储</p>
                    <p>100% 本地 (localStorage)</p>
                  </div>
                  <div className="p-3 rounded-lg bg-secondary/50">
                    <p className="text-foreground font-medium text-sm mb-1">AI 引擎</p>
                    <p>GPT-4 (规划中)</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card p-6 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">路线图</h2>
              <div className="space-y-2">
                {[
                  { done: true, text: 'MVP: 3 种创建场景（文档驱动/引导创建/美化升级）' },
                  { done: true, text: '技能系统：自定义 PPT 生成技能' },
                  { done: true, text: '全局知识：用户背景配置' },
                  { done: true, text: 'HTML 格式导出（Reveal.js）' },
                  { done: false, text: '接入 GPT-4 API 实现真实 AI 生成' },
                  { done: false, text: 'PPTX 格式导出' },
                  { done: false, text: '模板市场与社区分享' },
                  { done: false, text: '多语言支持' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-caption">
                    <div className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center shrink-0",
                      item.done ? "bg-success/10 text-success" : "bg-secondary text-muted-foreground"
                    )}>
                      {item.done ? <Check className="w-3 h-3" /> : <span className="text-[8px]">○</span>}
                    </div>
                    <span className={item.done ? "text-foreground" : "text-muted-foreground"}>{item.text}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Clear prefs dialog */}
      <ConfirmDialog
        open={clearPrefsDialog}
        onClose={() => setClearPrefsDialog(false)}
        onConfirm={handleClearPreferences}
        title="清除偏好数据"
        description="确定要清除所有 AI 学习到的偏好数据吗？这将重置 AI 对你使用习惯的了解。"
        confirmLabel="清除"
        variant="danger"
        icon={<div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center"><AlertTriangle className="w-6 h-6 text-destructive" /></div>}
      />
    </div>
  )
}
