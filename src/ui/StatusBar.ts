import { setIcon } from 'obsidian';

/**
 * 状态栏管理器
 */
export class StatusBarManager {
    private statusBarItem: HTMLElement;
    private lastSyncTime: string | null = null;
    private lastSyncResult: string | null = null;

    constructor(statusBarItem: HTMLElement) {
        this.statusBarItem = statusBarItem;
        this.statusBarItem.addClass('bookxnote-sync-status');
        this.update();
    }

    /**
     * 更新同步状态
     */
    updateSyncStatus(success: number, failed: number, skipped: number = 0): void {
        this.lastSyncTime = new Date().toLocaleString('zh-CN');

        if (failed === 0) {
            if (skipped > 0) {
                this.lastSyncResult = `✅ 成功${success}, 跳过${skipped}`;
            } else {
                this.lastSyncResult = `✅ 成功${success}`;
            }
        } else {
            this.lastSyncResult = `⚠️ 成功${success}, 失败${failed}`;
        }

        this.update();
    }

    /**
     * 更新显示
     */
    private update(): void {
        this.statusBarItem.empty();

        // 添加图标
        const icon = this.statusBarItem.createSpan({ cls: 'bookxnote-sync-icon' });
        setIcon(icon, 'book-open');

        // 添加文本
        const text = this.statusBarItem.createSpan({ cls: 'bookxnote-sync-text' });

        if (this.lastSyncTime) {
            text.setText(`BookxNote: ${this.lastSyncTime} ${this.lastSyncResult || ''}`);
            this.statusBarItem.setAttribute('aria-label', `最后同步: ${this.lastSyncTime}\n${this.lastSyncResult}`);
        } else {
            text.setText('BookxNote: 未同步');
            this.statusBarItem.setAttribute('aria-label', '点击查看BookxNote同步状态');
        }
    }

    /**
     * 清除状态
     */
    clear(): void {
        this.lastSyncTime = null;
        this.lastSyncResult = null;
        this.update();
    }

    /**
     * 移除状态栏
     */
    remove(): void {
        this.statusBarItem.remove();
    }
}
