# 贡献指南

感谢你有意参与 ShareTool 的开发！请遵循以下流程。

## 开发环境

```bash
# Node.js 18+
node --version

# 克隆项目
git clone <your-fork-url>
cd sharetool

# 安装后端依赖
cd server && npm install && cd ..

# 安装前端依赖
cd client && npm install && cd ..

# 启动开发服务器
# 终端1：后端（热重载）
cd server && npm run dev

# 终端2：前端开发服务
cd client && npm run dev
# 访问 http://localhost:5173
```

## 项目结构

```
sharetool/
├── server/               # Express + SQLite 后端
│   ├── index.js          # 所有 API 路由
│   └── package.json
├── client/               # Vue 3 + Vite 前端
│   ├── src/
│   │   ├── views/        # 页面组件
│   │   ├── store/        # Pinia 状态管理
│   │   ├── router/       # Vue Router
│   │   └── utils/        # 工具函数
│   └── package.json
├── start.bat             # Windows 一键启动
└── run_build.bat         # 前端构建
```

## 分支规范

- `main` — 稳定版本
- `dev` — 开发中的下一个版本
- `feat/xxx` — 新功能分支
- `fix/xxx` — Bug 修复分支

命名规范：`类型/简短描述`，如 `feat/batch-export`、`fix/search-crash`

## 提交流程

1. Fork 本仓库，创建新分支
2. 在 `dev` 分支的基础上开发
3. 提交信息使用中文，格式：`类型: 简短描述`
   - `feat: 新增批量导出功能`
   - `fix: 修复搜索框回车无响应`
   - `docs: 更新 README`
4. 提交前确保代码格式规范
5. 提交 Pull Request 到 `dev` 分支

## 代码规范

- 前端组件使用 `<script setup>` 语法
- API 响应格式统一：`{ code, message, data }`
- 错误处理：后端返回 4xx/5xx，前端统一捕获并提示

## 数据存储

- `server/sharetool.db` — SQLite 数据库文件，**已被 .gitignore 排除**
- `server/uploads/` — 用户上传附件，**已被 .gitignore 排除**
- 二次开发时请注意数据迁移问题

## 许可证

参与本项目即表示你同意你的代码以 MIT 许可证开源。
