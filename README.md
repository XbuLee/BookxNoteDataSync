# BookxNote DataSync for Obsidian

<div align="center">

📚 将 BookxNote 的高亮和批注无缝同步到 Obsidian

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/XbuLee/BookxNoteDataSync)
[![License](https://img.shields.io/badge/license-0--BSD-green.svg)](LICENSE)
[![Obsidian](https://img.shields.io/badge/Obsidian-0.15.0+-purple.svg)](https://obsidian.md)

</div>

---

## ✨ 功能特性

### 📖 核心同步功能
- **全量同步** - 同步所有 BookxNote 书籍，重新生成笔记
- **增量同步** - 智能检测，只同步有新增笔记的书籍
- **选择同步** - 多选界面，灵活选择需要同步的书籍

### 🎨 强大的笔记格式
- **三种模板** 
  - **默认格式** - 完整详细，包含所有信息
  - **简洁格式** - 只保留核心内容
  - **Dataview格式** - 搭配Dataview插件使用
- **颜色保留** - 完整保留BookxNote的高亮颜色
- **原文弱化** - 可调节原文的斜体、字号、透明度，让批注更突出
- **回链支持** - 每条笔记包含BookxNote回链，一键跳转

### 🖼️ 全面的内容支持
- **文本高亮** - 支持高亮和下划线样式
- **图片批注** - 自动引用截图和手写图片
- **文本批注** - 完整支持主批注和附加批注
- **HTML清理** - 自动提取HTML批注中的纯文本
- **Annotations** - 完整支持图片和文本类型的annotations

### 🎯 便捷操作
- **Ribbon快捷按钮** - 左侧工具栏一键增量同步
- **设置页面按钮** - 三个同步按钮集中管理
- **状态栏显示** - 实时显示同步状态
- **详细日志** - 可选的同步日志记录

---

## 📥 安装

### 方法一：手动安装（推荐）
1. 下载最新的 Release 包
2. 解压到 Obsidian vault 的 `.obsidian/plugins/bookxnote-datasync/` 目录
3. 重启 Obsidian
4. 在设置中启用 "BookxNote DataSync" 插件

### 方法二：从源码构建
```bash
git clone https://github.com/XbuLee/BookxNoteDataSync.git
cd BookxNoteDataSync
npm install
npm run build
```

---

## ⚙️ 配置

打开 **Obsidian 设置 → BookxNote DataSync**

### 必填项

| 配置项 | 说明 | 示例 |
|--------|------|------|
| **BookxNote数据文件夹路径** | BookxNote数据目录的绝对路径 | `E:\xx\BookxNoteData-Onedrive` |
| **Obsidian笔记存放文件夹** | 相对于vault根目录的路径 | `读书笔记` |
| **映射文件存放文件夹** | 用于存储同步映射关系 | `bookxnote-sync` |

### 可选项

#### 功能选项
- ☑️ **保留高亮颜色** - 使用 `<mark>` 标签保留原始颜色
- ☑️ **显示同步状态** - 在状态栏显示同步信息
- ☑️ **启用同步日志** - 记录详细日志

#### 笔记格式
- ☑️ **显示页码** - 在每条笔记中显示页码
- ☑️ **显示时间** - 在每条笔记中显示批注时间
- **笔记模板** - 选择生成笔记的格式（默认/简洁/Dataview）

#### 原文弱化样式
- ☑️ **弱化原文样式** - 启用后原文会弱化显示，批注更醒目
- ☑️ **原文斜体** - 原文使用斜体显示
- **原文字体大小** - 设置倍数（0.8 = 80%）
- **原文透明度** - 设置透明度（0.6 = 60%）

---

## 🚀 使用方法

### 快速开始
1. 配置 BookxNote 数据路径
2. 选择同步方式：
   - **快捷方式**：点击左侧 Ribbon 图标 → 增量同步
   - **设置页面**：打开设置 → 同步操作 → 选择按钮

### 设置页面同步

打开 **设置 → BookxNote DataSync → 同步操作**

#### 🔄 全量同步所有书籍
- 重新同步所有书籍，会覆盖现有笔记
- 适用于：首次同步或需要刷新所有笔记

#### ⚡ 增量同步
- 只同步有新增笔记的书籍（推荐日常使用）
- 显示：成功、失败、跳过数量

#### 📚 选择书籍同步
- 打开书籍选择界面
- 支持全选/全不选
- 灵活选择特定书籍进行全量同步

### Ribbon图标
- 点击左侧工具栏的同步图标
- 触发增量同步

---

## 📝 生成的笔记格式

### 默认格式示例

```markdown
---
book_id: "uuid"
book_title: "机器学习"
book_path: "E:\\Books\\机器学习.pdf"
cover: "封面路径"
sync_date: 2026-02-10T15:00:00+08:00
---

# 📖 机器学习

![封面](...)

## 📌 书籍信息
- **文件路径**: [打开文件](file:///E:/Books/机器学习.pdf)
- **文件名**: 机器学习.pdf
- **BookxNote**: [打开笔记本](bookxnotepro://opennote/?nb=xxx&book=xxx)

---

## 📝 高亮与批注

### 📄 第23页 | 2026-02-10 15:04:02

<mark style="background: #FEEDB9; font-size: 0.8em; opacity: 0.6">器学习正是这样一门学科</mark> [🔗](bookxnotepro://...)

> **💭 批注**: 这是批注

![](imgfiles/75da24e7a9c3b825ed171b787aef0bc7.png)

![](imgfiles/69a403aec2f5a9b2174ba3f07f2b32da.png)

> **💭 批注**: 这是批注2

---
```

### 简洁格式示例

```markdown
# � 机器学习

- [page::23] [date::2026-02-10 15:04:02] 器学习正是这样一门学科 [🔗](...)
- [page::23] [date::2026-02-10 15:04:02] [comment::这是批注]
```

---

## 🎯 支持的内容类型

| 类型 | 说明 | 支持 |
|------|------|------|
| **Type 5 - 文本高亮** | 高亮和下划线标记 | ✅ |
| **Type 5 - Annotations** | 附加的图片和文本批注 | ✅ |
| **Type 2 - 截图/手写** | 图片批注 | ✅ |
| **Type 2 - Annotations** | 附加的图片和文本批注 | ✅ |
| **Type 9 - 文本框** | 文本框批注 | ✅ |
| **HTML内容** | 自动清理提取纯文本 | ✅ |

---

## 🔧 工作原理

### 同步流程
```
1. 读取 BookxNote 数据
   ↓
2. 解析书籍和笔记
   ↓
3. 检查映射文件
   ↓
4. 生成/更新笔记
   ↓
5. 更新映射关系
```

### 映射文件
- 位置：`${mappingFilePath}/mapping.json`
- 作用：
  - 记录书籍ID与笔记路径的对应关系
  - 追踪已同步的笔记数量
  - 处理重名冲突
  - 支持增量同步

---

## ❓ 常见问题

<details>
<summary><b>Q: 图片无法显示？</b></summary>

**A:** 
- 确保 BookxNote 数据路径配置正确
- 图片使用绝对路径引用
- 路径格式：`BookxNoteData/notebooks/书名/imgfiles/图片.png`
</details>

<details>
<summary><b>Q: 回链无法打开？</b></summary>

**A:**
- 确保安装了 BookxNote Pro
- 检查 BookxNote 是否正在运行
- 协议格式：`bookxnotepro://opennote/?nb=...&book=...`
</details>

<details>
<summary><b>Q: 出现重复笔记？</b></summary>

**A:**
1. 删除重复的笔记
2. 执行 `BookxNote: 重建映射关系` 命令
3. 重新同步
</details>

<details>
<summary><b>Q: 新增的批注没有同步？</b></summary>

**A:**
- 增量同步只检测**笔记数量**的变化
- 如果只是修改现有笔记的批注，需要使用**全量同步**
- 或使用**选择书籍同步**针对特定书籍
</details>

<details>
<summary><b>Q: 映射文件保存失败？</b></summary>

**A:**
- 检查映射文件夹路径是否正确
- 确保使用 `bookxnote-sync`（不要以 `.` 开头）
- 查看开发者控制台（Ctrl+Shift+I）获取详细错误
</details>

---

## 🛠️ 开发

### 环境要求
- Node.js 16+
- npm 或 yarn

### 构建命令
```bash
# 安装依赖
npm install

# 开发模式（自动重新编译）
npm run dev

# 生产构建
npm run build
```

### 技术栈
- **TypeScript** - 类型安全的JavaScript
- **Obsidian Plugin API** - Obsidian插件接口
- **esbuild** - 快速构建工具

---

## 📋 版本历史

### v1.0.0 (2026-02-10)
- ✨ 支持全量/增量/选择同步
- ✨ 三种笔记模板
- ✨ Annotations完整支持
- ✨ HTML内容自动清理
- ✨ 原文弱化样式
- ✨ 设置页面同步按钮
- 🐛 修复图片路径问题
- 🐛 修复type=5的annotations支持

---

## 📄 许可证

0-BSD License

---

## 👤 作者

**XbuLee**

- GitHub: [@XbuLee](https://github.com/XbuLee)

---

## 💡 提示

> **首次使用建议**：先对少量书籍进行测试，确认配置正确后再执行全量同步。

> **性能建议**：如果书籍较多，建议使用增量同步或选择同步功能。

> **备份建议**：重要笔记请及时备份，插件会覆盖同名笔记。
