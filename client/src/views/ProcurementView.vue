<template>
  <div class="procurement-view">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">📦 采购入库记录</h1>
        <span class="sub-title">物品采购与入库管理</span>
      </div>
      <button class="btn btn-primary" @click="openForm(null)">＋ 新增入库</button>
    </div>

    <!-- 统计卡片 -->
    <div class="stat-cards" v-if="stats">
      <div class="stat-card-item">
        <div class="sc-icon">📋</div>
        <div class="sc-info">
          <div class="sc-label">总记录数</div>
          <div class="sc-value">{{ stats.total }}</div>
        </div>
      </div>
      <div class="stat-card-item">
        <div class="sc-icon">💰</div>
        <div class="sc-info">
          <div class="sc-label">总金额</div>
          <div class="sc-value">¥{{ formatMoney(stats.totalAmount) }}</div>
        </div>
      </div>
      <div class="stat-card-item" v-for="s in (stats.byStatus || [])" :key="s.status">
        <div class="sc-icon">{{ statusIcon(s.status) }}</div>
        <div class="sc-info">
          <div class="sc-label">{{ s.status }}</div>
          <div class="sc-value">{{ s.count }} 条</div>
        </div>
      </div>
    </div>

    <!-- 筛选工具栏 -->
    <div class="card filter-bar">
      <div class="filter-row">
        <div class="filter-item">
          <label>关键词搜索</label>
          <div class="search-input-wrap">
            <input v-model="filter.search" class="form-input" placeholder="物品名/供应商/采购人/单号..."
              @keyup.enter="doSearch" style="width:220px" />
            <button class="btn btn-primary btn-sm" @click="doSearch">搜索</button>
          </div>
        </div>
        <div class="filter-item">
          <label>物品分类</label>
          <select v-model="filter.category" class="form-select" style="width:130px" @change="doSearch">
            <option value="">全部分类</option>
            <option v-for="c in procCategories" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div class="filter-item">
          <label>状态</label>
          <select v-model="filter.status" class="form-select" style="width:110px" @change="doSearch">
            <option value="">全部状态</option>
            <option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="filter-item">
          <label>日期范围</label>
          <div class="date-range">
            <input type="date" v-model="filter.dateFrom" class="form-input" style="width:140px" @change="doSearch" />
            <span>至</span>
            <input type="date" v-model="filter.dateTo" class="form-input" style="width:140px" @change="doSearch" />
          </div>
        </div>
        <button class="btn btn-ghost btn-sm" @click="resetFilter">重置</button>
      </div>
      <div class="filter-result-hint" v-if="total > 0">
        共 <strong>{{ total }}</strong> 条记录，合计金额 <strong class="money">¥{{ formatMoney(totalAmount) }}</strong>
      </div>
    </div>

    <!-- 数据表格 -->
    <div class="card table-card">
      <div v-if="loading" class="loading-box"><div class="spinner"></div></div>
      <div v-else-if="list.length === 0" class="empty-state">
        <div class="icon">📭</div>
        <p>暂无入库记录</p>
      </div>
      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>日期</th>
              <th>物品名称</th>
              <th>规格</th>
              <th>分类</th>
              <th>数量</th>
              <th>单价</th>
              <th>总金额</th>
              <th>供应商</th>
              <th>采购人</th>
              <th>仓库</th>
              <th>状态</th>
              <th>备注</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in list" :key="row.id" class="table-row">
              <td class="td-date">{{ row.purchase_date }}</td>
              <td class="td-name">
                <div class="item-name">{{ row.item_name }}</div>
                <div class="order-no" v-if="row.order_no">单号: {{ row.order_no }}</div>
              </td>
              <td class="td-spec">{{ row.spec || '—' }}</td>
              <td><span class="cat-badge-sm">{{ row.category }}</span></td>
              <td class="td-qty">{{ row.quantity }} {{ row.unit }}</td>
              <td class="td-price">¥{{ formatMoney(row.unit_price) }}</td>
              <td class="td-total"><strong>¥{{ formatMoney(row.total_price) }}</strong></td>
              <td>{{ row.supplier || '—' }}</td>
              <td>{{ row.purchaser || '—' }}</td>
              <td>{{ row.warehouse || '—' }}</td>
              <td>
                <span class="status-badge" :class="statusClass(row.status)">
                  {{ statusIcon(row.status) }} {{ row.status }}
                </span>
              </td>
              <td class="td-remark" :title="row.remark">{{ row.remark || '—' }}</td>
              <td class="td-actions">
                <button class="btn btn-ghost btn-sm" @click="openForm(row)">编辑</button>
                <button class="btn btn-danger btn-sm" @click="confirmDelete(row)">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页 -->
      <div class="pagination" v-if="total > pageSize" style="margin-top:20px">
        <button class="page-btn" :disabled="page <= 1" @click="gotoPage(page - 1)">‹</button>
        <button v-for="p in pageList" :key="p" class="page-btn" :class="{ active: p === page }" @click="gotoPage(p)">{{ p }}</button>
        <button class="page-btn" :disabled="page >= totalPages" @click="gotoPage(page + 1)">›</button>
      </div>
    </div>

    <!-- 新增/编辑弹窗 -->
    <Transition name="fade">
      <div v-if="showForm" class="modal-overlay" @click.self="showForm = false">
        <div class="modal-box form-modal">
          <div class="modal-head">
            <h3>{{ editId ? '编辑入库记录' : '新增入库记录' }}</h3>
            <button class="close-btn" @click="showForm = false">✕</button>
          </div>

          <div class="modal-body">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">物品名称 <span class="required">*</span></label>
                <input v-model="formData.item_name" class="form-input" placeholder="如：打印纸 A4" required />
              </div>
              <div class="form-group">
                <label class="form-label">物品分类</label>
                <input v-model="formData.category" class="form-input" list="cat-list" placeholder="如：办公用品" />
                <datalist id="cat-list">
                  <option v-for="c in procCategories" :key="c" :value="c" />
                  <option value="办公用品" /><option value="IT设备" /><option value="耗材" /><option value="工具" /><option value="其他" />
                </datalist>
              </div>
              <div class="form-group">
                <label class="form-label">规格型号</label>
                <input v-model="formData.spec" class="form-input" placeholder="如：500张/包" />
              </div>
              <div class="form-group">
                <label class="form-label">采购日期 <span class="required">*</span></label>
                <input type="date" v-model="formData.purchase_date" class="form-input" required />
              </div>
              <div class="form-group">
                <label class="form-label">数量 <span class="required">*</span></label>
                <div class="input-with-unit">
                  <input type="number" v-model.number="formData.quantity" class="form-input" min="0" step="any" placeholder="0" @input="calcTotal" />
                  <input v-model="formData.unit" class="form-input unit-input" placeholder="个" maxlength="6" list="unit-list" />
                  <datalist id="unit-list">
                    <option value="个" /><option value="台" /><option value="套" /><option value="箱" />
                    <option value="包" /><option value="张" /><option value="米" /><option value="升" />
                  </datalist>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">单价（元）</label>
                <input type="number" v-model.number="formData.unit_price" class="form-input" min="0" step="0.01" placeholder="0.00" @input="calcTotal" />
              </div>
              <div class="form-group">
                <label class="form-label">总金额（元）</label>
                <input type="number" v-model.number="formData.total_price" class="form-input" min="0" step="0.01" placeholder="自动计算" />
              </div>
              <div class="form-group">
                <label class="form-label">采购单号</label>
                <input v-model="formData.order_no" class="form-input" placeholder="可选" />
              </div>
              <div class="form-group">
                <label class="form-label">供应商</label>
                <input v-model="formData.supplier" class="form-input" placeholder="供应商名称" />
              </div>
              <div class="form-group">
                <label class="form-label">采购人</label>
                <input v-model="formData.purchaser" class="form-input" placeholder="采购负责人" />
              </div>
              <div class="form-group">
                <label class="form-label">入库仓库</label>
                <input v-model="formData.warehouse" class="form-input" placeholder="如：A仓库" />
              </div>
              <div class="form-group">
                <label class="form-label">状态</label>
                <select v-model="formData.status" class="form-select">
                  <option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <div class="form-group full-width">
              <label class="form-label">备注</label>
              <textarea v-model="formData.remark" class="form-textarea" rows="2" placeholder="其他说明..." style="min-height:64px"></textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-ghost" @click="showForm = false">取消</button>
            <button class="btn btn-primary" @click="submitForm" :disabled="formSubmitting">
              {{ formSubmitting ? '保存中...' : '保存入库' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 删除确认 -->
    <Transition name="fade">
      <div v-if="showDelConfirm" class="modal-overlay" @click.self="showDelConfirm = false">
        <div class="modal-box" style="max-width:380px;text-align:center">
          <div style="font-size:2.5rem;margin-bottom:12px">⚠️</div>
          <h3>确认删除？</h3>
          <p style="color:var(--text-secondary);margin:10px 0 24px">删除"{{ delTarget?.item_name }}"的入库记录，此操作不可撤销。</p>
          <div style="display:flex;gap:10px;justify-content:center">
            <button class="btn btn-ghost" @click="showDelConfirm = false">取消</button>
            <button class="btn btn-danger" @click="doDelete">确认删除</button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'

const list = ref([])
const stats = ref(null)
const procCategories = ref([])
const loading = ref(false)
const total = ref(0)
const totalAmount = ref(0)
const page = ref(1)
const pageSize = 15
const totalPages = computed(() => Math.ceil(total.value / pageSize))
const pageList = computed(() => {
  const pages = []
  const cur = page.value
  const t = totalPages.value
  for (let i = Math.max(1, cur - 2); i <= Math.min(t, cur + 2); i++) pages.push(i)
  return pages
})

const filter = ref({ search: '', category: '', status: '', dateFrom: '', dateTo: '' })
const statusOptions = ['已入库', '待入库', '已退货', '部分入库']

const showForm = ref(false)
const editId = ref(null)
const formSubmitting = ref(false)
const formData = ref(emptyForm())
const showDelConfirm = ref(false)
const delTarget = ref(null)

function emptyForm() {
  return {
    item_name: '', category: '其他', spec: '',
    quantity: '', unit: '个', unit_price: 0, total_price: 0,
    supplier: '', purchaser: '', warehouse: '',
    remark: '', status: '已入库', order_no: '',
    purchase_date: new Date().toISOString().slice(0, 10)
  }
}

function calcTotal() {
  if (formData.value.quantity && formData.value.unit_price) {
    formData.value.total_price = +(formData.value.quantity * formData.value.unit_price).toFixed(2)
  }
}

function formatMoney(n) {
  if (!n && n !== 0) return '0.00'
  return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function statusIcon(s) {
  const map = { '已入库': '✅', '待入库': '⏳', '已退货': '↩️', '部分入库': '🔶' }
  return map[s] || '📦'
}

function statusClass(s) {
  const map = { '已入库': 'st-done', '待入库': 'st-pending', '已退货': 'st-return', '部分入库': 'st-partial' }
  return map[s] || ''
}

async function loadList() {
  loading.value = true
  try {
    const res = await axios.get('/api/procurement', {
      params: { page: page.value, pageSize, ...filter.value }
    })
    list.value = res.data.data
    total.value = res.data.total
    totalAmount.value = res.data.totalAmount
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  const res = await axios.get('/api/procurement/meta/stats')
  stats.value = res.data.data
}

async function loadCategories() {
  const res = await axios.get('/api/procurement/meta/categories')
  procCategories.value = res.data.data
}

function doSearch() {
  page.value = 1
  loadList()
}

function resetFilter() {
  filter.value = { search: '', category: '', status: '', dateFrom: '', dateTo: '' }
  page.value = 1
  loadList()
}

function gotoPage(p) {
  page.value = p
  loadList()
}

function openForm(row) {
  if (row) {
    editId.value = row.id
    formData.value = { ...row }
  } else {
    editId.value = null
    formData.value = emptyForm()
  }
  showForm.value = true
}

async function submitForm() {
  const { item_name, quantity, purchase_date } = formData.value
  if (!item_name || quantity === '' || !purchase_date) {
    alert('物品名称、数量、日期为必填项')
    return
  }
  formSubmitting.value = true
  try {
    if (editId.value) {
      await axios.put(`/api/procurement/${editId.value}`, formData.value)
    } else {
      await axios.post('/api/procurement', formData.value)
    }
    showForm.value = false
    await loadList()
    await loadStats()
    await loadCategories()
  } catch (e) {
    alert('保存失败：' + (e.response?.data?.message || e.message))
  } finally {
    formSubmitting.value = false
  }
}

function confirmDelete(row) {
  delTarget.value = row
  showDelConfirm.value = true
}

async function doDelete() {
  await axios.delete(`/api/procurement/${delTarget.value.id}`)
  showDelConfirm.value = false
  delTarget.value = null
  await loadList()
  await loadStats()
}

onMounted(async () => {
  await Promise.all([loadList(), loadStats(), loadCategories()])
})
</script>

<style scoped>
.page-header {
  display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;
}
.page-title-area { display: flex; align-items: baseline; gap: 10px; }
.page-title { font-size: 1.4rem; font-weight: 700; }
.sub-title { font-size: .875rem; color: var(--text-muted); }

/* 统计卡片 */
.stat-cards {
  display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: 20px;
}
.stat-card-item {
  background: #fff; border-radius: var(--radius); padding: 16px 20px;
  display: flex; align-items: center; gap: 14px;
  box-shadow: var(--shadow); min-width: 150px; flex: 1;
}
.sc-icon { font-size: 1.8rem; }
.sc-label { font-size: .78rem; color: var(--text-muted); margin-bottom: 2px; }
.sc-value { font-size: 1.2rem; font-weight: 700; color: var(--text); }

/* 筛选栏 */
.filter-bar { padding: 16px 20px 12px; margin-bottom: 16px; }
.filter-row { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-end; }
.filter-item { display: flex; flex-direction: column; gap: 4px; }
.filter-item label { font-size: .78rem; color: var(--text-muted); font-weight: 500; }
.search-input-wrap { display: flex; gap: 6px; }
.date-range { display: flex; align-items: center; gap: 6px; font-size: .875rem; color: var(--text-muted); }
.filter-result-hint { margin-top: 10px; font-size: .85rem; color: var(--text-secondary); }
.filter-result-hint strong { color: var(--text); }
.money { color: var(--success); }

/* 表格 */
.table-card { padding: 0; overflow: hidden; }
.loading-box { display: flex; justify-content: center; padding: 60px 0; }
.table-wrap { overflow-x: auto; }
.data-table {
  width: 100%; border-collapse: collapse; font-size: .82rem;
}
.data-table th {
  background: var(--bg); padding: 10px 12px; text-align: left;
  font-size: .78rem; font-weight: 600; color: var(--text-muted);
  border-bottom: 1px solid var(--border); white-space: nowrap;
}
.data-table td {
  padding: 10px 12px; border-bottom: 1px solid var(--border);
  vertical-align: top;
}
.table-row:hover { background: #f9fafb; }
.table-row:last-child td { border-bottom: none; }

.td-date { white-space: nowrap; color: var(--text-secondary); }
.td-name { min-width: 120px; }
.item-name { font-weight: 500; color: var(--text); }
.order-no { font-size: .72rem; color: var(--text-muted); margin-top: 2px; }
.td-spec { color: var(--text-secondary); }
.td-qty { white-space: nowrap; }
.td-price, .td-total { white-space: nowrap; text-align: right; }
.td-total strong { color: var(--success); }
.td-remark { max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-secondary); }
.td-actions { white-space: nowrap; }

.cat-badge-sm {
  background: var(--primary-light); color: var(--primary);
  padding: 2px 8px; border-radius: 99px; font-size: .72rem; font-weight: 500;
  white-space: nowrap;
}

.status-badge {
  display: inline-block; padding: 2px 8px; border-radius: 99px;
  font-size: .72rem; font-weight: 600; white-space: nowrap;
}
.st-done { background: #d1fae5; color: #065f46; }
.st-pending { background: #fef3c7; color: #92400e; }
.st-return { background: #fee2e2; color: #991b1b; }
.st-partial { background: #fde8d8; color: #9a3412; }

/* 弹窗表单 */
.form-modal { max-width: 800px; width: 95%; max-height: 88vh; display: flex; flex-direction: column; }
.modal-head {
  display: flex; justify-content: space-between; align-items: center;
  padding: 20px 24px; border-bottom: 1px solid var(--border);
}
.modal-head h3 { font-size: 1.1rem; }
.close-btn {
  background: none; border: none; font-size: 1rem; cursor: pointer;
  color: var(--text-muted); padding: 4px 8px; border-radius: 4px;
}
.close-btn:hover { background: var(--border); }
.modal-body { padding: 20px 24px; overflow-y: auto; flex: 1; }
.form-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 14px;
}
.full-width { grid-column: 1 / -1; }
.input-with-unit { display: flex; gap: 6px; }
.unit-input { width: 60px !important; flex-shrink: 0; }
.modal-footer {
  padding: 16px 24px; border-top: 1px solid var(--border);
  display: flex; justify-content: flex-end; gap: 10px;
}

.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,.5);
  display: flex; align-items: center; justify-content: center; z-index: 200;
}
.modal-box {
  background: #fff; border-radius: var(--radius);
  box-shadow: var(--shadow-lg); width: 90%;
  padding: 32px;
}
.modal-box h3 { font-size: 1.1rem; margin-bottom: 8px; }

@media (max-width: 640px) {
  .form-grid { grid-template-columns: 1fr; }
  .stat-cards { gap: 10px; }
}
</style>
