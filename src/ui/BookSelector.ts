import { App, FuzzySuggestModal } from 'obsidian';
import type { BookInfo } from '../parser/types';
import { Logger } from '../utils/Logger';

/**
 * 书籍选择项
 */
interface BookItem {
    book: BookInfo;
    selected: boolean;
}

/**
 * 书籍选择器Modal
 * 允许用户选择要同步的书籍
 */
export class BookSelectorModal extends FuzzySuggestModal<BookItem> {
    private books: BookInfo[];
    private logger: Logger;
    private onSelect: (selectedBooks: BookInfo[]) => void;
    private selectedItems: Set<string> = new Set();

    constructor(
        app: App,
        books: BookInfo[],
        logger: Logger,
        onSelect: (selectedBooks: BookInfo[]) => void
    ) {
        super(app);
        this.books = books;
        this.logger = logger;
        this.onSelect = onSelect;

        this.setPlaceholder('搜索书籍... (Enter选择，Ctrl+Enter确认同步)');
    }

    getItems(): BookItem[] {
        return this.books.map(book => ({
            book,
            selected: this.selectedItems.has(book.id),
        }));
    }

    getItemText(item: BookItem): string {
        const prefix = item.selected ? '✓ ' : '';
        return `${prefix}${item.book.name}`;
    }

    onChooseItem(item: BookItem, evt: MouseEvent | KeyboardEvent): void {
        // 切换选中状态
        if (this.selectedItems.has(item.book.id)) {
            this.selectedItems.delete(item.book.id);
        } else {
            this.selectedItems.add(item.book.id);
        }

        // 如果是Ctrl+Enter，执行同步
        if ((evt as KeyboardEvent).ctrlKey || (evt as KeyboardEvent).metaKey) {
            this.confirmSelection();
        } else {
            // 否则刷新显示
            this.close();
            this.open();
        }
    }

    /**
     * 确认选择并执行同步
     */
    private confirmSelection(): void {
        const selectedBooks = this.books.filter(book =>
            this.selectedItems.has(book.id)
        );

        if (selectedBooks.length === 0) {
            this.logger.warn('未选择任何书籍');
            return;
        }

        this.logger.info(`选择了 ${selectedBooks.length} 本书籍`);
        this.close();
        this.onSelect(selectedBooks);
    }
}
