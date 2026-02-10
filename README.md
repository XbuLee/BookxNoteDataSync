# BookxNote DataSync

一个用于将 BookxNote 高亮和批注同步到 Obsidian 的插件。

## 功能特性

### 核心同步功能
- ✅ **全量同步** - 同步所有 BookxNote 书籍到 Obsidian
- ✅ **增量同步** - 智能检测并只同步新增的高亮和批注
- ✅ **单本同步** - 通过书籍选择器选择特定书籍同步
- ✅ **多本同步** - 批量选择多本书籍进行同步

### 智能功能
- 📚 **自动去重** - 智能处理同名书籍，自动添加序号
- 🔄 **增量更新** - 追踪已同步的笔记数量，只添加新增内容
- 🔗 **双向链接** - 每条笔记都包含回链，可直接跳转到 BookxNote 对应位置
- 🎨 **颜色保留** - 可选择保留 BookxNote 中的高亮颜色
- 🖼️ **图片支持** - 支持截图和标注图片的引用

### 用户体验
- 🎯 **书籍选择器** - 支持模糊搜索和多选
- 📊 **状态栏显示** - 实时显示同步状态和结果
- 📝 **同步日志** - 详细记录同步过程，便于调试
- ⚙️ **灵活配置** - 可自定义笔记格式、路径等

## 安装

### 手动安装
1. 下载最新的 `main.js`、`manifest.json` 和 `styles.css`
2. 在 Obsidian vault 中创建文件夹：`.obsidian/plugins/bookxnote-datasync/`
3. 将上述文件复制到该文件夹
4. 重启 Obsidian
5. 在设置中启用 "BookxNote DataSync" 插件

## 配置

打开 Obsidian 设置 → BookxNote DataSync

### 必填配置
- **BookxNote 数据文件夹路径** - BookxNote 数据目录的绝对路径
  - 例如：`E:\OneDrive\BookxNoteData-Onedrive`
- **Obsidian 笔记存放文件夹** - 相对于 vault 根目录的路径
  - 例如：`读书笔记`
- **映射文件存放文件夹** - 用于存储同步映射关系
  - 默认：`bookxnote-sync`

### 可选配置
- ☑️ **保留高亮颜色** - 在笔记中使用 `<mark>` 标签保留原始颜色
- ☑️ **显示同步状态** - 在状态栏显示同步信息
- ☑️ **启用同步日志** - 记录详细的同步日志
- ☑️ **显示页码** - 在笔记中显示高亮所在页码（技术笔记可关闭）
- ☑️ **显示时间** - 在笔记中显示高亮创建时间（技术笔记可关闭）

## 使用方法

### 快速开始
1. 配置 BookxNote 数据路径和笔记存放位置
2. 点击左侧边栏的 📖 图标（Ribbon 按钮）
3. 或使用命令面板（Ctrl+P）执行同步命令

### 可用命令
- `BookxNote: 全量同步所有笔记` - 同步所有书籍
- `BookxNote: 增量同步更新` - 只同步有更新的书籍
- `BookxNote: 选择书籍同步` - 打开书籍选择器
- `BookxNote: 重建映射关系` - 重新扫描并建立映射
- `BookxNote: 打开同步日志` - 查看详细日志

### 书籍选择器
- **搜索**：输入书名进行模糊搜索
- **选择**：点击或使用 Enter 键切换选中状态
- **确认**：按 Ctrl+Enter 开始同步选中的书籍

## 生成的笔记格式

```markdown
---
book_id: "uuid"
book_title: "书名"
book_path: "文件路径"
cover: "封面路径"
sync_date: 2026-02-10T10:08:00+08:00
---

# 📖 书名

![封面](...)

## 📌 书籍信息
- **文件路径**: [打开文件](file:///...)
- **文件名**: 文件名.epub
- **BookxNote**: [打开笔记本](bookxnotepro://opennote/...)

---

## 📝 高亮与批注

### 📄 第1页 | 2026-02-10 09:13:20

<mark style="background: #FEEDB9">高亮文本</mark>

[🔗](bookxnotepro://opennote/?nb=...&book=...&page=1&x=134&y=164&id=1&uuid=...)

### 📄 第2页 | 2026-02-10 10:01:37

**批注**: 我的想法

![截图](...)

[🔗](bookxnotepro://opennote/...)
```

## 工作原理

### 同步流程
1. 读取 BookxNote 数据目录中的 `notebooks/manifest.json`
2. 解析每本书的 `manifest.json` 和 `markups.json`
3. 检查映射文件判断是否已同步
4. 生成或更新 Obsidian 笔记
5. 更新映射关系

### 映射文件
插件使用 `mapping.json` 追踪同步状态：
- 记录 BookxNote 书籍 ID 与 Obsidian 笔记路径的对应关系
- 记录已同步的标记数量，用于增量更新
- 处理重名冲突

## 常见问题

### 出现重复笔记怎么办？
1. 删除重复的笔记
2. 执行 `BookxNote: 重建映射关系` 命令
3. 重新同步

### 映射文件保存失败
- 检查映射文件夹路径是否正确
- 确保使用 `bookxnote-sync`（不要以 `.` 开头）
- 查看开发者控制台（Ctrl+Shift+I）获取详细错误信息

### 图片无法显示
- 确保 BookxNote 数据路径配置正确
- 图片使用绝对路径引用，指向 BookxNote 数据目录

### 回链无法打开
- 确保安装了 BookxNote Pro
- 检查 BookxNote 是否正在运行

## 开发

### 构建
```bash
npm install
npm run build
```

### 开发模式
```bash
npm run dev
```

## 技术栈
- TypeScript
- Obsidian Plugin API
- esbuild

## 许可证
0-BSD

## 作者
XbuLee

---

**提示**：首次使用建议先对少量书籍进行测试，确认配置正确后再执行全量同步。
