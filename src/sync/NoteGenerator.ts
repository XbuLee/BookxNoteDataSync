import { normalizePath } from 'obsidian';
import type { NotebookData, Markup } from '../parser/types';
import { Logger } from '../utils/Logger';

/**
 * 笔记生成器
 * 根据BookxNote数据生成Obsidian笔记
 */
export class NoteGenerator {
    private logger: Logger;
    private bookxnoteDataPath: string;
    private preserveHighlightColor: boolean;
    private showPageNumber: boolean;
    private showDateTime: boolean;

    constructor(
        logger: Logger,
        bookxnoteDataPath: string,
        preserveHighlightColor: boolean = true,
        showPageNumber: boolean = true,
        showDateTime: boolean = true
    ) {
        this.logger = logger;
        this.bookxnoteDataPath = bookxnoteDataPath;
        this.preserveHighlightColor = preserveHighlightColor;
        this.showPageNumber = showPageNumber;
        this.showDateTime = showDateTime;
    }

    /**
     * 生成完整笔记内容
     */
    generateNote(data: NotebookData): string {
        const { book, markups } = data;
        const lines: string[] = [];

        // 前置元数据（frontmatter）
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
                lines.push(...this.generateMarkupSection(markup, book.entry, book.id, book.uuid));
                lines.push('');
            }
        }

        return lines.join('\n');
    }

    /**
     * 生成标记部分（用于增量同步）
     */
    generateMarkupSection(markup: Markup, bookEntry: string, notebookId: string, bookHash: string): string[] {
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

        // 根据类型生成内容
        if (markup.type === 5 && markup.originaltext) {
            // 文本高亮
            const text = this.generateTextHighlight(markup);
            lines.push(text);
        } else if (markup.type === 2) {
            // 截图/手写
            lines.push(...this.generateImageMarkup(markup, bookEntry));
        }

        // 添加BookxNote回链
        const backlink = this.generateBacklink(markup, notebookId, bookHash);
        lines.push('');
        lines.push(backlink);

        return lines;
    }

    /**
     * 生成文本高亮
     */
    private generateTextHighlight(markup: Markup): string {
        const text = markup.originaltext || '';

        if (this.preserveHighlightColor && markup.fillcolor) {
            const bgColor = this.convertColor(markup.fillcolor);
            return `<mark style="background: ${bgColor}">${text}</mark>`;
        } else {
            return `==${text}==`;
        }
    }

    /**
     * 生成图片标记
     */
    private generateImageMarkup(markup: Markup, bookEntry: string): string[] {
        const lines: string[] = [];

        // 批注内容
        if (markup.content) {
            lines.push(`**批注**: ${markup.content}`);
            lines.push('');
        }

        // 截图
        if (markup.imgfile) {
            const imgPath = this.normalizePath(
                `${this.bookxnoteDataPath}/notebooks/${bookEntry}/imgfiles/${markup.imgfile}`
            );
            lines.push(`![截图](${encodeURI(imgPath)})`);
            lines.push('');
        }

        // 附加的标注图片
        if (markup.annotations && markup.annotations.length > 0) {
            for (const annotation of markup.annotations) {
                const annotationPath = this.normalizePath(
                    `${this.bookxnoteDataPath}/notebooks/${bookEntry}/imgfiles/${annotation.content}`
                );
                lines.push(`![标注](${encodeURI(annotationPath)})`);
                lines.push('');
            }
        }

        return lines;
    }

    /**
     * 转换ARGB颜色到CSS格式
     */
    private convertColor(argbColor: string): string {
        // BookxNote使用ARGB格式，如 "ffffed99"
        // 转换为 #RRGGBB
        if (argbColor.length === 8) {
            const rgb = argbColor.substring(2); // 去掉透明度部分
            return `#${rgb}`;
        }
        return '#FEEDB9'; // 默认颜色
    }

    /**
     * 规范化路径（Windows）
     */
    private normalizePath(path: string): string {
        // 转换为正斜杠
        return path.replace(/\\/g, '/');
    }

    /**
     * 规范化Windows路径用于file://协议
     */
    private normalizeWindowsPath(path: string): string {
        // file:/// 协议需要正斜杠
        return path.replace(/\\/g, '/');
    }

    /**
     * 从路径获取文件名
     */
    private getFileName(path: string): string {
        const normalized = path.replace(/\\/g, '/');
        const parts = normalized.split('/');
        return parts[parts.length - 1] || '';
    }

    /**
     * 为增量同步生成新增标记的内容
     */
    generateIncrementalContent(newMarkups: Markup[], bookEntry: string, notebookId: string, bookHash: string): string {
        const lines: string[] = [];

        for (const markup of newMarkups) {
            lines.push(...this.generateMarkupSection(markup, bookEntry, notebookId, bookHash));
            lines.push('');
        }

        return lines.join('\n');
    }

    /**
     * 生成BookxNote回链
     */
    private generateBacklink(markup: Markup, notebookId: string, bookHash: string): string {
        // 获取x和y坐标
        let x = 0;
        let y = 0;

        if (markup.textblocks && markup.textblocks.length > 0) {
            const textblock = markup.textblocks[0];
            if (textblock && textblock.first && textblock.first.length >= 2) {
                x = Math.round(textblock.first[0] || 0);
                y = Math.round(textblock.first[1] || 0);
            }
        }

        // 构建完整URL
        const url = `bookxnotepro://opennote/?nb=${notebookId}&book=${bookHash}&page=${markup.page}&x=${x}&y=${y}&id=${markup.id}&uuid=${markup.uuid}`;
        return `[🔗](${url})`;
    }
}
