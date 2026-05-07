# 开发者文档

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端 | Vue 3 + Vite + Pinia | 单页应用，组件化开发 |
| 后端 | Express.js + better-sqlite3 | RESTful API + SQLite |
| 渲染 | markdown-it | Markdown 解析与渲染 |

## 项目结构

```
sharetool/
├── server/               # 后端
│   ├── index.js         # 主入口，所有 API 路由在此
│   ├── package.json
│   ├── sharetool.db     # SQLite 数据库（已 gitignore）
│   └── uploads/         # 用户上传文件（已 gitignore）
│
├── client/              # 前端
│   ├── src/
│   │   ├── views/       # 页面组件
│   │   │   ├── HomeView.vue         # 首页（文章列表）
│   │   │   ├── PostDetailView.vue   # 文章详情
│   │   │   ├── PublishView.vue      # 发布/编辑文章
│   │   │   ├── SearchView.vue        # 搜索结果
│   │   │   ├── ProcurementView.vue  # 采购管理
│   │   │   └── AboutView.vue         # 关于页
│   │   ├── store/       # Pinia store
│   │   │   └── posts.js # 文章状态管理
│   │   ├── router/       # Vue Router 配置
│   │   └── utils/       # 工具函数
│   ├── dist/             # Vite 构建产物（由 npm run build 生成）
│   └── package.json
│
├── start.bat           # Windows 启动脚本
├── run_build.bat        # 前端构建脚本
└── package.json         # 根目录无此文件（Monorepo 结构）
```

## 开发模式

需要两个终端：

```bash
# 终端 1：后端（热重载）
cd server
npm run dev

# 终端 2：前端开发服务（Vite HMR）
cd client
npm run dev
# 访问 http://localhost:5173
```

前端开发时调用 `http://localhost:3001/api/...` 的代理已配置好，无需修改 API 地址。

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/posts` | 获取文章列表（支持 `category`、`page`、`search` 参数） |
| GET | `/api/posts/:id` | 获取文章详情 |
| POST | `/api/posts` | 发布文章 |
| PUT | `/api/posts/:id` | 更新文章 |
| DELETE | `/api/posts/:id` | 删除文章 |
| GET | `/api/posts/latest?since=<ISO时间>` | 获取最新文章（轮询通知用） |
| POST | `/api/upload/file` | 上传附件（支持 PDF/Word/Excel 等） |
| GET | `/api/categories` | 获取所有分类 |
| POST | `/api/categories` | 新增分类 |
| DELETE | `/api/categories/:name` | 删除分类 |
| GET | `/api/stats` | 获取统计数据 |

## 数据库结构

表 `posts`：

| 字段 | 类型 | 说明 |
|------|------|------|
| id | TEXT PRIMARY KEY | UUID |
| title | TEXT | 标题 |
| content | TEXT | Markdown 正文 |
| category | TEXT | 分类 |
| author | TEXT | 作者 |
| tags | TEXT | 标签（逗号分隔） |
| views | INTEGER | 阅读数 |
| star_count | INTEGER | Star 数量 |
| created_at | TEXT | 创建时间（ISO 8601） |
| updated_at | TEXT | 更新时间 |

## 前端构建

```bash
# 构建生产版本
cd client && npm run build
# 输出到 client/dist/
```

生产环境不需要单独运行构建，`start.bat` 启动时会自动检测并构建。

## 目录规范

- `client/src/views/` — 页面级组件，一个 .vue 文件对应一个路由
- `client/src/store/` — 全局状态
- `client/src/utils/` — 可复用的工具函数
- API 调用统一放在 `client/src/utils/request.js`

## 贡献流程

详见 [CONTRIBUTING.md](../CONTRIBUTING.md)
