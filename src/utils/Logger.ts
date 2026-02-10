import { Notice } from 'obsidian';

/**
 * 日志级别
 */
export enum LogLevel {
    DEBUG = 'DEBUG',
    INFO = 'INFO',
    WARN = 'WARN',
    ERROR = 'ERROR',
}

/**
 * 日志条目
 */
export interface LogEntry {
    timestamp: string;
    level: LogLevel;
    message: string;
    details?: any;
}

/**
 * 日志管理器
 */
export class Logger {
    private logs: LogEntry[] = [];
    private enabled: boolean;
    private maxLogs: number = 1000; // 最多保存1000条日志

    constructor(enabled: boolean = true) {
        this.enabled = enabled;
    }

    /**
     * 启用/禁用日志
     */
    setEnabled(enabled: boolean): void {
        this.enabled = enabled;
    }

    /**
     * 记录日志
     */
    private log(level: LogLevel, message: string, details?: any): void {
        if (!this.enabled) return;

        const entry: LogEntry = {
            timestamp: new Date().toISOString(),
            level,
            message,
            details,
        };

        this.logs.push(entry);

        // 限制日志数量
        if (this.logs.length > this.maxLogs) {
            this.logs.shift();
        }

        // 输出到控制台
        const consoleMsg = `[BookxNote Sync] [${level}] ${message}`;
        switch (level) {
            case LogLevel.DEBUG:
                console.debug(consoleMsg, details);
                break;
            case LogLevel.INFO:
                console.info(consoleMsg, details);
                break;
            case LogLevel.WARN:
                console.warn(consoleMsg, details);
                break;
            case LogLevel.ERROR:
                console.error(consoleMsg, details);
                break;
        }
    }

    debug(message: string, details?: any): void {
        this.log(LogLevel.DEBUG, message, details);
    }

    info(message: string, details?: any): void {
        this.log(LogLevel.INFO, message, details);
    }

    warn(message: string, details?: any): void {
        this.log(LogLevel.WARN, message, details);
    }

    error(message: string, details?: any): void {
        this.log(LogLevel.ERROR, message, details);
        // 错误信息也显示通知
        new Notice(`❌ ${message}`);
    }

    /**
     * 显示成功通知
     */
    success(message: string): void {
        this.info(message);
        new Notice(`✅ ${message}`);
    }

    /**
     * 获取所有日志
     */
    getLogs(): LogEntry[] {
        return [...this.logs];
    }

    /**
     * 获取格式化的日志文本
     */
    getFormattedLogs(): string {
        return this.logs.map(entry => {
            const details = entry.details ? `\n  ${JSON.stringify(entry.details, null, 2)}` : '';
            return `[${entry.timestamp}] [${entry.level}] ${entry.message}${details}`;
        }).join('\n');
    }

    /**
     * 清空日志
     */
    clear(): void {
        this.logs = [];
    }
}
