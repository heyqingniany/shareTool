# ShareTool · Team Knowledge Sharing Platform

> Internal knowledge sharing tool for teams, supports Markdown editing, category management, and new content notifications.

[中文](./README.md) | [Developer Docs](./README-dev.md)

---

## Features

| Feature | Description |
|---------|-------------|
| 📝 Markdown Editor | Rich toolbar with live preview |
| 📂 Categories | 6 preset categories, customizable |
| 🔍 Full-text Search | Search by title, content, or author |
| 🔔 Notifications | 60-second polling, popup for new posts |
| 📖 History | Filter by category/time with pagination |
| 👁 View Stats | Auto-tracked read count per post |
| ✏️ Edit/Delete | Modify or remove published posts |
| 📎 File Attachments | Upload PDF/Word/Excel files |

---

## Quick Start

### Requirements

- [Node.js](https://nodejs.org) **18+** (LTS recommended)

### Windows (Recommended)

Double-click `start.bat` — it auto-installs dependencies, builds, and starts.

### macOS / Linux

```bash
# Install dependencies
cd server && npm install && cd ..
cd client && npm install && cd ..

# Build frontend
cd client && npm run build && cd ..

# Start server
cd server && node index.js
```

### Access

- Local: `http://localhost:3001`
- LAN: `http://<your-ip>:3001`

---

## License

[MIT](../LICENSE)
