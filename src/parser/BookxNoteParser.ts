import { normalizePath } from 'obsidian';
import type {
    BookInfo,
    NotebookData,
    NotebooksManifest,
    BookManifest,
    MarkupsData,
    Markup,
} from './types';
import { Logger } from '../utils/Logger';

/**
 * BookxNote数据解析器
 */
export class BookxNoteParser {
    private dataPath: string;
    private logger: Logger;

    constructor(dataPath: string, logger: Logger) {
        this.dataPath = dataPath;
        this.logger = logger;
    }

    /**
     * 获取所有书籍列表
     */
    async getAllBooks(): Promise<BookInfo[]> {
        try {
            const manifestPath = normalizePath(`${this.dataPath}/notebooks/manifest.json`);
            this.logger.debug(`读取notebooks manifest: ${manifestPath}`);

            const manifestContent = await this.readFile(manifestPath);
            const manifest: NotebooksManifest = JSON.parse(manifestContent);

            const books: BookInfo[] = [];

            for (const notebook of manifest.notebooks) {
                try {
                    const bookManifestPath = normalizePath(
                        `${this.dataPath}/notebooks/${notebook.entry}/manifest.json`
                    );
                    const bookManifestContent = await this.readFile(bookManifestPath);
                    const bookManifest: BookManifest = JSON.parse(bookManifestContent);

                    if (bookManifest.res && bookManifest.res.length > 0) {
                        const res = bookManifest.res[0];
                        if (!res) continue;

                        const coverPath = normalizePath(
                            `${this.dataPath}/notebooks/${notebook.entry}/cover.png`
                        );

                        books.push({
                            id: notebook.id,
                            name: notebook.name,
                            entry: notebook.entry,
                            refpath: res.refpath,
                            refhash: res.refhash,
                            coverPath: coverPath,
                            creation: notebook.creation,
                            uuid: res.uuid,
                        });
                    }
                } catch (error) {
                    this.logger.warn(`跳过书籍 ${notebook.name}`, error);
                }
            }

            this.logger.info(`成功读取 ${books.length} 本书籍`);
            return books;
        } catch (error) {
            this.logger.error('读取书籍列表失败', error);
            throw error;
        }
    }

    /**
     * 获取单本书的完整数据
     */
    async getBookData(bookId: string): Promise<NotebookData | null> {
        try {
            const books = await this.getAllBooks();
            const book = books.find(b => b.id === bookId);

            if (!book) {
                this.logger.warn(`未找到书籍: ${bookId}`);
                return null;
            }

            const markupsPath = normalizePath(
                `${this.dataPath}/notebooks/${book.entry}/markups.json`
            );
            const markupsContent = await this.readFile(markupsPath);
            const markupsData: MarkupsData = JSON.parse(markupsContent);

            this.logger.debug(`读取书籍数据: ${book.name}, ${markupsData.markups.length} 条标记`);

            return {
                book,
                markups: markupsData.markups,
                title: markupsData.title,
            };
        } catch (error) {
            this.logger.error(`读取书籍数据失败: ${bookId}`, error);
            return null;
        }
    }

    /**
     * 读取文件内容（Node.js环境）
     */
    private async readFile(path: string): Promise<string> {
        const fs = require('fs').promises;
        return await fs.readFile(path, 'utf-8');
    }

    /**
     * 检查数据路径是否有效
     */
    async validateDataPath(): Promise<boolean> {
        try {
            const manifestPath = normalizePath(`${this.dataPath}/notebooks/manifest.json`);
            await this.readFile(manifestPath);
            return true;
        } catch (error) {
            return false;
        }
    }
}
