import { Plugin, Modal, Notice } from 'obsidian';
import { DEFAULT_SETTINGS, BookxNoteSyncSettings, BookxNoteSyncSettingTab } from './settings';
import { Logger } from './utils/Logger';
import { BookxNoteParser } from './parser/BookxNoteParser';
import { MappingManager } from './sync/MappingManager';
import { NoteGenerator } from './sync/NoteGenerator';
import { SyncManager } from './sync/SyncManager';
import { BookSelectorModal } from './ui/BookSelector';
import { StatusBarManager } from './ui/StatusBar';

export default class BookxNoteSyncPlugin extends Plugin {
	settings: BookxNoteSyncSettings;
	private logger: Logger;
	parser: BookxNoteParser | null = null;
	private mappingManager: MappingManager | null = null;
	private noteGenerator: NoteGenerator | null = null;
	syncManager: SyncManager | null = null;
	private statusBarManager: StatusBarManager | null = null;
	private statusBarItem: HTMLElement | null = null;

	async onload() {
		await this.loadSettings();

		// 初始化日志系统
		this.logger = new Logger(this.settings.enableSyncLog);
		this.logger.info('BookxNote同步插件加载中...');

		// 添加命令：打开同步日志
		this.addCommand({
			id: 'open-log',
			name: '打开同步日志',
			callback: () => {
				this.showSyncLog();
			}
		});

		// 添加Ribbon图标按钮（增量同步）
		this.addRibbonIcon('sync', 'BookxNote增量同步', async (evt: MouseEvent) => {
			try {
				const init = await this.initSyncComponents();
				if (!init || !this.syncManager) {
					new Notice('同步组件初始化失败');
					return;
				}
				const result = await this.syncManager.syncIncremental();
				new Notice(`增量同步完成！成功: ${result.success}, 失败: ${result.failed}, 跳过: ${result.skipped}`);
			} catch (error) {
				const err = error as Error;
				new Notice('同步失败：' + err.message);
			}
		});

		// 添加设置Tab
		this.addSettingTab(new BookxNoteSyncSettingTab(this.app, this));

		// 初始化状态栏
		if (this.settings.showSyncStatus) {
			this.initStatusBar();
		}

		// 添加命令：重建映射关系
		this.addCommand({
			id: 'rebuild-mapping',
			name: '重建映射关系',
			callback: async () => {
				await this.rebuildMapping();
			}
		});

		this.logger.success('BookxNote同步插件加载完成！');
	}

	onunload() {
		this.logger.info('BookxNote同步插件卸载');
		if (this.statusBarManager) {
			this.statusBarManager.remove();
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
		// 更新日志系统
		if (this.logger) {
			this.logger.setEnabled(this.settings.enableSyncLog);
		}
	}

	/**
	 * 初始化同步组件（公开，供设置页面调用）
	 */
	async initSyncComponents(): Promise<boolean> {
		// 验证配置
		if (!this.settings.bookxnoteDataPath) {
			this.logger.error('请先在设置中配置BookxNote数据路径');
			return false;
		}

		// 初始化解析器
		this.parser = new BookxNoteParser(this.settings.bookxnoteDataPath, this.logger);

		// 验证数据路径
		const isValid = await this.parser.validateDataPath();
		if (!isValid) {
			this.logger.error('BookxNote数据路径无效，请检查配置');
			return false;
		}

		// 初始化映射管理器
		this.mappingManager = new MappingManager(
			this.app,
			this.settings.mappingFilePath,
			this.logger
		);
		await this.mappingManager.load();

		// 初始化笔记生成器
		this.noteGenerator = new NoteGenerator(
			this.logger,
			this.settings.bookxnoteDataPath,
			this.settings.preserveColor,
			this.settings.showPageNumber,
			this.settings.showDateTime,
			this.settings.template,
			this.settings.weakenOriginalText,
			this.settings.originalTextItalic,
			this.settings.originalTextFontSize,
			this.settings.originalTextOpacity
		);

		// 初始化同步管理器
		this.syncManager = new SyncManager(
			this.app,
			this.parser,
			this.mappingManager,
			this.noteGenerator,
			this.logger,
			this.settings.obsidianNotesFolder
		);

		return true;
	}

	/**
	 * 执行同步
	 */
	private async performSync(mode: 'all' | 'incremental'): Promise<void> {
		try {
			// 初始化组件
			const initialized = await this.initSyncComponents();
			if (!initialized || !this.syncManager) {
				return;
			}

			this.logger.info(`开始${mode === 'all' ? '全量' : '增量'}同步...`);

			let result;
			if (mode === 'all') {
				result = await this.syncManager.syncAll();
			} else {
				result = await this.syncManager.syncIncremental();
			}

			// 更新状态栏
			if (this.statusBarManager) {
				const skipped = 'skipped' in result ? (result as any).skipped as number : 0;
				this.statusBarManager.updateSyncStatus(
					result.success,
					result.failed,
					skipped
				);
			}
		} catch (error) {
			this.logger.error('同步失败', error);
		}
	}

	/**
	 * 选择并同步书籍
	 */
	private async selectAndSyncBooks(): Promise<void> {
		try {
			// 初始化组件
			const initialized = await this.initSyncComponents();
			if (!initialized || !this.parser || !this.syncManager) {
				return;
			}

			// 获取所有书籍
			const books = await this.parser.getAllBooks();

			if (books.length === 0) {
				this.logger.warn('没有找到任何书籍');
				return;
			}

			// 显示选择器
			new BookSelectorModal(
				this.app,
				books,
				this.logger,
				async (selectedBooks) => {
					const bookIds = selectedBooks.map(b => b.id);
					const result = await this.syncManager!.syncBooks(bookIds);

					// 更新状态栏
					if (this.statusBarManager) {
						this.statusBarManager.updateSyncStatus(result.success, result.failed);
					}
				}
			).open();
		} catch (error) {
			this.logger.error('选择书籍失败', error);
		}
	}

	/**
	 * 显示同步日志
	 */
	private showSyncLog(): void {
		const logs = this.logger.getFormattedLogs();
		new SyncLogModal(this.app, logs).open();
	}

	/**
	 * 初始化状态栏
	 */
	initStatusBar(): void {
		if (!this.statusBarItem) {
			this.statusBarItem = this.addStatusBarItem();
		}
		this.statusBarManager = new StatusBarManager(this.statusBarItem);
	}

	/**
	 * 移除状态栏
	 */
	removeStatusBar(): void {
		if (this.statusBarManager) {
			this.statusBarManager.remove();
			this.statusBarManager = null;
		}
		this.statusBarItem = null;
	}

	/**
	 * 重建映射关系
	 */
	private async rebuildMapping(): Promise<void> {
		try {
			const initialized = await this.initSyncComponents();
			if (!initialized || !this.parser || !this.mappingManager) {
				return;
			}

			// 获取所有书籍
			const books = await this.parser.getAllBooks();
			this.logger.info(`开始重建映射关系，共 ${books.length} 本书`);

			// 扫描现有笔记
			const notesFolder = this.settings.obsidianNotesFolder;
			const files = this.app.vault.getMarkdownFiles();

			let rebuilt = 0;
			for (const book of books) {
				// 在笔记中查找匹配的文件
				for (const file of files) {
					if (file.path.startsWith(notesFolder)) {
						const content = await this.app.vault.read(file);
						// 检查frontmatter中的book_id
						if (content.includes(`book_id: "${book.id}"`)) {
							// 更新映射
							const bookData = await this.parser.getBookData(book.id);
							if (bookData) {
								await this.mappingManager.updateMapping(
									book.id,
									file.path,
									book.name,
									bookData.markups.length
								);
								rebuilt++;
							}
							break;
						}
					}
				}
			}

			this.logger.success(`重建映射关系完成！重建 ${rebuilt} 个映射`);
		} catch (error) {
			this.logger.error('重建映射关系失败', error);
		}
	}

	/**
	 * 执行全量同步（供设置页面调用）
	 */
	async performFullSync(): Promise<{ success: number; failed: number }> {
		const initialized = await this.initSyncComponents();
		if (!initialized || !this.syncManager) {
			throw new Error('同步组件未初始化');
		}
		return await this.syncManager.syncAll();
	}

	/**
	 * 同步指定书籍（供设置页面调用）
	 */
	async performBooksSync(bookIds: string[]): Promise<{ success: number; failed: number }> {
		const initialized = await this.initSyncComponents();
		if (!initialized || !this.syncManager) {
			throw new Error('同步组件未初始化');
		}
		return await this.syncManager.syncBooks(bookIds);
	}
}

/**
 * 同步日志Modal
 */
class SyncLogModal extends Modal {
	private logs: string;

	constructor(app: any, logs: string) {
		super(app);
		this.logs = logs;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.empty();

		contentEl.createEl('h2', { text: '同步日志' });

		const pre = contentEl.createEl('pre');
		pre.style.maxHeight = '500px';
		pre.style.overflow = 'auto';
		pre.style.padding = '10px';
		pre.style.backgroundColor = 'var(--background-secondary)';
		pre.setText(this.logs || '暂无日志');
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}

