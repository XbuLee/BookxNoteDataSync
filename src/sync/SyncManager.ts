import { App, TFile, normalizePath } from 'obsidian';
import { BookxNoteParser } from '../parser/BookxNoteParser';
import { MappingManager } from './MappingManager';
import { NoteGenerator } from './NoteGenerator';
import { Logger } from '../utils/Logger';
import type { BookInfo } from '../parser/types';

/**
 * 同步管理器
 * 负责BookxNote到Obsidian的同步逻辑
 */
export class SyncManager {
    private app: App;
    private parser: BookxNoteParser;
    private mappingManager: MappingManager;
    private noteGenerator: NoteGenerator;
    private logger: Logger;
    private notesFolder: string;

    constructor(
        app: App,
        parser: BookxNoteParser,
        mappingManager: MappingManager,
        noteGenerator: NoteGenerator,
        logger: Logger,
        notesFolder: string
    ) {
        this.app = app;
        this.parser = parser;
        this.mappingManager = mappingManager;
        this.noteGenerator = noteGenerator;
        this.logger = logger;
        this.notesFolder = notesFolder;
    }

    /**
     * 全量同步所有书籍
     */
    async syncAll(): Promise<{ success: number; failed: number }> {
        this.logger.info('开始全量同步');

        try {
            const books = await this.parser.getAllBooks();
            let success = 0;
            let failed = 0;

            for (const book of books) {
                try {
                    await this.syncBook(book.id);
                    success++;
                } catch (error) {
                    this.logger.error(`同步书籍失败: ${book.name}`, error);
                    failed++;
                }
            }

            this.logger.success(`全量同步完成！成功: ${success}, 失败: ${failed}`);
            return { success, failed };
        } catch (error) {
            this.logger.error('全量同步失败', error);
            throw error;
        }
    }

    /**
     * 增量同步（只同步有更新的书籍）
     */
    async syncIncremental(): Promise<{ success: number; failed: number; skipped: number }> {
        this.logger.info('开始增量同步');

        try {
            const books = await this.parser.getAllBooks();
            let success = 0;
            let failed = 0;
            let skipped = 0;

            for (const book of books) {
                try {
                    const mapping = this.mappingManager.getMapping(book.id);

                    if (!mapping) {
                        // 新书，直接同步
                        await this.syncBook(book.id);
                        success++;
                    } else {
                        // 已存在的书，检查是否有更新
                        const bookData = await this.parser.getBookData(book.id);
                        if (!bookData) {
                            failed++;
                            continue;
                        }

                        if (bookData.markups.length > mapping.markupCount) {
                            // 有新增标记，增量更新
                            await this.syncBookIncremental(book.id, mapping.markupCount);
                            success++;
                        } else {
                            // 无更新
                            skipped++;
                        }
                    }
                } catch (error) {
                    this.logger.error(`同步书籍失败: ${book.name}`, error);
                    failed++;
                }
            }

            this.logger.success(`增量同步完成！成功: ${success}, 失败: ${failed}, 跳过: ${skipped}`);
            return { success, failed, skipped };
        } catch (error) {
            this.logger.error('增量同步失败', error);
            throw error;
        }
    }

    /**
     * 同步单本书籍
     */
    async syncBook(bookId: string): Promise<void> {
        this.logger.info(`同步书籍: ${bookId}`);

        const bookData = await this.parser.getBookData(bookId);
        if (!bookData) {
            throw new Error('无法读取书籍数据');
        }

        // 检查是否已存在映射
        let notePath = this.mappingManager.getNotePath(bookId);
        let isNew = false;
        let needsMove = false;
        let oldFilePath: string | null = null;

        if (!notePath) {
            // 新书，需要创建笔记
            isNew = true;
            const fileName = await this.mappingManager.handleDuplicateName(
                bookData.book.name,
                this.notesFolder
            );
            notePath = normalizePath(`${this.notesFolder}/${fileName}.md`);
        } else {
            // 已有映射，检查文件是否在mapping记录的位置
            const fileAtMappingPath = this.app.vault.getAbstractFileByPath(notePath);

            if (!(fileAtMappingPath instanceof TFile)) {
                // mapping记录的路径上没有文件，查找是否有同名文件在其他位置
                const fileName = bookData.book.name + '.md';
                const allFiles = this.app.vault.getMarkdownFiles();

                for (const file of allFiles) {
                    if (file.basename === bookData.book.name) {
                        // 找到了同名文件但位置不对
                        oldFilePath = file.path;
                        needsMove = true;
                        this.logger.info(`检测到文件位置变更: ${oldFilePath} -> ${notePath}`);
                        break;
                    }
                }
            }
        }

        // 如果需要移动文件
        if (needsMove && oldFilePath) {
            const oldFile = this.app.vault.getAbstractFileByPath(oldFilePath);
            if (oldFile instanceof TFile) {
                // 确保目标文件夹存在
                const folderPath = notePath.substring(0, notePath.lastIndexOf('/'));
                await this.ensureFolderExists(folderPath);

                // 移动文件到新位置
                await this.app.fileManager.renameFile(oldFile, notePath);
                this.logger.info(`文件已移动: ${oldFilePath} -> ${notePath}`);
            }
        }

        // 生成笔记内容
        const content = this.noteGenerator.generateNote(bookData);

        // 写入笔记
        await this.writeNote(notePath, content);

        // 更新映射
        await this.mappingManager.updateMapping(
            bookId,
            notePath,
            bookData.book.name,
            bookData.markups.length
        );

        this.logger.info(`${isNew ? '创建' : needsMove ? '移动并更新' : '更新'}笔记: ${bookData.book.name}`);
    }

    /**
     * 增量同步单本书（只添加新增的标记）
     */
    async syncBookIncremental(bookId: string, lastMarkupCount: number): Promise<void> {
        this.logger.info(`增量同步书籍: ${bookId}`);

        const bookData = await this.parser.getBookData(bookId);
        if (!bookData) {
            throw new Error('无法读取书籍数据');
        }

        const notePath = this.mappingManager.getNotePath(bookId);
        if (!notePath) {
            // 笔记不存在，执行全量同步
            await this.syncBook(bookId);
            return;
        }

        // 获取新增的标记
        const newMarkups = bookData.markups.slice(lastMarkupCount);

        if (newMarkups.length === 0) {
            this.logger.info('没有新增标记');
            return;
        }

        // 生成新增内容
        const incrementalContent = this.noteGenerator.generateIncrementalContent(
            newMarkups,
            bookData.book.entry,
            bookData.book.id,
            bookData.book.uuid
        );

        // 追加到笔记
        await this.appendToNote(notePath, incrementalContent);

        // 更新映射
        await this.mappingManager.updateMapping(
            bookId,
            notePath,
            bookData.book.name,
            bookData.markups.length
        );

        this.logger.info(`追加 ${newMarkups.length} 条新标记到: ${bookData.book.name}`);
    }

    /**
     * 同步多本书籍
     */
    async syncBooks(bookIds: string[]): Promise<{ success: number; failed: number }> {
        this.logger.info(`同步 ${bookIds.length} 本书籍`);

        let success = 0;
        let failed = 0;

        for (const bookId of bookIds) {
            try {
                await this.syncBook(bookId);
                success++;
            } catch (error) {
                this.logger.error(`同步书籍失败: ${bookId}`, error);
                failed++;
            }
        }

        this.logger.success(`批量同步完成！成功: ${success}, 失败: ${failed}`);
        return { success, failed };
    }

    /**
     * 写入笔记
     */
    private async writeNote(path: string, content: string): Promise<void> {
        // 确保文件夹存在
        const folderPath = path.substring(0, path.lastIndexOf('/'));
        await this.ensureFolderExists(folderPath);

        const file = this.app.vault.getAbstractFileByPath(path);

        if (file instanceof TFile) {
            // 文件存在，修改
            await this.app.vault.modify(file, content);
        } else {
            // 文件不存在，创建
            await this.app.vault.create(path, content);
        }
    }

    /**
     * 追加内容到笔记
     */
    private async appendToNote(path: string, content: string): Promise<void> {
        const file = this.app.vault.getAbstractFileByPath(path);

        if (file instanceof TFile) {
            const existingContent = await this.app.vault.read(file);
            const newContent = existingContent + '\n' + content;
            await this.app.vault.modify(file, newContent);
        } else {
            throw new Error(`笔记文件不存在: ${path}`);
        }
    }

    /**
     * 确保文件夹存在
     */
    private async ensureFolderExists(folderPath: string): Promise<void> {
        const folders = folderPath.split('/');
        let currentPath = '';

        for (const folder of folders) {
            if (!folder) continue;
            currentPath = currentPath ? `${currentPath}/${folder}` : folder;
            const exists = this.app.vault.getAbstractFileByPath(currentPath);
            if (!exists) {
                await this.app.vault.createFolder(currentPath);
            }
        }
    }
}
