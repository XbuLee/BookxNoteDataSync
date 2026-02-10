/**
 * BookxNote数据结构类型定义
 */

/**
 * 书籍信息
 */
export interface BookInfo {
	id: string;           // BookxNote UUID (从notebooks/manifest.json)
	name: string;         // 书籍备注名称（显示名称）
	entry: string;        // 文件夹名称
	refpath: string;      // 实际文件路径
	refhash: string;      // 文件hash
	coverPath: string;    // 封面图片路径
	creation: string;     // 创建时间
	uuid: string;         // 文件UUID
}

/**
 * 高亮/批注标记
 */
export interface Markup {
	id: number;
	date: string;
	page: number;
	type: number;           // 1=文本高亮, 2=截图/手写, 5=文本高亮, 9=文本框
	// 文本高亮相关
	originaltext?: string;  // 文本高亮的原文
	fillcolor?: string;     // 高亮颜色 (ARGB格式，如 "ffffed99")
	textblocks?: Array<{    // 文本块信息（用于定位）
		first: number[];      // [x, y, width, height]
		last: number[];
		length: number;
		rects: number[][];
		start: number;
		text: string;
	}>;
	// 截图相关
	content?: string;       // 批注内容
	imgfile?: string;       // 截图文件名（在imgfiles文件夹）
	annotations?: Array<{   // 附加的截图标注
		content: string;      // 图片文件名
		style: number;
	}>;
	// 新增字段
	title?: string;         // 可选标题
	underline?: boolean;    // 是否下划线
	linecolor?: string;     // 线条颜色 (ARGB格式)
	// 其他字段
	uuid: string;
	docid?: number;         // 文档ID
}

/**
 * 笔记本数据（单本书的完整数据）
 */
export interface NotebookData {
	book: BookInfo;
	markups: Markup[];
	title: string;
}

/**
 * BookxNote notebooks manifest
 */
export interface NotebooksManifest {
	notebooks: Array<{
		id: string;
		name: string;
		entry: string;
		cover: string;
		creation: string;
		type: number;
		remarks?: string;
	}>;
	version: number;
}

/**
 * 单本书的manifest
 */
export interface BookManifest {
	res: Array<{
		id: number;
		name: string;
		refpath: string;
		refhash: string;
		uuid: string;
		ftype: number;
		autoopen: boolean;
		readingProgressPage: number;
		readingProgressPageOffset: number;
	}>;
	resid: number;
	version: number;
}

/**
 * Markups数据结构
 */
export interface MarkupsData {
	title: string;
	markups: Markup[];
	EpubVersion: number;
	filepath: string;
	maxid: number;
	notelinks: any[];
	summaries: any[];
	unimportant: any[];
}

/**
 * 映射文件数据结构
 */
export interface MappingData {
	version: number;
	mappings: {
		[bookId: string]: MappingEntry;
	};
}

/**
 * 单个映射条目
 */
export interface MappingEntry {
	notePath: string;      // Obsidian笔记路径（相对于vault）
	bookName: string;      // 书籍名称
	lastSync: string;      // 最后同步时间 ISO格式
	markupCount: number;   // 标记数量
}
