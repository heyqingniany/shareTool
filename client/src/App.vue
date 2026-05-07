<template>
  <div id="app-root">
    <!-- 顶部导航 -->
    <header class="app-header">
      <div class="container header-inner">
        <router-link to="/" class="logo">
          <span class="logo-icon">📡</span>
          <span class="logo-text">ShareTool</span>
          <span class="logo-sub">团队知识共享</span>
        </router-link>

        <div class="header-actions">
          <div class="search-box">
            <span class="search-icon">🔍</span>
            <input
              v-model="searchInput"
              @keyup.enter="doSearch"
              placeholder="搜索文章..."
              class="search-input"
            />
          </div>
          <router-link to="/publish" class="btn btn-primary">
            ✏️ 发布分享
          </router-link>
        </div>
      </div>
    </header>

    <!-- 新内容通知条 -->
    <Transition name="slide-down">
      <div v-if="store.notifications.length > 0" class="notification-bar">
        <span class="notif-icon">🔔</span>
        <span>有 <strong>{{ store.notifications.length }}</strong> 条新内容：
          <router-link :to="`/post/${store.notifications[0].id}`" @click="store.clearNotifications()">
            {{ store.notifications[0].title }}
          </router-link>
          <span v-if="store.notifications.length > 1"> 等</span>
        </span>
        <button class="notif-close" @click="store.clearNotifications()">✕</button>
      </div>
    </Transition>

    <!-- 主内容区 -->
    <main class="app-main">
      <div class="container main-layout">
        <!-- 左侧边栏 -->
        <aside class="sidebar">
          <!-- 内容分类 -->
          <div class="card sidebar-card">
            <div class="sidebar-title">📂 内容分类</div>
            <nav class="category-nav">
              <button
                class="cat-item"
                :class="{ active: store.currentCategory === 'all' && $route.path === '/' }"
                @click="gotoAll"
              >
                <span class="cat-icon">🏠</span>
                <span class="cat-name">全部内容</span>
                <span class="cat-count">{{ store.stats?.totalPosts || 0 }}</span>
              </button>
              <button
                v-for="cat in store.categories"
                :key="cat.id"
                class="cat-item"
                :class="{ active: store.currentCategory === cat.name && $route.path === '/' }"
                @click="setCategory(cat.name)"
              >
                <span class="cat-icon">{{ cat.icon }}</span>
                <span class="cat-name">{{ cat.name }}</span>
                <span class="cat-count">{{ getCategoryCount(cat.name) }}</span>
              </button>
              <!-- 精选入口 -->
              <button
                class="cat-item featured-entry"
                :class="{ active: store.showFeaturedOnly }"
                @click="toggleFeatured"
              >
                <span class="cat-icon">⭐</span>
                <span class="cat-name">精选内容</span>
                <span class="cat-count" v-if="store.stats?.totalFeatured > 0">{{ store.stats.totalFeatured }}</span>
              </button>
            </nav>
          </div>

          <!-- 其他模块 -->
          <div class="card sidebar-card">
            <div class="sidebar-title">🗂️ 其他模块</div>
            <nav class="category-nav">
              <router-link to="/procurement" class="cat-item"
                :class="{ active: $route.path.startsWith('/procurement') }">
                <span class="cat-icon">📦</span>
                <span class="cat-name">采购入库记录</span>
              </router-link>
            </nav>
          </div>

          <!-- 统计卡片 -->
          <div class="card stat-card" v-if="store.stats">
            <div class="stat-title">📊 平台数据</div>
            <div class="stat-row">
              <span>总文章</span>
              <strong>{{ store.stats.totalPosts }}</strong>
            </div>
            <div class="stat-row">
              <span>总阅读</span>
              <strong>{{ store.stats.totalViews }}</strong>
            </div>
            <div class="stat-row">
              <span>总评论</span>
              <strong>{{ store.stats.totalComments || 0 }}</strong>
            </div>
            <div class="stat-row featured-row">
              <span>⭐ 精选文章</span>
              <strong style="color:#d97706">{{ store.stats.totalFeatured || 0 }}</strong>
            </div>
          </div>

          <!-- 通知订阅卡片 -->
          <div class="card notif-card">
            <div class="sidebar-title">🔔 文章通知</div>
            <!-- 未决定：显示订阅按钮 -->
            <div v-if="store.notifPermission === 'default'" class="notif-hint">
              <p>有新文章时收到浏览器通知</p>
              <button class="btn btn-sm btn-outline" @click="subscribeNotif">🔔 开启通知</button>
            </div>
            <!-- 已授权：显示激活状态 -->
            <div v-else-if="store.notifPermission === 'granted'" class="notif-active">
              <span class="notif-dot"></span>
              <span>通知已开启</span>
            </div>
            <!-- 已拒绝：提示如何开启 -->
            <div v-else class="notif-denied">
              <p>通知已被阻止，请在浏览器设置中开启：</p>
              <div class="notif-guide">
                <div>Chrome 设置 → 通知 → 允许 sharetool</div>
                <div>Edge 设置 → 权限 → 通知</div>
              </div>
            </div>
          </div>

          <!-- 首次访问引导提示 -->
          <Transition name="fade">
            <div v-if="showNotifTip" class="notif-tip-toast">
              <span>🔔</span>
              <span>开启通知，有新文章不再错过</span>
              <button @click="subscribeNotif">开启</button>
              <button class="tip-dismiss" @click="showNotifTip = false">稍后</button>
            </div>
          </Transition>
        </aside>

        <!-- 右侧内容 -->
        <div class="content-area">
          <RouterView />
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useShareStore } from './store'

const store = useShareStore()
const router = useRouter()
const route = useRoute()
const searchInput = ref('')
const showNotifTip = ref(false)
let pollTimer = null

async function subscribeNotif() {
  const perm = await store.requestNotifPermission()
  showNotifTip.value = false
  if (perm === 'granted') {
    // 授权成功后立即显示一条测试通知
    new Notification('🔔 通知已开启！', {
      body: '有新文章发布时，你会收到浏览器通知',
      tag: 'sharetool-welcome',
    })
  }
}

function doSearch() {
  store.setSearch(searchInput.value)
  if (route.path !== '/') router.push('/')
}

function gotoAll() {
  store.setCategory('all')
  router.push('/')
}

function setCategory(name) {
  store.setCategory(name)
  router.push('/')
}

function toggleFeatured() {
  store.toggleFeatured()
  router.push('/')
}

function getCategoryCount(name) {
  if (!store.stats) return 0
  const found = store.stats.byCategory?.find(c => c.category === name)
  return found ? found.count : 0
}

onMounted(async () => {
  await store.fetchCategories()
  await store.fetchStats()
  await store.fetchPosts()

  // 首次访问且未决定权限：3秒后弹出引导提示
  if (store.notifPermission === 'default') {
    setTimeout(() => { showNotifTip.value = true }, 3000)
  }

  pollTimer = setInterval(async () => {
    await store.checkNewPosts()
    await store.fetchStats()
  }, 60000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<style scoped>
.app-header {
  background: #fff; border-bottom: 1px solid var(--border);
  position: sticky; top: 0; z-index: 100;
  box-shadow: 0 1px 4px rgba(0,0,0,.06);
}
.header-inner {
  display: flex; align-items: center;
  justify-content: space-between; height: 60px; gap: 16px;
}
.logo { display: flex; align-items: center; gap: 8px; text-decoration: none; color: var(--text); }
.logo-icon { font-size: 1.5rem; }
.logo-text { font-size: 1.15rem; font-weight: 700; color: var(--primary); }
.logo-sub { font-size: .75rem; color: var(--text-muted); margin-left: 2px; }
.header-actions { display: flex; align-items: center; gap: 12px; }
.search-box {
  display: flex; align-items: center; gap: 8px;
  background: var(--bg); border: 1.5px solid var(--border);
  border-radius: 99px; padding: 6px 14px; transition: border-color .15s;
}
.search-box:focus-within { border-color: var(--primary); }
.search-icon { font-size: .9rem; }
.search-input {
  border: none; background: transparent; outline: none;
  font-size: .875rem; width: 180px; color: var(--text);
}

.notification-bar {
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: #fff; padding: 10px 20px;
  display: flex; align-items: center; gap: 10px; font-size: .875rem;
}
.notif-icon { font-size: 1.1rem; }
.notification-bar a { color: #c4b5fd; font-weight: 600; }
.notification-bar a:hover { color: #fff; }
.notif-close {
  margin-left: auto; background: rgba(255,255,255,.2);
  border: none; color: #fff; width: 24px; height: 24px;
  border-radius: 50%; cursor: pointer; font-size: .75rem;
  display: flex; align-items: center; justify-content: center;
}
.notif-close:hover { background: rgba(255,255,255,.35); }
.slide-down-enter-active, .slide-down-leave-active { transition: all .3s; }
.slide-down-enter-from, .slide-down-leave-to { transform: translateY(-100%); opacity: 0; }

.app-main { padding: 28px 0 60px; }
.main-layout {
  display: grid; grid-template-columns: 220px 1fr;
  gap: 24px; align-items: start;
}

.sidebar { display: flex; flex-direction: column; gap: 14px; position: sticky; top: 80px; }
.sidebar-card { padding: 14px 10px; }
.sidebar-title, .stat-title {
  font-size: .75rem; font-weight: 600; color: var(--text-muted);
  text-transform: uppercase; letter-spacing: .05em;
  margin-bottom: 8px; padding: 0 4px;
}
.category-nav { display: flex; flex-direction: column; gap: 2px; }
.cat-item {
  display: flex; align-items: center; gap: 8px;
  width: 100%; padding: 8px 10px; border-radius: 8px;
  border: none; background: transparent; cursor: pointer;
  text-align: left; font-size: .875rem; color: var(--text-secondary);
  transition: all .15s; text-decoration: none;
}
.cat-item:hover { background: var(--bg); color: var(--text); text-decoration: none; }
.cat-item.active { background: var(--primary-light); color: var(--primary); font-weight: 600; }
.cat-icon { font-size: 1rem; width: 20px; text-align: center; }
.cat-name { flex: 1; }
.cat-count {
  font-size: .75rem; background: var(--bg); color: var(--text-muted);
  padding: 1px 7px; border-radius: 99px;
}
.cat-item.active .cat-count { background: var(--primary); color: #fff; }

/* 精选入口特殊样式 */
.featured-entry { border-top: 1px solid var(--border); margin-top: 4px; padding-top: 10px; }
.featured-entry:hover { color: #d97706 !important; }
.featured-entry.active { background: #fffbeb !important; color: #d97706 !important; }
.featured-entry.active .cat-count { background: #f59e0b !important; color: #fff !important; }

.stat-card { padding: 14px; }
.stat-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 6px 0; font-size: .875rem; color: var(--text-secondary);
  border-bottom: 1px solid var(--border);
}
.stat-row:last-child { border: none; }
.stat-row strong { color: var(--text); font-size: 1rem; }

/* 通知订阅卡片 */
.notif-card { padding: 14px; }
.notif-hint { text-align: center; }
.notif-hint p { font-size: .8rem; color: var(--text-muted); margin-bottom: 10px; }
.btn-sm { padding: 5px 14px; font-size: .8rem; border-radius: 8px; cursor: pointer; }
.btn-outline {
  background: transparent; border: 1.5px solid var(--primary);
  color: var(--primary); font-weight: 600; width: 100%;
}
.btn-outline:hover { background: var(--primary); color: #fff; }
.notif-active {
  display: flex; align-items: center; gap: 8px;
  font-size: .85rem; color: #059669; font-weight: 500;
}
.notif-dot {
  width: 8px; height: 8px; background: #10b981;
  border-radius: 50%; box-shadow: 0 0 0 3px #d1fae5;
  animation: pulse-dot 2s infinite;
}
@keyframes pulse-dot {
  0%, 100% { box-shadow: 0 0 0 3px #d1fae5; }
  50% { box-shadow: 0 0 0 6px #d1fae5; }
}
.notif-denied { font-size: .8rem; color: var(--text-muted); }
.notif-denied p { margin-bottom: 6px; }
.notif-guide { font-size: .75rem; color: var(--text-muted); line-height: 1.7; }

/* 引导提示浮层 */
.notif-tip-toast {
  position: fixed; bottom: 24px; right: 24px;
  background: #1e1b4b; color: #fff;
  padding: 12px 16px; border-radius: 12px;
  display: flex; align-items: center; gap: 10px;
  font-size: .85rem; box-shadow: 0 4px 20px rgba(0,0,0,.3);
  z-index: 9999;
}
.notif-tip-toast button {
  background: #7c3aed; border: none; color: #fff;
  padding: 4px 12px; border-radius: 6px; cursor: pointer; font-weight: 600;
}
.notif-tip-toast button:hover { background: #6d28d9; }
.tip-dismiss { background: rgba(255,255,255,.15) !important; margin-left: 4px; }
.tip-dismiss:hover { background: rgba(255,255,255,.25) !important; }
.fade-enter-active, .fade-leave-active { transition: opacity .3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (max-width: 768px) {
  .main-layout { grid-template-columns: 1fr; }
  .sidebar { position: static; }
  .search-input { width: 120px; }
}
</style>
