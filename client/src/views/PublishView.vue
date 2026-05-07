<template>
  <div class="publish-view">
    <!-- 草稿恢复提示 -->
    <Transition name="fade">
      <div v-if="showDraftRestore" class="draft-restore-overlay">
        <div class="draft-restore-box">
          <div class="draft-restore-icon">📝</div>
          <h3>发现未完成的草稿</h3>
          <p v-if="draftRestoreData && draftRestoreData._savedAt">
            保存于 {{ formatDraftTime(draftRestoreData._savedAt) }}
          </p>
          <p v-else>是否恢复上次编辑的内容？</p>
          <div class="draft-restore-actions">
            <button class="btn btn-ghost" @click="discardDraft">放弃草稿</button>
            <button class="btn btn-primary" @click="restoreDraft">恢复草稿</button>
          </div>
        </div>
      </div>
    </Transition>

    <div class="page-header">
      <h1 class="page-title">{{ isEdit ? '✏️ 编辑文章' : '✏️ 发布分享' }}</h1>
    </div>

    <div class="publish-layout" :class="{ 'split-mode': tab === 'split' }">
      <!-- 左：编辑区 -->
      <div class="editor-panel card">
        <form @submit.prevent="handleSubmit">
          <div class="form-group">
            <label class="form-label">标题 <span class="required">*</span></label>
            <input v-model="form.title" class="form-input title-input"
              placeholder="输入一个吸引人的标题..." maxlength="100" required />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">分类 <span class="required">*</span></label>
              <select v-model="form.category" class="form-select" required>
                <option value="" disabled>选择分类</option>
                <option v-for="cat in store.categories" :key="cat.id" :value="cat.name">
                  {{ cat.icon }} {{ cat.name }}
                </option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">作者</label>
              <input v-model="form.author" class="form-input" placeholder="你的名字" maxlength="30" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">标签 <span class="hint">（逗号分隔，最多5个）</span></label>
            <input v-model="form.tags" class="form-input" placeholder="例如：Vue, TypeScript, 性能优化" maxlength="100" />
          </div>

          <!-- 编辑器 -->
          <div class="form-group">
            <div class="editor-label-row">
              <label class="form-label">内容 <span class="required">*</span></label>
              <div class="tab-switch">
                <button type="button" :class="['tab-btn', { active: tab === 'edit' }]" @click="tab = 'edit'">✏️ 编辑</button>
                <button type="button" :class="['tab-btn', { active: tab === 'split' }]" @click="tab = 'split'">⚡ 分屏</button>
                <button type="button" :class="['tab-btn', { active: tab === 'preview' }]" @click="tab = 'preview'">👁️ 预览</button>
              </div>
            </div>

            <!-- 工具栏 -->
            <div class="md-toolbar">
              <button type="button" class="tb-btn" title="加粗" @click="insertMd('**', '**', '粗体文字')"><strong>B</strong></button>
              <button type="button" class="tb-btn" title="斜体" @click="insertMd('*', '*', '斜体文字')"><em>I</em></button>
              <button type="button" class="tb-btn" title="标题" @click="insertMd('## ', '', '标题')">H</button>
              <button type="button" class="tb-btn" title="行内代码" @click="insertMd('`', '`', '代码')">&lt;/&gt;</button>
              <button type="button" class="tb-btn" title="代码块" @click="insertCodeBlock">{ }</button>
              <button type="button" class="tb-btn" title="引用" @click="insertMd('> ', '', '引用内容')">❝</button>
              <button type="button" class="tb-btn" title="链接" @click="insertLink">🔗</button>
              <button type="button" class="tb-btn" title="无序列表" @click="insertMd('- ', '', '列表项')">☰</button>
              <button type="button" class="tb-btn" title="分割线" @click="insertHr">—</button>
              <div class="tb-divider"></div>
              <button type="button" class="tb-btn tb-img" title="插入图片（点击选择或直接粘贴）" @click="triggerFileInput">
                🖼️ 插入图片
              </button>
              <input ref="fileInputRef" type="file" accept="image/*" style="display:none" @change="onFileChange" />
              <button type="button" class="tb-btn tb-batch-img" title="批量上传图片并按文件名自动匹配替换" @click="triggerBatchImageUpload">
                📷 批量传图
              </button>
              <input ref="batchImgRef" type="file" accept="image/*" multiple style="display:none" @change="onBatchImageUpload" />
              <button type="button" class="tb-btn tb-file-upload" title="上传附件（PDF/Word/Excel等）" @click="triggerFileAttach">
                📎 上传附件
              </button>
              <input ref="fileAttachRef" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.csv,.json,.xml,.zip,.rar,.7z" style="display:none" @change="onFileChangeAttach" />
              <div class="tb-divider"></div>
              <button type="button" class="tb-btn tb-md-import" title="导入本地 Markdown 文件" @click="triggerMdImport">
                📂 导入 .md
              </button>
              <input ref="mdImportRef" type="file" accept=".md,.markdown,text/markdown" style="display:none" @change="onMdImport" />
              <span v-if="uploading" class="uploading-hint">上传中...</span>
            </div>

            <!-- 编辑+预览区域 -->
            <div class="editor-preview-container" :class="{ 'is-split': tab === 'split' }">
              <!-- 编辑 -->
              <textarea
                v-show="tab !== 'preview'"
                ref="editorRef"
                v-model="form.content"
                class="form-textarea md-editor"
                placeholder="支持 Markdown 格式，写下你的内容...&#10;&#10;💡 提示：可直接 Ctrl+V 粘贴截图，自动上传为图片"
                required
                @keydown.tab.prevent="insertTab"
                @paste="onPaste"
                @drop.prevent="onDrop"
                @dragover.prevent
              ></textarea>

              <!-- 预览 -->
              <div v-show="tab !== 'edit'" class="preview-full md-body" v-html="renderedPreview"></div>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="btn btn-ghost" @click="$router.back()">取消</button>
            <span v-if="draftSaved" class="draft-saved-hint">✅ 草稿已保存</span>
            <button v-if="loadDraft()" type="button" class="btn btn-ghost btn-sm" @click="clearDraft()">清除草稿</button>
            <button type="submit" class="btn btn-primary btn-lg" :disabled="submitting">
              {{ submitting ? '发布中...' : (isEdit ? '保存修改' : '🚀 发布') }}
            </button>
          </div>
        </form>
      </div>

      <!-- 右：帮助（分屏时隐藏，让编辑器全宽） -->
      <aside v-if="tab !== 'split'" class="help-panel">
        <div class="card help-card">
          <div class="help-title">🖼️ 图片支持</div>
          <ul class="help-tips">
            <li>截图后直接 <kbd>Ctrl+V</kbd> 粘贴</li>
            <li>点击"插入图片"按钮选择文件</li>
            <li>拖拽图片到编辑器</li>
            <li>支持 JPG / PNG / GIF / WebP</li>
            <li>单张最大 10MB</li>
          </ul>
        </div>
        <div class="card help-card">
          <div class="help-title">📎 附件支持</div>
          <ul class="help-tips">
            <li>点击"上传附件"按钮</li>
            <li>支持 PDF / Word / Excel / PPT</li>
            <li>也支持 ZIP / TXT / CSV 等</li>
            <li>单文件最大 50MB</li>
          </ul>
        </div>
        <div class="card help-card">
          <div class="help-title">📌 Markdown 速查</div>
          <table class="help-table">
            <tr v-for="row in mdHelp" :key="row[0]">
              <td class="help-code">{{ row[0] }}</td>
              <td class="help-desc">{{ row[1] }}</td>
            </tr>
          </table>
        </div>
        <div class="card word-count-card">
          <div class="wc-item"><span>字数</span><strong>{{ wordCount }}</strong></div>
          <div class="wc-item"><span>预计阅读</span><strong>{{ readTime }} 分钟</strong></div>
        </div>
      </aside>
    </div>

    <!-- Toast -->
    <Transition name="fade">
      <div v-if="successMsg" class="toast toast-success">{{ successMsg }}</div>
    </Transition>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useShareStore } from '../store'
import axios from 'axios'
import MarkdownIt from 'markdown-it'

const route = useRoute()
const router = useRouter()
const store = useShareStore()

const md = new MarkdownIt({ html: false, linkify: true, breaks: true })
const isEdit = computed(() => !!route.params.id)
const tab = ref('edit')
const submitting = ref(false)
const uploading = ref(false)
const successMsg = ref('')
const editorRef = ref(null)
const fileInputRef = ref(null)
const mdImportRef = ref(null)
const batchImgRef = ref(null)
const fileAttachRef = ref(null)

// ── 草稿状态 ──────────────────────────────────────────
const draftSaved = ref(false)
const showDraftRestore = ref(false)
const draftRestoreData = ref(null)
const draftKey = computed(() => isEdit.value ? `sharetool_draft_edit_${route.params.id}` : 'sharetool_draft_new')
let autoSaveTimer = null

const form = ref({
  title: '',
  category: '',
  author: localStorage.getItem('lastAuthor') || '',
  tags: '',
  content: ''
})

const renderedPreview = computed(() => md.render(form.value.content || ''))
const wordCount = computed(() => form.value.content.length)
const readTime = computed(() => Math.max(1, Math.ceil(wordCount.value / 300)))

const mdHelp = [
  ['# 标题', '一级标题'],
  ['## 标题', '二级标题'],
  ['**文字**', '粗体'],
  ['*文字*', '斜体'],
  ['`代码`', '行内代码'],
  ['```\n代码块\n```', '代码块'],
  ['> 引用', '引用块'],
  ['- 项目', '无序列表'],
  ['![图片](url)', '插入图片'],
  ['[文字](链接)', '超链接'],
  ['---', '分割线'],
]

onMounted(async () => {
  if (!store.categories.length) await store.fetchCategories()

  // 检查是否有草稿可恢复
  const draft = loadDraft()
  if (draft && (draft.title || draft.content)) {
    draftRestoreData.value = draft
    showDraftRestore.value = true
    return
  }

  // 没有草稿，正常加载
  await loadFormData()
  startAutoSave()
})

async function loadFormData() {
  if (isEdit.value) {
    const post = await store.fetchPost(route.params.id)
    if (post) {
      form.value = {
        title: post.title, category: post.category, author: post.author,
        tags: post.tags || '', content: post.content
      }
    }
  }
}

function startAutoSave() {
  if (autoSaveTimer) clearInterval(autoSaveTimer)
  autoSaveTimer = setInterval(() => {
    if (form.value.title || form.value.content) {
      saveDraft()
    }
  }, 30000)
}

onUnmounted(() => {
  if (autoSaveTimer) clearInterval(autoSaveTimer)
  if (form.value.title || form.value.content) {
    saveDraft()
  }
})

async function handleSubmit() {
  if (!form.value.title || !form.value.content || !form.value.category) return
  submitting.value = true
  try {
    localStorage.setItem('lastAuthor', form.value.author)
    if (isEdit.value) {
      await store.updatePost(route.params.id, form.value)
      successMsg.value = '✅ 修改成功！'
      clearDraft()
      setTimeout(() => router.push(`/post/${route.params.id}`), 800)
    } else {
      const res = await store.publishPost(form.value)
      successMsg.value = '🎉 发布成功！'
      clearDraft()
      setTimeout(() => router.push(`/post/${res.data.id}`), 800)
    }
    setTimeout(() => { successMsg.value = '' }, 3000)
  } finally {
    submitting.value = false
  }
}

function formatDraftTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

// ── 草稿自动保存 ──────────────────────────────────────────
function saveDraft() {
  const data = {
    title: form.value.title,
    category: form.value.category,
    author: form.value.author,
    tags: form.value.tags,
    content: form.value.content,
    _savedAt: new Date().toISOString()
  }
  localStorage.setItem(draftKey.value, JSON.stringify(data))
  draftSaved.value = true
  setTimeout(() => { draftSaved.value = false }, 2000)
}

function clearDraft() {
  localStorage.removeItem(draftKey.value)
  draftSaved.value = false
}

function loadDraft() {
  const raw = localStorage.getItem(draftKey.value)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function restoreDraft() {
  const data = draftRestoreData.value || loadDraft()
  if (data) {
    form.value = {
      title: data.title || '',
      category: data.category || '',
      author: data.author || '',
      tags: data.tags || '',
      content: data.content || ''
    }
  }
  showDraftRestore.value = false
  draftRestoreData.value = null
  startAutoSave()
}

async function discardDraft() {
  clearDraft()
  showDraftRestore.value = false
  draftRestoreData.value = null
  await loadFormData()
  startAutoSave()
}

// ── 图片上传 ──────────────────────────────────────────────────
async function uploadImageFile(file) {
  const formData = new FormData()
  formData.append('image', file)
  const res = await axios.post('/api/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return res.data.url
}

async function uploadImageBase64(dataUrl) {
  const match = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/)
  if (!match) return null
  const res = await axios.post('/api/upload/base64', { data: dataUrl, ext: match[1] })
  return res.data.url
}

function insertImageMd(url) {
  const el = editorRef.value
  if (!el) return
  const start = el.selectionStart
  const imgMd = `\n![图片](${url})\n`
  form.value.content =
    form.value.content.slice(0, start) + imgMd + form.value.content.slice(start)
  setTimeout(() => el.focus(), 0)
}

// 点击按钮选择文件
function triggerFileInput() {
  fileInputRef.value?.click()
}

async function onFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const url = await uploadImageFile(file)
    insertImageMd(url)
  } catch (err) {
    alert('图片上传失败：' + err.message)
  } finally {
    uploading.value = false
    e.target.value = ''
  }
}

// 粘贴图片（Ctrl+V）
async function onPaste(e) {
  const items = e.clipboardData?.items
  if (!items) return
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      e.preventDefault()
      const file = item.getAsFile()
      if (!file) continue
      uploading.value = true
      try {
        const url = await uploadImageFile(file)
        insertImageMd(url)
      } catch (err) {
        alert('图片上传失败：' + err.message)
      } finally {
        uploading.value = false
      }
      break
    }
  }
}

// 拖拽图片
async function onDrop(e) {
  const file = e.dataTransfer?.files?.[0]
  if (!file || !file.type.startsWith('image/')) return
  uploading.value = true
  try {
    const url = await uploadImageFile(file)
    insertImageMd(url)
  } catch (err) {
    alert('图片上传失败：' + err.message)
  } finally {
    uploading.value = false
  }
}

// ── Markdown 文件导入 ──────────────────────────────────────────
function triggerMdImport() {
  mdImportRef.value?.click()
}

async function onMdImport(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const rawText = await file.text()
  const baseName = file.name.replace(/\.(md|markdown)$/i, '')
  const fileDir = file.webkitRelativePath ? file.webkitRelativePath.replace(/[^/]+$/, '') : ''

  // 解析 YAML Frontmatter（--- 包裹的头部）
  const fmResult = parseFrontmatter(rawText)
  const { frontmatter, body } = fmResult
  let content = body || rawText

  // 如果内容区已有内容，询问是否覆盖
  if (form.value.content.trim()) {
    const choice = window.confirm(
      `导入文件将覆盖当前编辑的内容。\n\n确认导入"${file.name}"吗？`
    )
    if (!choice) {
      e.target.value = ''
      return
    }
  }

  // 填充正文
  form.value.content = content

  // 填充标题：frontmatter > 文件名 > 不填
  if (frontmatter.title) {
    form.value.title = frontmatter.title
  } else if (!form.value.title.trim()) {
    form.value.title = baseName
  }

  // 填充作者
  if (frontmatter.author) {
    form.value.author = frontmatter.author
  }

  // 填充标签
  if (frontmatter.tags) {
    form.value.tags = Array.isArray(frontmatter.tags)
      ? frontmatter.tags.join(', ')
      : String(frontmatter.tags)
  }

  // 填充分类（尝试模糊匹配现有分类）
  if (frontmatter.category) {
    const catName = String(frontmatter.category).trim()
    const matched = store.categories.find(
      c => c.name === catName || c.name.includes(catName) || catName.includes(c.name)
    )
    if (matched) {
      form.value.category = matched.name
    }
  }

  // 导入成功提示
  successMsg.value = frontmatter.title
    ? `📂 已导入「${frontmatter.title}」`
    : `📂 已导入 ${file.name}`
  setTimeout(() => { successMsg.value = '' }, 2500)
  e.target.value = ''
}

/**
 * 批量上传图片 + 按文件名自动匹配替换
 * 流程：多选图片 → 上传 → 扫描正文中的文件名并替换
 */
function triggerBatchImageUpload() {
  batchImgRef.value?.click()
}

async function onBatchImageUpload(e) {
  const files = e.target.files
  if (!files || !files.length) return
  const fileArr = Array.from(files)

  const nameToUrl = {}
  uploading.value = true
  try {
    for (const f of fileArr) {
      const formData = new FormData()
      formData.append('image', f)
      const res = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      nameToUrl[f.name] = res.data.url
    }
  } catch (err) {
    alert('部分图片上传失败：' + err.message)
  } finally {
    uploading.value = false
  }

  // 按文件名匹配替换正文中的图片引用
  // 匹配 ![alt](任意路径/文件名. ext) 或 ![alt](文件名. ext)
  let newContent = form.value.content
  let matchedCount = 0
  for (const [name, url] of Object.entries(nameToUrl)) {
    const baseName = name.replace(/\.[^.]+$/, '') // 去掉扩展名用于匹配
    // 匹配 ![](filename) 或 ![alt](filename) 或 ![](path/filename)
    const regex = new RegExp(
      `!\\[([^\\]]*)\\]\\s*\\(\\s*[^)]*?${baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^)]*\\)`,
      'gi'
    )
    const before = newContent
    newContent = newContent.replace(regex, (match, alt) => {
      matchedCount++
      return `![${alt || baseName}](${url})`
    })
  }
  // 用 Object.assign 触发响应式更新
  form.value = { ...form.value, content: newContent }
  successMsg.value = `📷 已上传 ${fileArr.length} 张图片，自动匹配 ${matchedCount} 处引用`
  setTimeout(() => { successMsg.value = '' }, 2500)
  e.target.value = ''
}

/**
 * 解析 YAML Frontmatter
 * 格式：
 *   ---
 *   title: xxx
 *   category: xxx
 *   author: xxx
 *   tags: xxx, yyy
 *   ---
 *   正文内容...
 */
function parseFrontmatter(text) {
  const fm = {}
  let body = text

  const fmMatch = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/)
  if (!fmMatch) return { frontmatter: fm, body: text }

  body = text.slice(fmMatch[0].length)
  const fmText = fmMatch[1]

  for (const line of fmText.split('\n')) {
    const idx = line.indexOf(':')
    if (idx === -1) continue
    const key = line.slice(0, idx).trim().toLowerCase()
    let val = line.slice(idx + 1).trim()

    // 去掉值两端的引号
    val = val.replace(/^["']|["']$/g, '')

    if (key === 'tags') {
      // tags 支持数组格式或逗号分隔
      if (val.startsWith('[')) {
        try { fm.tags = JSON.parse(val) } catch { fm.tags = val }
      } else {
        fm.tags = val.split(',').map(s => s.trim()).filter(Boolean)
      }
    } else if (key === 'title') {
      fm.title = val
    } else if (key === 'category') {
      fm.category = val
    } else if (key === 'author') {
      fm.author = val
    } else {
      fm[key] = val
    }
  }

  return { frontmatter: fm, body }
}

// ── 附件上传 ──────────────────────────────────────────
function triggerFileAttach() {
  fileAttachRef.value?.click()
}

async function onFileChangeAttach(e) {
  const file = e.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const result = await uploadFileAttach(file)
    insertFileLink(result.url, result.originalName)
  } catch (err) {
    alert('附件上传失败：' + err.message)
  } finally {
    uploading.value = false
    e.target.value = ''
  }
}

async function uploadFileAttach(file) {
  const formData = new FormData()
  formData.append('file', file)
  const res = await axios.post('/api/upload/file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return res.data
}

function insertFileLink(url, originalName) {
  const el = editorRef.value
  if (!el) return
  const start = el.selectionStart
  const ext = originalName.split('.').pop().toLowerCase()
  const iconMap = { pdf: '📄', doc: '📝', docx: '📝', xls: '📊', xlsx: '📊', ppt: '📽', pptx: '📽', zip: '📦', rar: '📦', '7z': '📦', txt: '📃', csv: '📊', json: '📃', xml: '📃', md: '📄' }
  const icon = iconMap[ext] || '📎'
  const linkMd = `\n[${icon} ${originalName}](${url})\n`
  form.value.content =
    form.value.content.slice(0, start) + linkMd + form.value.content.slice(start)
  setTimeout(() => el.focus(), 0)
}

// ── Markdown 快捷插入 ─────────────────────────────────────────
function insertMd(before, after, placeholder) {
  const el = editorRef.value
  if (!el) return
  const start = el.selectionStart
  const end = el.selectionEnd
  const selected = form.value.content.slice(start, end) || placeholder
  form.value.content =
    form.value.content.slice(0, start) + before + selected + after +
    form.value.content.slice(end)
  setTimeout(() => {
    el.focus()
    el.setSelectionRange(start + before.length, start + before.length + selected.length)
  }, 0)
}

function insertCodeBlock() {
  const el = editorRef.value
  if (!el) return
  const start = el.selectionStart
  const insert = '\n```\n代码内容\n```\n'
  form.value.content =
    form.value.content.slice(0, start) + insert + form.value.content.slice(start)
}

function insertLink() {
  insertMd('[', '](https://)', '链接文字')
}

function insertHr() {
  const el = editorRef.value
  if (!el) return
  const start = el.selectionStart
  form.value.content =
    form.value.content.slice(0, start) + '\n---\n' + form.value.content.slice(start)
}

function insertTab() {
  const el = editorRef.value
  if (!el) return
  const start = el.selectionStart
  form.value.content =
    form.value.content.slice(0, start) + '  ' + form.value.content.slice(start)
  setTimeout(() => el.setSelectionRange(start + 2, start + 2), 0)
}
</script>
<style scoped>
.page-header { margin-bottom: 20px; }
.page-title { font-size: 1.4rem; font-weight: 700; }
.publish-layout { display: grid; grid-template-columns: 1fr 240px; gap: 20px; align-items: start; }
.publish-layout.split-mode { grid-template-columns: 1fr; }
.editor-panel { padding: 28px; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.required { color: var(--danger); }
.hint { color: var(--text-muted); font-weight: 400; font-size: .8rem; }

.editor-label-row {
  display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;
}
.split-hint {
  font-size: .78rem; color: var(--text-muted); font-weight: 400;
}

.md-toolbar {
  display: flex; flex-wrap: wrap; gap: 4px; align-items: center;
  padding: 8px; background: var(--bg); border: 1.5px solid var(--border);
  border-radius: var(--radius-sm) var(--radius-sm) 0 0; border-bottom: none;
}
.tb-btn {
  padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border);
  background: #fff; color: var(--text); cursor: pointer; font-size: .8rem;
  font-family: monospace; min-width: 28px; transition: all .1s;
}
.tb-btn:hover { background: var(--primary-light); border-color: var(--primary); color: var(--primary); }
.tb-img { font-family: inherit; padding: 4px 10px; }
.tb-md-import { font-family: inherit; padding: 4px 10px; color: var(--primary); border-color: var(--primary-light, #dbeafe); background: var(--primary-light, #eff6ff); }
.tb-md-import:hover { background: var(--primary); color: #fff; border-color: var(--primary); }
.tb-batch-img { font-family: inherit; padding: 4px 10px; color: #059669; border-color: #a7f3d; background: #ecfdf5; }
.tb-batch-img:hover { background: #059669; color: #fff; border-color: #059669; }
.tb-divider { width: 1px; height: 20px; background: var(--border); margin: 0 4px; }
.uploading-hint { font-size: .78rem; color: var(--primary); animation: pulse 1s infinite; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .5; } }
.form-actions {
  display: flex; justify-content: flex-end; gap: 10px;
  margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--border);
}

/* 右侧帮助 */
.help-panel { display: flex; flex-direction: column; gap: 14px; position: sticky; top: 80px; }
.help-card { padding: 16px; }
.help-title { font-size: .8rem; font-weight: 600; color: var(--text-muted); margin-bottom: 10px; text-transform: uppercase; letter-spacing: .05em; }
.help-tips { padding-left: 16px; font-size: .8rem; color: var(--text-secondary); line-height: 2; }
.help-tips li { list-style: disc; }
kbd {
  display: inline-block; padding: 1px 5px; border-radius: 3px;
  font-size: .75rem; border: 1px solid var(--border);
  background: var(--bg); font-family: monospace;
}
.help-table { width: 100%; border-collapse: collapse; font-size: .78rem; }
.help-table tr { border-bottom: 1px solid var(--border); }
.help-table tr:last-child { border: none; }
.help-code { padding: 5px 6px; font-family: monospace; color: #be185d; white-space: pre; }
.help-desc { padding: 5px 6px; color: var(--text-secondary); }
.word-count-card { padding: 14px 16px; }
.wc-item { display: flex; justify-content: space-between; font-size: .85rem; color: var(--text-secondary); padding: 4px 0; }
.wc-item strong { color: var(--text); }

.toast {
  position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%);
  padding: 12px 28px; border-radius: 99px; font-size: .9rem; font-weight: 500;
  box-shadow: var(--shadow-lg); z-index: 300;
}
.toast-success { background: var(--success); color: #fff; }

/* 草稿恢复弹窗 */
.draft-restore-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
}
.draft-restore-box {
  background: #fff;
  border-radius: var(--radius);
  padding: 32px;
  max-width: 400px;
  width: 90%;
  text-align: center;
}
.draft-restore-icon {
  font-size: 2.5rem;
  margin-bottom: 12px;
}
.draft-restore-box h3 {
  font-size: 1.2rem;
  margin-bottom: 8px;
}
.draft-restore-box p {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-bottom: 24px;
}
.draft-restore-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
}

/* 草稿已保存提示 */
.draft-saved-hint {
  font-size: 0.85rem;
  color: var(--success, #059669);
  margin-right: 4px;
}


/* Tab 切换 */
.tab-switch {
  display: flex;
  gap: 4px;
}
.tab-btn {
  padding: 4px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: #fff;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: .82rem;
  transition: all .15s;
}
.tab-btn:hover { background: var(--bg); }
.tab-btn.active {
  background: var(--primary);
  color: #fff;
  border-color: var(--primary);
}

/* 编辑器+预览容器 */
.editor-preview-container {
  display: flex;
  flex-direction: column;
}
.editor-preview-container.is-split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
}
.editor-preview-container.is-split .md-editor,
.editor-preview-container.is-split .preview-full {
  height: 65vh;
  min-height: 400px;
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
}
.editor-preview-container.is-split .md-editor {
  border-right: none;
  border-radius: 0 0 0 var(--radius-sm);
}
.editor-preview-container.is-split .preview-full {
  border-radius: 0 0 var(--radius-sm) 0;
}

/* 编辑区 textarea */
.md-editor {
  width: 100%;
  min-height: 500px;
  height: 60vh;
  padding: 16px 20px;
  font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace !important;
  font-size: .875rem !important;
  line-height: 1.7;
  border: 1.5px solid var(--border);
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  resize: vertical;
}

/* 预览区 */
.preview-full {
  width: 100%;
  min-height: 500px;
  height: 60vh;
  padding: 16px 20px;
  overflow-y: auto;
  background: #fafbfc;
  border: 1.5px solid var(--border);
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  font-size: .925rem;
  line-height: 1.75;
  word-break: break-word;
}
.preview-full h1 { font-size: 1.4rem; margin-top: 0; }
.preview-full h2 { font-size: 1.2rem; }
.preview-full h3 { font-size: 1.05rem; }
.preview-full pre { background: #1e293b; color: #e2e8f0; padding: 12px 16px; border-radius: 8px; overflow-x: auto; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (max-width: 900px) {
  .publish-layout { grid-template-columns: 1fr; }
  .help-panel { position: static; }
}
</style>