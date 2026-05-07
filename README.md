# ShareTool · 团队知识共享平台

> 公司内部技术分享与信息共享工具，支持 Markdown 编辑、分类管理、新内容通知

[English](./docs/README-en.md) | [开发者文档](./docs/README-dev.md)

---

## 功能特性

| 功能             | 说明                      |
| -------------- | ----------------------- |
| 📝 Markdown 编辑 | 支持富文本工具栏，实时预览           |
| 📂 分类管理        | 6 个预置分类，支持自定义添加         |
| 🔍 全文搜索        | 支持按标题、内容、作者搜索           |
| 🔔 新内容通知       | 60 秒轮询，有新内容时顶部弹出        |
| 📖 历史回溯        | 按分类/时间筛选，分页浏览           |
| 👁 阅读统计        | 自动统计每篇文章阅读次数            |
| ✏️ 编辑/删除       | 支持对已发布内容的修改与删除          |
| 📎 文件附件        | 支持上传 PDF/Word/Excel 等附件 |

---

## 快速启动

### 前置要求

- [Node.js](https://nodejs.org) **18+**（推荐 LTS）

### Windows（推荐）

双击 `start.bat`，自动处理安装依赖 + 构建 + 启动。

### macOS / Linux

```bash
# 安装依赖
cd server && npm install && cd ..
cd client && npm install && cd ..

# 构建前端
cd client && npm run build && cd ..

# 启动服务
cd server && node index.js
```

### 访问

- 本机访问：`http://localhost:3001`
- 内网访问：`http://<本机IP>:3001`

### 开机自启（Windows）

1. 按 `Win + R`，输入 `shell:startup`
2. 将 `start.bat` 的快捷方式放入打开的文件夹

---

## 部署说明

### 修改端口

编辑 `server/index.js`：

```js
const PORT = process.env.PORT || 3001   // 改成你想要的端口
```

### 数据备份

数据存储在 `server/sharetool.db`（SQLite），附件在 `server/uploads/`。

定期备份这两个目录即可保留所有数据。

---

## 许可证

[MIT](./LICENSE)
