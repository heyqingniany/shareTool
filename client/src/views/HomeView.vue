<template>
  <div class="home-view">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">
          <span v-if="store.showFeaturedOnly">⭐ 精选内容</span>
          <span v-else-if="store.currentCategory === 'all'">🏠 全部内容</span>
          <span v-else>{{ getCatIcon(store.currentCategory) }} {{ store.currentCategory }}</span>
        </h1>
        <span class="post-count">共 {{ store.total }} 篇</span>
        <button
          class="btn-featured-toggle"
          :class="{ active: store.showFeaturedOnly }"
          @click="store.toggleFeatured()"
          title="只看精选（Star ≥ 3 的文章）"
        >
          ⭐ {{ store.showFeaturedOnly ? '退出精选' : '只看精选' }}
        </button>
      </div>

      <!-- 搜索结果提示 -->
      <div v-if="store.searchKeyword" class="search-hint">
        搜索 "<strong>{{ store.searchKeyword }}</strong>" 的结果
        <button class="btn btn-ghost btn-sm" @click="clearSearch">✕ 清除</button>
      </div>
    </div>

    <!-- 加载中 -->
    <div v-if="store.loading" class="loading-box">
      <div class="spinner"></div>
    </div>

    <!-- 文章列表 -->
    <template v-else>
      <div v-if="store.posts.length === 0" class="empty-state">
        <div class="icon">📭</div>
        <p>暂无内容，快来发布第一篇分享吧！</p>
        <router-link to="/publish" class="btn btn-primary" style="margin-top:16px">
          ✏️ 发布分享
        </router-link>
      </div>

      <TransitionGroup name="slide-up" tag="div" class="post-list" v-else>
        <div
          v-for="post in store.posts"
          :key="post.id"
          class="post-card card"
          @click="$router.push(`/post/${post.id}`)"
        >
          <!-- 分类标签 -->
          <div class="post-meta-top">
            <span class="cat-badge" :style="getCatStyle(post.category)">
              {{ getCatIcon(post.category) }} {{ post.category }}
            </span>
            <div style="display:flex;align-items:center;gap:8px">
              <span v-if="post.star_count >= 3" class="featured-badge">⭐ 精选</span>
              <span class="post-date">{{ formatDate(post.created_at) }}</span>
            </div>
          </div>

          <!-- 标题 -->
          <h2 class="post-title">{{ post.title }}</h2>

          <!-- 摘要 -->
          <p class="post-summary">{{ stripMarkdown(post.summary) }}</p>

          <!-- 底部信息 -->
          <div class="post-footer">
            <span class="post-author">
              <span class="avatar">{{ post.author[0] }}</span>
              {{ post.author }}
            </span>
            <div class="post-tags" v-if="post.tags">
              <span v-for="tag in parseTags(post.tags)" :key="tag" class="tag tag-small">
                #{{ tag }}
              </span>
            </div>
            <span class="post-views">👁 {{ post.views }}</span>
            <span class="post-views" v-if="post.comment_count > 0">💬 {{ post.comment_count }}</span>
            <span class="post-views star-chip" v-if="post.star_count > 0">⭐ {{ post.star_count }}</span>
          </div>
        </div>
      </TransitionGroup>

      <!-- 分页 -->
      <div class="pagination" v-if="store.total > store.pageSize" style="margin-top:28px">
        <button class="page-btn" :disabled="store.page <= 1" @click="store.setPage(store.page - 1)">
          ‹
        </button>
        <button
          v-for="p in pageList"
          :key="p"
          class="page-btn"
          :class="{ active: p === store.page }"
          @click="store.setPage(p)"
        >
          {{ p }}
        </button>
        <button
          class="page-btn"
          :disabled="store.page >= totalPages"
          @click="store.setPage(store.page + 1)"
        >
          ›
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useShareStore } from '../store'
import { format } from '../utils/date'

const store = useShareStore()

const totalPages = computed(() => Math.ceil(store.total / store.pageSize))
const pageList = computed(() => {
  const pages = []
  const cur = store.page
  const total = totalPages.value
  for (let i = Math.max(1, cur - 2); i <= Math.min(total, cur + 2); i++) {
    pages.push(i)
  }
  return pages
})

function getCatIcon(name) {
  const map = {
    '技术文章': '📝', '公司公告': '📢', '工具推荐': '🛠️',
    '学习资源': '📚', '会议纪要': '📋', 'Bug经验': '🐛'
  }
  const found = store.categories.find(c => c.name === name)
  return found?.icon || map[name] || '📄'
}

function getCatStyle(name) {
  const found = store.categories.find(c => c.name === name)
  const color = found?.color || '#4f46e5'
  return {
    background: color + '18',
    color: color,
    border: `1px solid ${color}40`
  }
}

function formatDate(iso) {
  return format(iso)
}

function parseTags(tagsStr) {
  if (!tagsStr) return []
  return tagsStr.split(/[,，]/).map(t => t.trim()).filter(Boolean).slice(0, 3)
}

function stripMarkdown(text) {
  if (!text) return ''
  return text
    .replace(/#{1,6}\s/g, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/`(.+?)`/g, '$1')
    .replace(/\[(.+?)\]\(.+?\)/g, '$1')
    .replace(/[>\-*_~]/g, '')
    .trim()
    .slice(0, 150)
}

function clearSearch() {
  store.setSearch('')
}
</script>

<style scoped>
.page-header { margin-bottom: 20px; }
.page-title-area { display: flex; align-items: baseline; gap: 12px; margin-bottom: 8px; flex-wrap: wrap; }
.page-title { font-size: 1.4rem; font-weight: 700; }
.post-count { font-size: .875rem; color: var(--text-muted); }

/* 精选筛选按钮 */
.btn-featured-toggle {
  margin-left: auto; display: inline-flex; align-items: center; gap: 4px;
  padding: 4px 14px; border-radius: 99px;
  border: 1.5px solid #f59e0b; color: #d97706;
  background: #fffbeb; font-size: .8rem; font-weight: 600;
  cursor: pointer; transition: all .15s;
}
.btn-featured-toggle:hover { background: #fef3c7; }
.btn-featured-toggle.active { background: #f59e0b; color: #fff; border-color: #f59e0b; }

/* 精选徽章 */
.featured-badge {
  display: inline-flex; align-items: center; gap: 2px;
  background: linear-gradient(135deg, #fbbf24, #f59e0b);
  color: #fff; font-size: .7rem; font-weight: 700;
  padding: 2px 8px; border-radius: 99px;
}

/* star 数显示 */
.star-chip { color: #d97706 !important; font-weight: 600; }
.search-hint {
  display: flex; align-items: center; gap: 8px;
  font-size: .875rem; color: var(--text-secondary); margin-top: 4px;
}

.loading-box {
  display: flex; justify-content: center; padding: 60px 0;
}

.post-list { display: flex; flex-direction: column; gap: 14px; }

.post-card {
  cursor: pointer; transition: all .2s;
  border: 1.5px solid transparent;
}
.post-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--primary);
}

.post-meta-top {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 10px;
}
.cat-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 10px; border-radius: 99px;
  font-size: .75rem; font-weight: 600;
}
.post-date { font-size: .8rem; color: var(--text-muted); }

.post-title {
  font-size: 1.05rem; font-weight: 600; margin-bottom: 8px;
  color: var(--text); line-height: 1.4;
}
.post-card:hover .post-title { color: var(--primary); }

.post-summary {
  font-size: .875rem; color: var(--text-secondary);
  line-height: 1.6; margin-bottom: 14px;
  display: -webkit-box; -webkit-line-clamp: 2;
  -webkit-box-orient: vertical; overflow: hidden;
}

.post-footer {
  display: flex; align-items: center; gap: 12px;
  border-top: 1px solid var(--border); padding-top: 12px;
}
.post-author { display: flex; align-items: center; gap: 6px; font-size: .8rem; color: var(--text-secondary); }
.avatar {
  width: 22px; height: 22px; border-radius: 50%;
  background: var(--primary); color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: .7rem; font-weight: 700;
}
.post-tags { display: flex; gap: 4px; flex: 1; flex-wrap: wrap; }
.tag-small {
  background: var(--bg); color: var(--text-muted);
  padding: 1px 8px; font-size: .7rem; border-radius: 99px;
  border: 1px solid var(--border);
}
.post-views { margin-left: auto; font-size: .8rem; color: var(--text-muted); white-space: nowrap; }
</style>
