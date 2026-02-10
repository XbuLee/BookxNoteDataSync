import { App, PluginSettingTab, Setting, Notice, Modal } from 'obsidian';
import type BookxNoteSyncPlugin from './main';
import type { BookInfo } from './parser/types';

/**
 * 插件配置接口
 */
export interface BookxNoteSyncSettings {
	bookxnoteDataPath: string;          // BookxNote数据文件夹路径
	obsidianNotesFolder: string;        // Obsidian笔记存放文件夹
	mappingFilePath: string;            // 映射文件存放路径（支持自定义到共用文件夹）
	// 功能1-4配置
	preserveColor: boolean;    // 是否保留高亮颜色
	showSyncStatus: boolean;            // 是否在状态栏显示同步状态
	enableSyncLog: boolean;             // 是否启用同步日志
	// 笔记格式配置
	showPageNumber: boolean;            // 是否显示页码
	showDateTime: boolean;              // 是否显示时间
	template: string;  // 模板ID
	// 原文弱化配置
	weakenOriginalText: boolean;        // 是否启用原文弱化
	originalTextItalic: boolean;        // 原文是否斜体
	originalTextFontSize: number;       // 原文字体大小（0.8 表示 0.8em）
	originalTextOpacity: number;        // 原文透明度（0.6 表示 60%）
}

/**
 * 默认配置
 */
export const DEFAULT_SETTINGS: BookxNoteSyncSettings = {
	bookxnoteDataPath: '',
	obsidianNotesFolder: '读书笔记',
	mappingFilePath: 'bookxnote-sync',
	preserveColor: true,
	showSyncStatus: true,
	enableSyncLog: true,
	showPageNumber: true,
	showDateTime: true,
	template: 'default',
	weakenOriginalText: true,       // 默认启用弱化
	originalTextItalic: false,      // 默认不斜体
	originalTextFontSize: 0.8,      // 默认 0.8em
	originalTextOpacity: 0.6        // 默认 60% 透明度
};

/**
 * 设置界面Tab
 */
export class BookxNoteSyncSettingTab extends PluginSettingTab {
	plugin: BookxNoteSyncPlugin;

	constructor(app: App, plugin: BookxNoteSyncPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		// 标题
		containerEl.createEl('h2', { text: 'BookxNote 同步设置' });

		// BookxNote数据路径
		new Setting(containerEl)
			.setName('BookxNote数据文件夹路径')
			.setDesc('BookxNote的数据文件夹路径，例如：E:\\OneDrive\\BookxNoteData-Onedrive')
			.addText(text => text
				.setPlaceholder('输入BookxNote数据路径')
				.setValue(this.plugin.settings.bookxnoteDataPath)
				.onChange(async (value) => {
					this.plugin.settings.bookxnoteDataPath = value;
					await this.plugin.saveSettings();
				}));

		// Obsidian笔记文件夹
		new Setting(containerEl)
			.setName('Obsidian笔记存放文件夹')
			.setDesc('同步后的笔记存放在Obsidian中的文件夹（相对于vault根目录）')
			.addText(text => text
				.setPlaceholder('读书笔记')
				.setValue(this.plugin.settings.obsidianNotesFolder)
				.onChange(async (value) => {
					this.plugin.settings.obsidianNotesFolder = value;
					await this.plugin.saveSettings();
				}));

		// 映射文件路径
		new Setting(containerEl)
			.setName('映射文件存放文件夹')
			.setDesc('映射文件存放的文件夹路径（相对于vault根目录），用于追踪书籍和笔记的对应关系')
			.addText(text => text
				.setPlaceholder('.bookxnote-sync')
				.setValue(this.plugin.settings.mappingFilePath)
				.onChange(async (value) => {
					this.plugin.settings.mappingFilePath = value;
					await this.plugin.saveSettings();
				}));

		// 同步操作区域
		containerEl.createEl('h3', { text: '同步操作' });

		// 全量同步按钮
		new Setting(containerEl)
			.setName('全量同步所有书籍')
			.setDesc('重新同步所有书籍，会覆盖现有笔记')
			.addButton(button => button
				.setButtonText('全量同步')
				.onClick(async () => {
					button.setDisabled(true);
					button.setButtonText('同步中...');
					try {
						const result = await this.plugin.performFullSync();
						new Notice(`全量同步完成！成功: ${result.success}, 失败: ${result.failed}`);
					} catch (error) {
						const err = error as Error;
						new Notice('同步失败：' + err.message);
					} finally {
						button.setDisabled(false);
						button.setButtonText('全量同步');
					}
				}));

		// 增量同步按钮
		new Setting(containerEl)
			.setName('增量同步')
			.setDesc('只同步有新增笔记的书籍')
			.addButton(button => button
				.setButtonText('增量同步')
				.setCta()
				.onClick(async () => {
					button.setDisabled(true);
					button.setButtonText('同步中...');
					try {
						const syncManager = this.plugin['syncManager'];
						if (syncManager) {
							const result = await syncManager.syncIncremental();
							new Notice(`增量同步完成！成功: ${result.success}, 失败: ${result.failed}, 跳过: ${result.skipped}`);
						} else {
							new Notice('同步组件未初始化');
						}
					} catch (error) {
						const err = error as Error;
						new Notice('同步失败：' + err.message);
					} finally {
						button.setDisabled(false);
						button.setButtonText('增量同步');
					}
				}));

		// 选择书籍同步按钮  
		new Setting(containerEl)
			.setName('选择书籍同步')
			.setDesc('选择特定书籍进行全量同步')
			.addButton(button => button
				.setButtonText('选择书籍')
				.onClick(async () => {
					new BookSelectionModal(this.app, this.plugin).open();
				}));

		// 功能开关区域
		containerEl.createEl('h3', { text: '功能选项' });

		// 高亮颜色保留
		new Setting(containerEl)
			.setName('保留高亮颜色')
			.setDesc('在笔记中使用 <mark> 标签保留 BookxNote 的高亮颜色')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.preserveColor)
				.onChange(async (value) => {
					this.plugin.settings.preserveColor = value;
					await this.plugin.saveSettings();
				}));

		// 同步状态显示
		new Setting(containerEl)
			.setName('显示同步状态')
			.setDesc('在状态栏显示最后同步时间和结果')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showSyncStatus)
				.onChange(async (value) => {
					this.plugin.settings.showSyncStatus = value;
					await this.plugin.saveSettings();
					// 更新状态栏显示
					if (value) {
						this.plugin.initStatusBar();
					} else {
						this.plugin.removeStatusBar();
					}
				}));

		// 同步日志
		new Setting(containerEl)
			.setName('启用同步日志')
			.setDesc('记录详细的同步日志，便于调试和查看同步历史')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.enableSyncLog)
				.onChange(async (value) => {
					this.plugin.settings.enableSyncLog = value;
					await this.plugin.saveSettings();
				}));

		// 笔记格式配置区域
		containerEl.createEl('h3', { text: '笔记格式' });

		// 显示页码
		new Setting(containerEl)
			.setName('显示页码')
			.setDesc('在每条笔记中显示页码')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showPageNumber)
				.onChange(async (value) => {
					this.plugin.settings.showPageNumber = value;
					await this.plugin.saveSettings();
				}));

		// 显示时间
		new Setting(containerEl)
			.setName('显示时间')
			.setDesc('在每条笔记中显示批注时间')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showDateTime)
				.onChange(async (value) => {
					this.plugin.settings.showDateTime = value;
					await this.plugin.saveSettings();
				}));

		// 模板选择
		new Setting(containerEl)
			.setName('笔记模板')
			.setDesc('选择生成笔记的模板格式')
			.addDropdown(dropdown => dropdown
				.addOption('default', '默认格式 - 完整详细')
				.addOption('simple', '简洁格式 - 只保留核心内容')
				.addOption('dataview', 'Dataview格式 - 搭配Dataview查询')
				.setValue(this.plugin.settings.template)
				.onChange(async (value) => {
					this.plugin.settings.template = value;
					await this.plugin.saveSettings();
				}));

		// 原文弱化样式总开关
		new Setting(containerEl)
			.setName('弱化原文样式')
			.setDesc('启用后原文会弱化显示，批注用引用块突出（让批注更醒目）')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.weakenOriginalText)
				.onChange(async (value) => {
					this.plugin.settings.weakenOriginalText = value;
					await this.plugin.saveSettings();
				}));

		// 原文斜体
		new Setting(containerEl)
			.setName('原文斜体')
			.setDesc('原文是否使用斜体显示')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.originalTextItalic)
				.onChange(async (value) => {
					this.plugin.settings.originalTextItalic = value;
					await this.plugin.saveSettings();
				}));

		// 原文字体大小
		new Setting(containerEl)
			.setName('原文字体大小')
			.setDesc('原文字体大小倍数（1.0 = 正常大小，0.8 = 80%）')
			.addText(text => text
				.setPlaceholder('0.8')
				.setValue(String(this.plugin.settings.originalTextFontSize))
				.onChange(async (value) => {
					const num = parseFloat(value);
					if (!isNaN(num) && num > 0 && num <= 2) {
						this.plugin.settings.originalTextFontSize = num;
						await this.plugin.saveSettings();
					}
				}));

		// 原文透明度
		new Setting(containerEl)
			.setName('原文透明度')
			.setDesc('原文透明度（1.0 = 完全不透明，0.6 = 60%透明）')
			.addText(text => text
				.setPlaceholder('0.6')
				.setValue(String(this.plugin.settings.originalTextOpacity))
				.onChange(async (value) => {
					const num = parseFloat(value);
					if (!isNaN(num) && num >= 0.1 && num <= 1) {
						this.plugin.settings.originalTextOpacity = num;
						await this.plugin.saveSettings();
					}
				}));
	}
}

/**
 * 书籍选择模态框
 */
class BookSelectionModal extends Modal {
	private plugin: BookxNoteSyncPlugin;
	private books: BookInfo[] = [];
	private selectedBooks: Set<string> = new Set();

	constructor(app: App, plugin: BookxNoteSyncPlugin) {
		super(app);
		this.plugin = plugin;
	}

	async onOpen() {
		const { contentEl } = this;
		contentEl.empty();

		contentEl.createEl('h2', { text: '选择要同步的书籍' });

		// 加载书籍列表
		try {
			const parser = this.plugin.parser;
			if (!parser) {
				const init = await this.plugin.initSyncComponents();
				if (!init || !this.plugin.parser) {
					new Notice('无法加载书籍列表');
					this.close();
					return;
				}
			}

			this.books = await this.plugin.parser!.getAllBooks();

			if (this.books.length === 0) {
				contentEl.createEl('p', { text: '没有找到书籍' });
				return;
			}

			// 全选/全不选按钮
			const selectAllContainer = contentEl.createDiv();
			selectAllContainer.style.marginBottom = '10px';
			selectAllContainer.style.display = 'flex';
			selectAllContainer.style.gap = '10px';

			const selectAllBtn = selectAllContainer.createEl('button', { text: '全选' });
			selectAllBtn.onclick = () => {
				this.books.forEach(book => this.selectedBooks.add(book.id));
				this.refreshBookList(contentEl);
			};

			const selectNoneBtn = selectAllContainer.createEl('button', { text: '全不选' });
			selectNoneBtn.onclick = () => {
				this.selectedBooks.clear();
				this.refreshBookList(contentEl);
			};

			// 书籍列表容器
			const booksContainer = contentEl.createDiv();
			booksContainer.style.maxHeight = '400px';
			booksContainer.style.overflowY = 'auto';
			booksContainer.style.marginBottom = '20px';

			this.renderBookList(booksContainer);

			// 同步按钮
			const syncButton = contentEl.createEl('button', {
				text: `同步选中书籍 (${this.selectedBooks.size})`,
				cls: 'mod-cta'
			});
			syncButton.style.width = '100%';
			syncButton.onclick = async () => {
				if (this.selectedBooks.size === 0) {
					new Notice('请先选择书籍');
					return;
				}

				syncButton.disabled = true;
				syncButton.setText('同步中...');
				try {
					const result = await this.plugin.performBooksSync(Array.from(this.selectedBooks));
					new Notice(`同步完成！成功: ${result.success}, 失败: ${result.failed}`);
					this.close();
				} catch (error) {
					const err = error as Error;
					new Notice('同步失败：' + err.message);
					syncButton.disabled = false;
					syncButton.setText(`同步选中书籍 (${this.selectedBooks.size})`);
				}
			};

		} catch (error) {
			const err = error as Error;
			new Notice('加载书籍列表失败：' + err.message);
			this.close();
		}
	}

	private renderBookList(container: HTMLElement) {
		container.empty();

		for (const book of this.books) {
			new Setting(container)
				.setName(book.name)
				.setDesc(`UUID: ${book.uuid}`)
				.addToggle(toggle => toggle
					.setValue(this.selectedBooks.has(book.id))
					.onChange(value => {
						if (value) {
							this.selectedBooks.add(book.id);
						} else {
							this.selectedBooks.delete(book.id);
						}
					}));
		}
	}

	private refreshBookList(containerEl: HTMLElement) {
		// 找到书籍列表容器并刷新
		const booksContainers = containerEl.querySelectorAll('div');
		for (const div of Array.from(booksContainers)) {
			if (div.style.maxHeight === '400px') {
				this.renderBookList(div);
				break;
			}
		}

		// 更新同步按钮文字
		const buttons = containerEl.querySelectorAll('button');
		for (const btn of Array.from(buttons)) {
			if (btn.textContent?.includes('同步选中书籍')) {
				btn.setText(`同步选中书籍 (${this.selectedBooks.size})`);
				break;
			}
		}
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}

