import { App, normalizePath, TFile } from 'obsidian';
import type { MappingData, MappingEntry } from '../parser/types';
import { Logger } from '../utils/Logger';

/**
 * 映射关系管理器
 * 管理BookxNote书籍ID与Obsidian笔记文件的映射关系
 */
export class MappingManager {
    private app: App;
    private mappingFilePath: string;
    private logger: Logger;
    private mappingData: MappingData;

    constructor(app: App, mappingFolderPath: string, logger: Logger) {
        this.app = app;
        this.mappingFilePath = normalizePath(`${mappingFolderPath}/mapping.json`);
        this.logger = logger;
        this.mappingData = {
            version: 1,
            mappings: {},
        };
    }

    /**
     * 加载映射文件
     */
    async load(): Promise<void> {
        try {
            const file = this.app.vault.getAbstractFileByPath(this.mappingFilePath);
            if (file instanceof TFile) {
                const content = await this.app.vault.read(file);
                this.mappingData = JSON.parse(content);
                this.logger.debug(`加载映射文件: ${Object.keys(this.mappingData.mappings).length} 条记录`);
            } else {
                this.logger.info('映射文件不存在，将创建新文件');
            }
        } catch (error) {
            this.logger.warn('加载映射文件失败，使用空映射', error);
        }
    }

    /**
     * 保存映射文件
     */
    async save(): Promise<void> {
        try {
            this.logger.debug(`准备保存映射文件到: ${this.mappingFilePath}`);
            const content = JSON.stringify(this.mappingData, null, 2);
            const file = this.app.vault.getAbstractFileByPath(this.mappingFilePath);

            if (file instanceof TFile) {
                this.logger.debug('映射文件已存在，更新内容');
                await this.app.vault.modify(file, content);
            } else {
                this.logger.debug('映射文件不存在，创建新文件');
                // 确保文件夹存在
                const folderPath = this.mappingFilePath.substring(0, this.mappingFilePath.lastIndexOf('/'));
                this.logger.debug(`映射文件夹路径: ${folderPath}`);

                if (folderPath) {
                    this.logger.debug('检查并创建文件夹');
                    await this.ensureFolderExists(folderPath);
                    this.logger.debug('文件夹准备完成');
                }

                this.logger.debug('创建映射文件');
                await this.app.vault.create(this.mappingFilePath, content);
            }
            this.logger.info(`保存映射文件成功: ${Object.keys(this.mappingData.mappings).length} 条记录`);
        } catch (error) {
            this.logger.error(`保存映射文件失败，路径: ${this.mappingFilePath}`, error);
            // 抛出错误让调用者知道保存失败
            throw error;
        }
    }

    /**
     * 根据书籍ID获取笔记路径
     */
    getNotePath(bookId: string): string | null {
        const entry = this.mappingData.mappings[bookId];
        return entry ? entry.notePath : null;
    }

    /**
     * 更新映射
     */
    async updateMapping(
        bookId: string,
        notePath: string,
        bookName: string,
        markupCount: number
    ): Promise<void> {
        this.mappingData.mappings[bookId] = {
            notePath,
            bookName,
            lastSync: new Date().toISOString(),
            markupCount,
        };
        await this.save();
    }

    /**
     * 获取映射条目
     */
    getMapping(bookId: string): MappingEntry | null {
        return this.mappingData.mappings[bookId] || null;
    }

    /**
     * 获取所有映射
     */
    getAllMappings(): Record<string, MappingEntry> {
        return this.mappingData.mappings;
    }

    /**
     * 处理重名，返回可用的文件名
     */
    async handleDuplicateName(baseName: string, notesFolder: string): Promise<string> {
        let fileName = baseName;
        let counter = 2;

        // 检查文件是否已存在
        while (true) {
            const fullPath = normalizePath(`${notesFolder}/${fileName}.md`);
            const file = this.app.vault.getAbstractFileByPath(fullPath);

            if (!file) {
                // 文件不存在，可以使用
                break;
            }

            // 文件存在，检查是否已映射到某个书籍
            const existingMapping = Object.entries(this.mappingData.mappings).find(
                ([_, entry]) => entry.notePath === fullPath
            );

            if (!existingMapping) {
                // 文件存在但没有映射，说明是用户手动创建的，需要换名
                fileName = `${baseName} (${counter})`;
                counter++;
            } else {
                // 文件已映射，可能是同名书籍，需要换名
                fileName = `${baseName} (${counter})`;
                counter++;
            }
        }

        return fileName;
    }

    /**
     * 确保文件夹存在
     */
    private async ensureFolderExists(folderPath: string): Promise<void> {
        this.logger.debug(`确保文件夹存在: ${folderPath}`);
        const folders = folderPath.split('/');
        let currentPath = '';

        for (const folder of folders) {
            if (!folder) continue; // 跳过空字符串

            currentPath = currentPath ? `${currentPath}/${folder}` : folder;
            const exists = this.app.vault.getAbstractFileByPath(currentPath);

            if (!exists) {
                this.logger.debug(`创建文件夹: ${currentPath}`);
                try {
                    await this.app.vault.createFolder(currentPath);
                    this.logger.debug(`文件夹创建成功: ${currentPath}`);
                } catch (error) {
                    this.logger.error(`创建文件夹失败: ${currentPath}`, error);
                    throw error;
                }
            } else {
                this.logger.debug(`文件夹已存在: ${currentPath}`);
            }
        }
    }
}
