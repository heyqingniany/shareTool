import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/HomeView.vue')
  },
  {
    path: '/post/:id',
    name: 'PostDetail',
    component: () => import('../views/PostDetailView.vue')
  },
  {
    path: '/publish',
    name: 'Publish',
    component: () => import('../views/PublishView.vue')
  },
  {
    path: '/edit/:id',
    name: 'Edit',
    component: () => import('../views/PublishView.vue')
  },
  {
    path: '/category/:name',
    name: 'Category',
    component: () => import('../views/HomeView.vue')
  },
  {
    path: '/procurement',
    name: 'Procurement',
    component: () => import('../views/ProcurementView.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

export default router
