import { normalizePath } from 'obsidian';
import type { NotebookData, Markup, BookInfo } from '../parser/types';
import { Logger } from '../utils/Logger';
import { TemplateGenerator } from '../template/TemplateGenerator';

/**
 * 笔记生成器
 * 根据BookxNote数据生成Obsidian笔记
 */
export class NoteGenerator {
    private logger: Logger;
    private bookxnoteDataPath: string;
    private templateGenerator: TemplateGenerator;
    private template: string;

    constructor(
        logger: Logger,
        bookxnoteDataPath: string,
        preserveColor: boolean = true,
        showPageNumber: boolean = true,
        showDateTime: boolean = true,
        template: string = 'default',
        weakenOriginalText: boolean = true,
        originalTextItalic: boolean = false,
        originalTextFontSize: number = 0.8,
        originalTextOpacity: number = 0.6
    ) {
        this.logger = logger;
        this.bookxnoteDataPath = bookxnoteDataPath;
        this.template = template;

        // 创建模板生成器
        this.templateGenerator = new TemplateGenerator(
            `${bookxnoteDataPath}/notebooks`,
            preserveColor,
            showPageNumber,
            showDateTime,
            weakenOriginalText,
            originalTextItalic,
            originalTextFontSize,
            originalTextOpacity
        );
    }

    /**
     * 生成完整笔记
     */
    generateNote(data: NotebookData): string {
        const { book, markups } = data;

        try {
            // 使用模板生成器生成笔记
            return this.templateGenerator.generate(this.template, book, markups);
        } catch (error) {
            this.logger.error('生成笔记失败', error);
            throw error;
        }
    }

    /**
     * 为增量同步生成新增标记的内容
     */
    generateIncrementalContent(newMarkups: Markup[], bookEntry: string, notebookId: string, bookHash: string): string {
        // 构造临时 book 对象用于生成回链
        const tempBook: BookInfo = {
            id: notebookId,
            uuid: bookHash,
            name: '',
            entry: bookEntry,
            refpath: '',
            refhash: '',
            coverPath: '',
            creation: ''
        };

        const lines: string[] = [];
        for (const markup of newMarkups) {
            // 直接使用 templateGenerator 的私有方法（通过类型断言）
            const generator = this.templateGenerator as any;
            const section = generator.generateMarkupSection(markup, tempBook);
            lines.push(...section);
            lines.push('');
        }

        return lines.join('\n');
    }
}
