import type { BookInfo, Markup } from '../parser/types';

/**
 * 模板生成器（简化版）
 * 提供3个预设模板，不依赖外部模板引擎
 */
export class TemplateGenerator {
    private basePath: string;
    private preserveColor: boolean;
    private showPageNumber: boolean;
    private showDateTime: boolean;
    private weakenOriginalText: boolean;
    private originalTextItalic: boolean;
    private originalTextFontSize: number;
    private originalTextOpacity: number;

    constructor(
        basePath: string,
        preserveColor: boolean = true,
        showPageNumber: boolean = true,
        showDateTime: boolean = true,
        weakenOriginalText: boolean = true,
        originalTextItalic: boolean = false,
        originalTextFontSize: number = 0.8,
        originalTextOpacity: number = 0.6
    ) {
        this.basePath = basePath;
        this.preserveColor = preserveColor;
        this.showPageNumber = showPageNumber;
        this.showDateTime = showDateTime;
        this.weakenOriginalText = weakenOriginalText;
        this.originalTextItalic = originalTextItalic;
        this.originalTextFontSize = originalTextFontSize;
        this.originalTextOpacity = originalTextOpacity;
    }

    /**
     * 根据模板ID生成笔记
     */
    generate(templateId: string, book: BookInfo, markups: Markup[]): string {
        switch (templateId) {
            case 'simple':
                return this.generateSimpleTemplate(book, markups);
            case 'dataview':
                return this.generateDataviewTemplate(book, markups);
            case 'default':
            default:
                return this.generateDefaultTemplate(book, markups);
        }
    }

    /**
     * 默认模板（当前格式）
     */
    private generateDefaultTemplate(book: BookInfo, markups: Markup[]): string {
        const lines: string[] = [];

        // YAML frontmatter
        lines.push('---');
        lines.push(`book_id: "${book.id}"`);
        lines.push(`book_title: "${book.name}"`);
        lines.push(`book_path: "${book.refpath}"`);
        lines.push(`cover: "${this.normalizePath(book.coverPath)}"`);
        lines.push(`sync_date: ${new Date().toISOString()}`);
        lines.push('---');
        lines.push('');

        // 标题和封面
        lines.push(`# 📖 ${book.name}`);
        lines.push('');
        lines.push(`![封面](${this.normalizePath(book.coverPath)})`);
        lines.push('');

        // 书籍信息
        lines.push('## 📌 书籍信息');
        lines.push(`- **文件路径**: [打开文件](${encodeURI('file:///' + this.normalizeWindowsPath(book.refpath))})`);
        lines.push(`- **文件名**: ${this.getFileName(book.refpath)}`);
        lines.push(`- **BookxNote**: [打开笔记本](bookxnotepro://opennote/?nb=${book.id}&book=${book.uuid})`);
        lines.push('');

        // 分隔线
        lines.push('---');
        lines.push('');

        // 高亮与批注
        lines.push('## 📝 高亮与批注');
        lines.push('');

        if (markups.length === 0) {
            lines.push('暂无笔记');
        } else {
            for (const markup of markups) {
                lines.push(...this.generateMarkupSection(markup, book));
            }
        }

        return lines.join('\n');
    }

    /**
     * 简洁模板
     */
    private generateSimpleTemplate(book: BookInfo, markups: Markup[]): string {
        const lines: string[] = [];
        const stats = this.calculateStats(markups);

        // YAML frontmatter
        lines.push('---');
        lines.push(`title: ${book.name}`);
        lines.push(`tags: [reading, bookxnote]`);
        lines.push('---');
        lines.push('');

        // 标题
        lines.push(`# ${book.name}`);
        lines.push('');

        // 简单信息
        lines.push(`> 文件：[${this.getFileName(book.refpath)}](${encodeURI('file:///' + this.normalizeWindowsPath(book.refpath))})`);
        lines.push(`> 笔记数：${stats.totalMarkups}`);
        lines.push('');
        lines.push('---');
        lines.push('');

        // 只保留核心内容
        for (const markup of markups) {
            // 标题（如果有）
            if (markup.title) {
                lines.push(`**${markup.title}**`);
            }

            if (markup.type === 5 && markup.originaltext) {
                // 文本高亮 - 使用引用格式
                lines.push(`> ${markup.originaltext}`);
            } else if (markup.type === 2) {
                // 图片批注
                if (markup.imgfile) {
                    const imgPath = `${this.basePath}/${book.entry}/imgfiles/${markup.imgfile}`;
                    lines.push(`![](${this.normalizePath(imgPath)})`);
                }
            } else if (markup.type === 9 && markup.originaltext) {
                // 文本框
                lines.push(`💬 ${markup.originaltext}`);
            }

            // 批注（如果有）
            if (markup.content) {
                lines.push(`**💭** ${markup.content.trim()}`);
            }

            lines.push('');
        }

        return lines.join('\n');
    }

    /**
     * Dataview友好模板
     */
    private generateDataviewTemplate(book: BookInfo, markups: Markup[]): string {
        const lines: string[] = [];
        const stats = this.calculateStats(markups);

        // YAML frontmatter with metadata
        lines.push('---');
        lines.push(`type: book-note`);
        lines.push(`title: "${book.name}"`);
        lines.push(`file: "${this.getFileName(book.refpath)}"`);
        lines.push(`highlights: ${stats.totalMarkups}`);
        lines.push(`text_highlights: ${stats.textMarkups}`);
        lines.push(`image_highlights: ${stats.imageMarkups}`);
        lines.push(`sync_date: ${new Date().toISOString()}`);
        lines.push(`tags: [reading, bookxnote]`);
        lines.push('---');
        lines.push('');

        // 标题
        lines.push(`# ${book.name}`);
        lines.push('');

        // 统计信息
        lines.push('**📊 统计**');
        lines.push(`- 文本高亮：${stats.textMarkups}`);
        lines.push(`- 图片批注：${stats.imageMarkups}`);
        lines.push(`- 总计：${stats.totalMarkups}`);
        lines.push('');

        // 链接
        lines.push('**🔗 链接**');
        lines.push(`- [打开文件](${encodeURI('file:///' + this.normalizeWindowsPath(book.refpath))})`);
        lines.push(`- [BookxNote](bookxnotepro://opennote/?nb=${book.id}&book=${book.uuid})`);
        lines.push('');
        lines.push('---');
        lines.push('');

        // 笔记列表（inline metadata格式）
        lines.push('## 笔记列表');
        lines.push('');

        for (const markup of markups) {
            const backlink = this.generateBacklink(markup, book);

            // 构建内容
            let content = '';
            if (markup.title) {
                content = `[title::${markup.title}] `;
            }

            if (markup.type === 5 && markup.originaltext) {
                // 文本高亮或下划线
                const typeLabel = markup.underline ? 'underline' : 'highlight';
                content += markup.originaltext;
                lines.push(`- [page::${markup.page}] [date::${markup.date}] [type::${typeLabel}] ${content} [🔗](${backlink})`);
            } else if (markup.type === 2) {
                // 图片批注
                const text = markup.content || '图片批注';
                lines.push(`- [page::${markup.page}] [date::${markup.date}] [type::image] ${content}${text} [🔗](${backlink})`);
            } else if (markup.type === 9 && markup.originaltext) {
                // 文本框
                lines.push(`- [page::${markup.page}] [date::${markup.date}] [type::textbox] ${content}${markup.originaltext} [🔗](${backlink})`);
            }
        }

        return lines.join('\n');
    }

    /**
     * 生成单条笔记部分（用于默认模板）
     */
    private generateMarkupSection(markup: Markup, book: BookInfo): string[] {
        const lines: string[] = [];

        // 标题：页码和日期
        const titleParts: string[] = [];
        if (this.showPageNumber) {
            titleParts.push(`📄 第${markup.page}页`);
        }
        if (this.showDateTime) {
            titleParts.push(markup.date);
        }

        if (titleParts.length > 0) {
            lines.push(`### ${titleParts.join(' | ')}`);
            lines.push('');
        }

        // 如果有可选标题，显示标题
        if (markup.title) {
            lines.push(`**📌 ${markup.title}**`);
            lines.push('');
        }

        // 生成回链（先准备好）
        const backlink = this.generateBacklink(markup, book);

        // 根据类型生成内容
        if (markup.type === 5 && markup.originaltext) {
            // 文本高亮或下划线
            let text = markup.originaltext;
            let styleAttrs = '';

            if (markup.underline && markup.linecolor) {
                // 下划线样式
                const lineColor = this.convertColor(markup.linecolor);
                styleAttrs = `text-decoration-color: ${lineColor}`;

                // 如果启用弱化，根据配置添加样式
                if (this.weakenOriginalText) {
                    if (this.originalTextItalic) {
                        styleAttrs += '; font-style: italic';
                    }
                    styleAttrs += `; font-size: ${this.originalTextFontSize}em`;
                    styleAttrs += `; opacity: ${this.originalTextOpacity}`;
                }

                text = `<u style="${styleAttrs}">${text}</u>`;
            } else if (this.preserveColor && markup.fillcolor) {
                // 高亮样式
                const bgColor = this.convertColor(markup.fillcolor);
                styleAttrs = `background: ${bgColor}`;

                // 如果启用弱化，根据配置添加样式
                if (this.weakenOriginalText) {
                    if (this.originalTextItalic) {
                        styleAttrs += '; font-style: italic';
                    }
                    styleAttrs += `; font-size: ${this.originalTextFontSize}em`;
                    styleAttrs += `; opacity: ${this.originalTextOpacity}`;
                }

                text = `<mark style="${styleAttrs}">${text}</mark>`;
            } else {
                // 普通引用
                text = `> ${text}`;
            }

            // 回链紧跟原文后面
            lines.push(`${text} [🔗](${backlink})`);
        } else if (markup.type === 2) {
            // 截图/手写
            if (markup.imgfile) {
                const imgPath = `${this.basePath}/${book.entry}/imgfiles/${markup.imgfile}`;
                lines.push(`![](${this.normalizePath(imgPath)})`);
            }
            if (markup.annotations && markup.annotations.length > 0) {
                for (const ann of markup.annotations) {
                    if (ann.style === 0) {
                        // 文本annotation
                        const cleanContent = this.cleanHTMLContent(ann.content);
                        lines.push('');
                        if (this.weakenOriginalText) {
                            lines.push(`> **💭 批注**: ${cleanContent}`);
                        } else {
                            lines.push(`**💭 批注**: ${cleanContent}`);
                        }
                    } else {
                        // 图片annotation（style === 1 或 没有style字段的旧数据）
                        const annPath = `${this.basePath}/${book.entry}/imgfiles/${ann.content}`;
                        lines.push(`![](${this.normalizePath(annPath)})`);
                    }
                }
            }
            // 图片后添加回链
            lines.push('');
            lines.push(`[🔗](${backlink})`);
        } else if (markup.type === 9 && markup.originaltext) {
            // 文本框 - 回链紧跟
            lines.push(`💬 ${markup.originaltext} [🔗](${backlink})`);
        }

        // 如果有批注内容，显示批注
        if (markup.content) {
            lines.push('');
            const cleanContent = this.cleanHTMLContent(markup.content);
            // 批注用引用块包裹，更突出
            if (this.weakenOriginalText) {
                lines.push(`> **💭 批注**: ${cleanContent}`);
            } else {
                lines.push(`**💭 批注**: ${cleanContent}`);
            }
        }

        // 处理annotations（附加的图片和文本批注）
        if (markup.annotations && markup.annotations.length > 0) {
            for (const ann of markup.annotations) {
                if (ann.style === 0) {
                    // 文本annotation
                    const cleanContent = this.cleanHTMLContent(ann.content);
                    lines.push('');
                    if (this.weakenOriginalText) {
                        lines.push(`> **💭 批注**: ${cleanContent}`);
                    } else {
                        lines.push(`**💭 批注**: ${cleanContent}`);
                    }
                } else {
                    // 图片annotation（style === 1 或 没有style字段的旧数据）
                    lines.push('');
                    const annPath = `${this.basePath}/${book.entry}/imgfiles/${ann.content}`;
                    lines.push(`![](${this.normalizePath(annPath)})`);
                }
            }
        }

        // 添加分隔线，清晰区分每条笔记
        lines.push('');
        lines.push('---');

        return lines;
    }

    /**
     * 生成BookxNote回链
     */
    private generateBacklink(markup: Markup, book: BookInfo): string {
        let x = 0, y = 0;

        if (markup.textblocks && markup.textblocks.length > 0) {
            const textblock = markup.textblocks[0];
            if (textblock && textblock.first && textblock.first.length >= 2) {
                x = Math.round(textblock.first[0] || 0);
                y = Math.round(textblock.first[1] || 0);
            }
        }

        return `bookxnotepro://opennote/?nb=${book.id}&book=${book.uuid}&page=${markup.page}&x=${x}&y=${y}&id=${markup.id}&uuid=${markup.uuid}`;
    }

    /**
     * 清理HTML内容，提取纯文本
     */
    private cleanHTMLContent(content: string): string {
        // 如果不包含HTML标签，直接返回
        if (!content.includes('<')) {
            return content.trim();
        }

        // 移除HTML标签，保留文本
        return content
            .replace(/<br\s*\/?>/gi, '\n')     // br转换为换行
            .replace(/<\/p>/gi, '\n')          // p结束标签转换为换行
            .replace(/<[^>]*>/g, '')           // 移除所有HTML标签
            .replace(/&nbsp;/g, ' ')           // 替换空格实体
            .replace(/&lt;/g, '<')             // 替换转义字符
            .replace(/&gt;/g, '>')
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/\n\s*\n/g, '\n')         // 移除多余空行
            .trim();
    }

    /**
     * 计算统计信息
     */
    private calculateStats(markups: Markup[]) {
        return {
            totalMarkups: markups.length,
            textMarkups: markups.filter(m => m.type === 5).length,
            imageMarkups: markups.filter(m => m.type === 2).length
        };
    }

    /**
     * 颜色转换
     */
    private convertColor(argbColor: string): string {
        if (argbColor.length === 8) {
            return `#${argbColor.substring(2)}`;
        }
        return argbColor;
    }

    /**
     * 路径规范化
     */
    private normalizePath(path: string): string {
        return path.replace(/\\/g, '/');
    }

    /**
     * Windows路径规范化
     */
    private normalizeWindowsPath(path: string): string {
        return path.replace(/\\/g, '/');
    }

    /**
     * 从路径提取文件名
     */
    private getFileName(path: string): string {
        if (!path) return 'unknown';
        const parts = path.split(/[\\/]/);
        return parts[parts.length - 1] || 'unknown';
    }
}
