import { App, PluginSettingTab, Setting } from 'obsidian';
import type BookxNoteSyncPlugin from './main';

/**
 * 插件配置接口
 */
export interface BookxNoteSyncSettings {
	bookxnoteDataPath: string;          // BookxNote数据文件夹路径
	obsidianNotesFolder: string;        // Obsidian笔记存放文件夹
	mappingFilePath: string;            // 映射文件存放路径（支持自定义到共用文件夹）
	// 功能1-4配置
	preserveHighlightColor: boolean;    // 是否保留高亮颜色
	showSyncStatus: boolean;            // 是否在状态栏显示同步状态
	enableSyncLog: boolean;             // 是否启用同步日志
	// 笔记格式配置
	showPageNumber: boolean;            // 是否显示页码
	showDateTime: boolean;              // 是否显示时间
}

/**
 * 默认配置
 */
export const DEFAULT_SETTINGS: BookxNoteSyncSettings = {
	bookxnoteDataPath: '',
	obsidianNotesFolder: '读书笔记',
	mappingFilePath: 'bookxnote-sync',  // 改为不使用.开头
	preserveHighlightColor: true,
	showSyncStatus: true,
	enableSyncLog: true,
	showPageNumber: true,
	showDateTime: true,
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

		// 功能开关区域
		containerEl.createEl('h3', { text: '功能选项' });

		// 高亮颜色保留
		new Setting(containerEl)
			.setName('保留高亮颜色')
			.setDesc('在笔记中保留BookxNote的高亮颜色')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.preserveHighlightColor)
				.onChange(async (value) => {
					this.plugin.settings.preserveHighlightColor = value;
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
			.setDesc('在笔记中显示高亮所在的页码（技术笔记可关闭）')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showPageNumber)
				.onChange(async (value) => {
					this.plugin.settings.showPageNumber = value;
					await this.plugin.saveSettings();
				}));

		// 显示时间
		new Setting(containerEl)
			.setName('显示时间')
			.setDesc('在笔记中显示高亮创建的时间（技术笔记可关闭）')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showDateTime)
				.onChange(async (value) => {
					this.plugin.settings.showDateTime = value;
					await this.plugin.saveSettings();
				}));
	}
}
