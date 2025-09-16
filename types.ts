export interface Position {
  line: number;
  column: number;
}

export interface SourceLocation {
  start: Position;
  end: Position;
}

export type ASTNode = 
  | BlockNode
  | InlineNode;

export type BlockNode =
  | DocumentNode
  | HeadingNode
  | ParagraphNode
  | CodeBlockNode
  | BlockQuoteNode
  | ListNode
  | ListItemNode
  | HorizontalRuleNode
  | TableNode
  | TableRowNode
  | TableCellNode;

export type InlineNode =
  | TextNode
  | EmphasisNode
  | StrongNode
  | CodeSpanNode
  | LinkNode
  | ImageNode
  | LineBreakNode
  | StrikethroughNode
  | AutolinkNode
  | HtmlInlineNode
  | EntityNode;

export interface BaseNode {
  type: string;
  loc?: SourceLocation;
}

export interface DocumentNode extends BaseNode {
  type: 'document';
  children: BlockNode[];
}

export interface HeadingNode extends BaseNode {
  type: 'heading';
  level: 1 | 2 | 3 | 4 | 5 | 6;
  children: InlineNode[];
}

export interface ParagraphNode extends BaseNode {
  type: 'paragraph';
  children: InlineNode[];
}

export interface CodeBlockNode extends BaseNode {
  type: 'codeBlock';
  language?: string;
  value: string;
  fenced: boolean;
}

export interface BlockQuoteNode extends BaseNode {
  type: 'blockquote';
  children: BlockNode[];
}

export interface ListNode extends BaseNode {
  type: 'list';
  ordered: boolean;
  start?: number;
  tight: boolean;
  children: ListItemNode[];
}

export interface ListItemNode extends BaseNode {
  type: 'listItem';
  checked?: boolean;
  children: BlockNode[];
}

export interface HorizontalRuleNode extends BaseNode {
  type: 'horizontalRule';
}

export interface TableNode extends BaseNode {
  type: 'table';
  align: ('left' | 'right' | 'center' | null)[];
  children: TableRowNode[];
}

export interface TableRowNode extends BaseNode {
  type: 'tableRow';
  children: TableCellNode[];
}

export interface TableCellNode extends BaseNode {
  type: 'tableCell';
  children: InlineNode[];
}

export interface TextNode extends BaseNode {
  type: 'text';
  value: string;
}

export interface EmphasisNode extends BaseNode {
  type: 'emphasis';
  children: InlineNode[];
}

export interface StrongNode extends BaseNode {
  type: 'strong';
  children: InlineNode[];
}

export interface CodeSpanNode extends BaseNode {
  type: 'codeSpan';
  value: string;
}

export interface LinkNode extends BaseNode {
  type: 'link';
  url: string;
  title?: string;
  children: InlineNode[];
}

export interface ImageNode extends BaseNode {
  type: 'image';
  url: string;
  alt: string;
  title?: string;
}

export interface LineBreakNode extends BaseNode {
  type: 'lineBreak';
  hard: boolean;
}

export interface StrikethroughNode extends BaseNode {
  type: 'strikethrough';
  children: InlineNode[];
}

export interface AutolinkNode extends BaseNode {
  type: 'autolink';
  url: string;
  email: boolean;
}

export interface HtmlInlineNode extends BaseNode {
  type: 'htmlInline';
  value: string;
}

export interface EntityNode extends BaseNode {
  type: 'entity';
  value: string;
  name?: string;
}

export interface ParseContext {
  input: string;
  position: number;
  line: number;
  column: number;
}

export type ParseResult<T> = {
  success: true;
  value: T;
  context: ParseContext;
} | {
  success: false;
  context: ParseContext;
}