<template>
  <div class="detail-view">
    <div v-if="loading" class="loading-box"><div class="spinner"></div></div>

    <div v-else-if="!post" class="empty-state">
      <div class="icon">🔍</div>
      <p>文章不存在或已被删除</p>
      <button class="btn btn-outline" style="margin-top:16px" @click="$router.back()">返回</button>
    </div>

    <template v-else>
      <!-- 面包屑 -->
      <nav class="breadcrumb">
        <router-link to="/">首页</router-link>
        <span>›</span>
        <button class="btn-link" @click="gotoCategory">{{ post.category }}</button>
        <span>›</span>
        <span class="current">{{ post.title }}</span>
      </nav>

      <!-- 文章主体 -->
      <article class="card post-article">
        <header class="article-header">
          <span class="cat-badge" :style="getCatStyle(post.category)">
            {{ getCatIcon(post.category) }} {{ post.category }}
          </span>
          <h1 class="article-title">{{ post.title }}</h1>
          <div class="article-meta">
            <span class="meta-item">
              <span class="avatar-lg">{{ post.author[0] }}</span>
              <strong>{{ post.author }}</strong>
            </span>
            <span class="meta-item">📅 {{ formatFullDate(post.created_at) }}</span>
            <span class="meta-item">👁 {{ post.views }} 次阅读</span>
            <span v-if="post.updated_at !== post.created_at" class="meta-item">
              ✏️ 更新于 {{ formatFullDate(post.updated_at) }}
            </span>
          </div>
          <div class="article-tags" v-if="post.tags">
            <span v-for="tag in parseTags(post.tags)" :key="tag" class="tag tag-pill">#{{ tag }}</span>
          </div>
        </header>
        <hr class="divider" />
        <div class="article-body md-body" v-html="renderedContent"></div>
      </article>

      <!-- 操作栏 -->
      <div class="action-bar">
        <button class="btn btn-ghost" @click="$router.back()">← 返回</button>
        <div class="center-actions">
          <!-- Star 按钮 -->
          <button
            class="btn-star"
            :class="{ starred: isStarred, starring: starring }"
            @click="doToggleStar"
            :disabled="starring"
            :title="isStarred ? '取消 Star' : '给这篇文章点 Star'"
          >
            <span class="star-icon">{{ isStarred ? '⭐' : '☆' }}</span>
            <span class="star-label">{{ isStarred ? '已 Star' : 'Star' }}</span>
            <span class="star-count" v-if="starCount > 0">{{ starCount }}</span>
            <span class="star-badge" v-if="starCount >= 3">精选</span>
          </button>
        </div>
        <div class="right-actions">
          <button class="btn btn-ghost btn-sm" @click="openShareDialog">🔗 分享</button>
          <router-link :to="`/edit/${post.id}`" class="btn btn-outline btn-sm">✏️ 编辑</router-link>
          <button class="btn btn-danger btn-sm" @click="showDeleteDialog = true">🗑️ 删除</button>
        </div>
      </div>

      <!-- 评论区 -->
      <div class="card comment-section">
        <h3 class="comment-title">
          💬 评论
          <span class="comment-count">{{ comments.length }}</span>
        </h3>

        <!-- 发表评论 -->
        <div class="comment-form">
          <div class="comment-form-row">
            <input v-model="newComment.author" class="form-input" placeholder="你的名字（可选）" style="width:160px;flex-shrink:0" maxlength="20" />
            <textarea
              v-model="newComment.content"
              class="form-textarea comment-textarea"
              placeholder="写下你的看法..."
              rows="3"
              maxlength="500"
            ></textarea>
          </div>
          <div class="comment-form-footer">
            <span class="word-hint">{{ newComment.content.length }}/500</span>
            <button class="btn btn-primary btn-sm" @click="submitComment" :disabled="submittingComment">
              {{ submittingComment ? '发送中...' : '💬 发表评论' }}
            </button>
          </div>
        </div>

        <!-- 评论列表 -->
        <div v-if="loadingComments" class="loading-box" style="padding:30px 0">
          <div class="spinner"></div>
        </div>
        <div v-else-if="comments.length === 0" class="no-comments">
          还没有评论，来抢沙发吧～
        </div>
        <TransitionGroup name="slide-up" tag="div" class="comment-list" v-else>
          <div v-for="c in comments" :key="c.id" class="comment-item">
            <div class="comment-avatar">{{ c.author[0] }}</div>
            <div class="comment-body">
              <div class="comment-meta">
                <strong class="comment-author">{{ c.author }}</strong>
                <span class="comment-date">{{ formatDate(c.created_at) }}</span>
                <button class="comment-del" @click="deleteComment(c.id)" title="删除">✕</button>
              </div>
              <p class="comment-content">{{ c.content }}</p>
            </div>
          </div>
        </TransitionGroup>
      </div>
    </template>

    <!-- 删除确认弹窗 -->
    <Transition name="fade">
      <div v-if="showDeleteDialog" class="modal-overlay" @click.self="showDeleteDialog = false">
        <div class="modal-box">
          <div class="modal-icon">⚠️</div>
          <h3>确认删除？</h3>
          <p>删除后无法恢复，确定要删除这篇文章吗？</p>
          <div class="modal-actions">
            <button class="btn btn-ghost" @click="showDeleteDialog = false">取消</button>
            <button class="btn btn-danger" @click="doDelete" :disabled="deleting">
              {{ deleting ? '删除中...' : '确认删除' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 分享弹窗 -->
    <Transition name="fade">
      <div v-if="showShareDialog" class="modal-overlay" @click.self="showShareDialog = false">
        <div class="modal-box share-box">
          <div class="share-header">
            <h3>🔗 分享文章</h3>
            <button class="share-close" @click="showShareDialog = false">✕</button>
          </div>
          <div class="share-url-row">
            <input ref="shareUrlRef" class="form-input share-url-input" :value="shareUrl" readonly />
            <button class="btn btn-primary btn-sm" @click="copyShareUrl">复制链接</button>
          </div>
          <div class="share-qr" v-if="shareUrl">
            <canvas ref="qrCanvasRef" class="qr-canvas"></canvas>
            <p class="qr-hint">扫码在手机上查看</p>
          </div>
          <div class="share-tips">
            <p>💡 分享链接将打开文章详情页，适用内网访问</p>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useShareStore } from '../store'
import axios from 'axios'
import MarkdownIt from 'markdown-it'
import { toDataURL } from 'qrcode'

const route = useRoute()
const router = useRouter()
const store = useShareStore()

const md = new MarkdownIt({ html: false, linkify: true, breaks: true })

const post = ref(null)
const loading = ref(true)
const showDeleteDialog = ref(false)
const deleting = ref(false)
const showShareDialog = ref(false)
const comments = ref([])
const loadingComments = ref(false)
const submittingComment = ref(false)
const newComment = ref({
  author: localStorage.getItem('lastAuthor') || '',
  content: ''
})
const shareUrlRef = ref(null)
const qrCanvasRef = ref(null)

// Star 相关
const isStarred = ref(false)
const starCount = ref(0)
const starring = ref(false)

const renderedContent = computed(() => {
  if (!post.value) return ''
  return md.render(post.value.content)
})

const shareUrl = computed(() => {
  if (!post.value) return ''
  return `${window.location.origin}/post/${post.value.id}`
})

onMounted(async () => {
  try {
    post.value = await store.fetchPost(route.params.id)
    starCount.value = post.value.star_count || 0
    await Promise.all([
      loadComments(),
      store.fetchStarStatus(route.params.id).then(data => {
        isStarred.value = data.starred
        starCount.value = data.starCount
      })
    ])
  } finally {
    loading.value = false
  }
})

async function doToggleStar() {
  if (starring.value) return
  starring.value = true
  try {
    const data = await store.toggleStar(route.params.id)
    isStarred.value = data.starred
    starCount.value = data.starCount
  } finally {
    starring.value = false
  }
}

async function loadComments() {
  loadingComments.value = true
  try {
    const res = await axios.get(`/api/posts/${route.params.id}/comments`)
    comments.value = res.data.data
  } finally {
    loadingComments.value = false
  }
}

async function submitComment() {
  if (!newComment.value.content.trim()) return
  submittingComment.value = true
  try {
    const res = await axios.post(`/api/posts/${route.params.id}/comments`, {
      author: newComment.value.author || '匿名',
      content: newComment.value.content
    })
    if (res.data.success) {
      localStorage.setItem('lastAuthor', newComment.value.author)
      comments.value.push(res.data.data)
      newComment.value.content = ''
    }
  } finally {
    submittingComment.value = false
  }
}

async function deleteComment(id) {
  if (!confirm('确认删除这条评论？')) return
  await axios.delete(`/api/comments/${id}`)
  comments.value = comments.value.filter(c => c.id !== id)
}

function getCatIcon(name) {
  const found = store.categories.find(c => c.name === name)
  return found?.icon || '📄'
}

function getCatStyle(name) {
  const found = store.categories.find(c => c.name === name)
  const color = found?.color || '#4f46e5'
  return { background: color + '18', color, border: `1px solid ${color}40` }
}

function parseTags(tagsStr) {
  return (tagsStr || '').split(/[,，]/).map(t => t.trim()).filter(Boolean)
}

function formatFullDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  })
}

function formatDate(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  const now = new Date()
  const diff = now - date
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  return date.toLocaleDateString('zh-CN')
}

function gotoCategory() {
  store.setCategory(post.value.category)
  router.push('/')
}

async function openShareDialog() {
  showShareDialog.value = true
  await nextTick()
  // 生成二维码
  if (qrCanvasRef.value && shareUrl.value) {
    renderQrCode(shareUrl.value, qrCanvasRef.value)
  }
  // 自动选中链接文本
  setTimeout(() => {
    shareUrlRef.value?.select()
  }, 100)
}

function copyShareUrl() {
  if (!shareUrlRef.value) return
  shareUrlRef.value.select()
  navigator.clipboard.writeText(shareUrl.value).then(() => {
    // 简单提示
    const btn = document.activeElement
    if (btn) btn.textContent = '✅ 已复制'
    setTimeout(() => { if (btn) btn.textContent = '复制链接' }, 1500)
  }).catch(() => {
    // fallback：execCommand
    document.execCommand('copy')
  })
}

/**
 * 在 canvas 上绘制二维码（轻量实现，不依赖外部库）
 * 使用 QR Code 生成算法
 */
function renderQrCode(text, canvas) {
  // 使用已导入的 qrcode 包生成本地二维码，无需外部 API
  toDataURL(text, { width: 160, margin: 1, color: { dark: '#1e293b', light: '#ffffff' } })
    .then(url => {
      const img = new Image()
      img.onload = () => {
        const ctx = canvas.getContext('2d')
        canvas.width = 160
        canvas.height = 160
        ctx.drawImage(img, 0, 0, 160, 160)
      }
      img.src = url
    })
    .catch(() => {
      // 降级：用免费 API（如果内网可访问）
      renderQrViaApi(text, canvas)
    })
}

function renderQrViaApi(text, canvas) {
  const ctx = canvas.getContext('2d')
  canvas.width = 160
  canvas.height = 160
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(text)}`
  img.onload = () => ctx.drawImage(img, 0, 0, 160, 160)
  img.onerror = () => {
    // 最终降级：显示链接文字
    ctx.fillStyle = '#f1f5f9'
    ctx.fillRect(0, 0, 160, 160)
    ctx.fillStyle = '#64748b'
    ctx.font = '12px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('二维码生成失败', 80, 80)
  }
}

async function doDelete() {
  deleting.value = true
  try {
    await store.deletePost(post.value.id)
    router.push('/')
  } finally {
    deleting.value = false
    showDeleteDialog.value = false
  }
}

// ── 附件链接增强 ──────────────────────────────
watch(() => post.value?.content, async () => {
  await nextTick()
  enhanceFileLinks()
})

function enhanceFileLinks() {
  const container = document.querySelector('.md-body')
  if (!container) return
  container.querySelectorAll('a[href^="/uploads/"]').forEach(link => {
    if (link.dataset.enhanced) return
    link.dataset.enhanced = '1'
    link.classList.add('file-link')
    link.setAttribute('download', '')
    link.setAttribute('target', '_blank')
  })
}
</script>

<style scoped>
.loading-box { display: flex; justify-content: center; padding: 80px 0; }
.breadcrumb {
  display: flex; align-items: center; gap: 6px;
  font-size: .8rem; color: var(--text-muted); margin-bottom: 16px; flex-wrap: wrap;
}
.breadcrumb a, .btn-link {
  color: var(--text-secondary); background: none; border: none;
  cursor: pointer; font-size: .8rem; padding: 0;
}
.breadcrumb a:hover, .btn-link:hover { color: var(--primary); }
.breadcrumb .current { color: var(--text); }

.post-article { padding: 32px; }
.article-header { margin-bottom: 24px; }
.cat-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 12px; border-radius: 99px;
  font-size: .8rem; font-weight: 600; margin-bottom: 14px;
}
.article-title {
  font-size: 1.7rem; font-weight: 700; line-height: 1.3;
  margin-bottom: 16px; color: var(--text);
}
.article-meta {
  display: flex; flex-wrap: wrap; gap: 16px; align-items: center;
  font-size: .85rem; color: var(--text-secondary); margin-bottom: 14px;
}
.meta-item { display: flex; align-items: center; gap: 6px; }
.avatar-lg {
  width: 26px; height: 26px; border-radius: 50%;
  background: var(--primary); color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: .75rem; font-weight: 700;
}
.article-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.tag-pill {
  background: var(--bg); color: var(--text-secondary);
  padding: 3px 12px; border-radius: 99px; font-size: .8rem;
  border: 1px solid var(--border);
}
.divider { border: none; border-top: 1px solid var(--border); margin: 20px 0 28px; }
.article-body { font-size: .95rem; }

.action-bar {
  display: flex; justify-content: space-between; align-items: center;
  margin-top: 16px; margin-bottom: 20px;
}
.center-actions { flex: 1; display: flex; justify-content: center; }
.right-actions { display: flex; gap: 8px; }

/* Star 按钮 */
.btn-star {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 20px; border-radius: 99px; border: 2px solid var(--border);
  background: #fff; cursor: pointer; font-size: .9rem;
  transition: all .2s; color: var(--text-secondary);
  user-select: none;
}
.btn-star:hover { border-color: #f59e0b; color: #d97706; transform: scale(1.04); }
.btn-star.starred {
  border-color: #f59e0b; background: #fffbeb;
  color: #d97706; font-weight: 600;
}
.btn-star.starring { opacity: .7; cursor: not-allowed; transform: none; }
.star-icon { font-size: 1.1rem; transition: transform .3s; }
.btn-star.starred .star-icon { animation: star-pop .35s cubic-bezier(.36,.07,.19,.97); }
@keyframes star-pop {
  0%   { transform: scale(1); }
  40%  { transform: scale(1.5) rotate(-10deg); }
  70%  { transform: scale(.9) rotate(5deg); }
  100% { transform: scale(1); }
}
.star-label { font-size: .875rem; }
.star-count {
  background: #f59e0b; color: #fff;
  font-size: .75rem; font-weight: 700;
  padding: 1px 8px; border-radius: 99px; min-width: 20px; text-align: center;
}
.star-badge {
  background: linear-gradient(135deg, #f59e0b, #ef4444);
  color: #fff; font-size: .7rem; font-weight: 700;
  padding: 1px 7px; border-radius: 99px; letter-spacing: .03em;
}

/* 评论区 */
.comment-section { padding: 28px; }
.comment-title {
  font-size: 1.1rem; font-weight: 700; margin-bottom: 20px;
  display: flex; align-items: center; gap: 8px;
}
.comment-count {
  background: var(--primary); color: #fff;
  font-size: .75rem; padding: 1px 8px; border-radius: 99px;
}

.comment-form { background: var(--bg); border-radius: var(--radius-sm); padding: 16px; margin-bottom: 24px; }
.comment-form-row { display: flex; gap: 10px; align-items: flex-start; }
.comment-textarea { flex: 1; min-height: 80px !important; resize: vertical; }
.comment-form-footer {
  display: flex; justify-content: space-between; align-items: center; margin-top: 8px;
}
.word-hint { font-size: .78rem; color: var(--text-muted); }

.no-comments { text-align: center; color: var(--text-muted); padding: 30px 0; font-size: .9rem; }

.comment-list { display: flex; flex-direction: column; gap: 16px; }
.comment-item { display: flex; gap: 12px; }
.comment-avatar {
  width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0;
  background: var(--primary); color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: .85rem; font-weight: 700;
}
.comment-body { flex: 1; }
.comment-meta {
  display: flex; align-items: center; gap: 10px; margin-bottom: 6px;
}
.comment-author { font-size: .875rem; color: var(--text); }
.comment-date { font-size: .78rem; color: var(--text-muted); }
.comment-del {
  margin-left: auto; background: none; border: none;
  color: var(--text-muted); cursor: pointer; font-size: .75rem;
  padding: 2px 6px; border-radius: 4px; transition: all .15s; opacity: 0.6;
}
.comment-del:hover { background: #fee2e2; color: var(--danger); opacity: 1; }
.comment-content {
  font-size: .875rem; line-height: 1.6; color: var(--text);
  background: var(--bg); padding: 10px 14px; border-radius: 0 8px 8px 8px;
  white-space: pre-wrap; word-break: break-word;
}

/* 弹窗 */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,.5);
  display: flex; align-items: center; justify-content: center; z-index: 200;
}
.modal-box {
  background: #fff; border-radius: var(--radius); padding: 32px;
  max-width: 400px; width: 90%; text-align: center;
}
.modal-icon { font-size: 2.5rem; margin-bottom: 12px; }
.modal-box h3 { font-size: 1.2rem; margin-bottom: 8px; }
.modal-box p { color: var(--text-secondary); font-size: .9rem; margin-bottom: 24px; }
.modal-actions { display: flex; gap: 10px; justify-content: center; }

@media (max-width: 640px) {
  .post-article { padding: 20px; }
  .article-title { font-size: 1.3rem; }
  .comment-form-row { flex-direction: column; }
}

/* 分享弹窗 */
.share-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.share-header h3 { font-size: 1.4rem; font-weight: 700; margin: 0; }
.share-close {
  background: none; border: none; font-size: 1.1rem; cursor: pointer;
  color: var(--text-muted); padding: 4px 8px; border-radius: 4px;
}
.share-close:hover { background: var(--bg); color: var(--text); }
.share-url-row { display: flex; gap: 8px; margin-bottom: 16px; }
.share-url-input { flex: 1; font-size: .85rem; }
.share-qr {
  display: flex; flex-direction: column; align-items: center;
  padding: 16px; background: var(--bg); border-radius: var(--radius-sm);
  margin-bottom: 12px;
}
.qr-canvas { border-radius: 4px; }
.qr-hint { font-size: .78rem; color: var(--text-muted); margin-top: 8px; }
.share-tips { font-size: .78rem; color: var(--text-muted); text-align: center; }

/* 附件下载卡片 */
:deep(.md-body a.file-link) {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  margin: 6px 0;
  border: 1px solid var(--border, #e5e7eb);
  border-radius: 8px;
  background: var(--bg, #f9fafb);
  text-decoration: none;
  color: var(--text, #1f2937);
  font-size: 14px;
  transition: border-color .15s, box-shadow .15s;
}
:deep(.md-body a.file-link:hover) {
  border-color: var(--primary, #4f46e5);
  box-shadow: 0 0 0 3px rgba(79,70,229,.1);
}
</style>
