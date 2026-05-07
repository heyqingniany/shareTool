import { defineStore } from 'pinia'
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

// 获取或生成本机唯一用户标识（存在 localStorage）
function getUserKey() {
  let key = localStorage.getItem('sharetool_userkey')
  if (!key) {
    key = 'u_' + Math.random().toString(36).slice(2) + Date.now().toString(36)
    localStorage.setItem('sharetool_userkey', key)
  }
  return key
}

// 检查浏览器是否支持通知
function notifSupported() {
  return 'Notification' in window
}

export const useShareStore = defineStore('share', {
  state: () => ({
    posts: [],
    total: 0,
    categories: [],
    stats: null,
    currentCategory: 'all',
    searchKeyword: '',
    page: 1,
    pageSize: 10,
    loading: false,
    notifications: [],   // 未读新内容（页面内通知条）
    lastCheckTime: localStorage.getItem('lastCheckTime') || null,
    showFeaturedOnly: false,   // 是否只看精选
    userKey: getUserKey(),
    // 通知权限：'default'未决定/'granted'已授权/'denied'已拒绝
    notifPermission: notifSupported() ? Notification.permission : 'denied',
  }),

  actions: {
    async fetchCategories() {
      const res = await api.get('/categories')
      this.categories = res.data.data
    },

    async fetchPosts() {
      this.loading = true
      try {
        const res = await api.get('/posts', {
          params: {
            category: this.currentCategory,
            page: this.page,
            pageSize: this.pageSize,
            search: this.searchKeyword,
            featured: this.showFeaturedOnly ? '1' : ''
          }
        })
        this.posts = res.data.data
        this.total = res.data.total
      } finally {
        this.loading = false
      }
    },

    async fetchStats() {
      const res = await api.get('/stats')
      this.stats = res.data.data
    },

    async fetchPost(id) {
      const res = await api.get(`/posts/${id}`)
      return res.data.data
    },

    async publishPost(postData) {
      const res = await api.post('/posts', postData)
      return res.data
    },

    async updatePost(id, postData) {
      const res = await api.put(`/posts/${id}`, postData)
      return res.data
    },

    async deletePost(id) {
      await api.delete(`/posts/${id}`)
      await this.fetchPosts()
    },

    async addCategory(data) {
      const res = await api.post('/categories', data)
      await this.fetchCategories()
      return res.data
    },

    async deleteCategory(id) {
      await api.delete(`/categories/${id}`)
      await this.fetchCategories()
    },

    // 获取某篇文章的 star 状态
    async fetchStarStatus(postId) {
      const res = await api.get(`/posts/${postId}/star`, { params: { userKey: this.userKey } })
      return res.data.data
    },

    // 切换 star
    async toggleStar(postId) {
      const res = await api.post(`/posts/${postId}/star`, { userKey: this.userKey })
      return res.data.data
    },

    // 切换精选筛选
    toggleFeatured() {
      this.showFeaturedOnly = !this.showFeaturedOnly
      this.page = 1
      this.fetchPosts()
    },

    // 轮询检查新内容（每60秒一次）
    async checkNewPosts() {
      try {
        const res = await api.get('/posts/latest', {
          params: { since: this.lastCheckTime }
        })
        const newPosts = res.data.data
        if (newPosts.length > 0 && this.lastCheckTime) {
          this.notifications = newPosts
          // 发送浏览器系统通知
          this.sendBrowserNotification(newPosts[0])
        }
        // 更新检查时间
        const newTime = new Date().toISOString()
        this.lastCheckTime = newTime
        localStorage.setItem('lastCheckTime', newTime)
      } catch (e) {
        // 忽略网络错误
      }
    },

    clearNotifications() {
      this.notifications = []
    },

    // 发送浏览器系统通知（不依赖任何UI）
    sendBrowserNotification(post) {
      if (this.notifPermission !== 'granted') return
      try {
        // 优先使用 Electron 原生通知（支持点击跳转）
        if (window.electronAPI) {
          const n = new Notification('📢 ShareTool 有新文章', {
            body: `${post.title} - ${post.author}`,
            tag: 'sharetool-newpost',
          })
          n.onclick = () => window.electronAPI.notifyNotificationClicked(post.id)
          setTimeout(() => n.close(), 5000)
        } else if (notifSupported()) {
          // 降级为浏览器 Notification
          const n = new Notification('📢 ShareTool 有新文章', {
            body: `${post.title} - ${post.author}`,
            icon: '/favicon.ico',
            tag: 'sharetool-newpost',
          })
          n.onclick = () => {
            window.focus()
            window.location.href = `/post/${post.id}`
            n.close()
          }
          setTimeout(() => n.close(), 5000)
        }
      } catch (e) {
        // 某些浏览器禁用了 Notification
      }
    },

    // 请求浏览器通知权限
    async requestNotifPermission() {
      if (!notifSupported()) return 'denied'
      const perm = await Notification.requestPermission()
      this.notifPermission = perm
      return perm
    },

    setCategory(cat) {
      this.currentCategory = cat
      this.showFeaturedOnly = false
      this.page = 1
      this.fetchPosts()
    },

    setSearch(keyword) {
      this.searchKeyword = keyword
      this.page = 1
      this.fetchPosts()
    },

    setPage(p) {
      this.page = p
      this.fetchPosts()
    }
  }
})
