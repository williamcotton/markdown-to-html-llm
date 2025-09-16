import {
  InlineNode,
  TableNode,
  TableRowNode,
  StrikethroughNode,
  ListItemNode,
  ParseContext,
} from './types';
import {
  peek,
  peekN,
  consume,
  consumeLine,
  peekLine,
  isAtEnd,
  isLineStart,
} from './tokenizer';
import { Parser, success, failure } from './parser-utils';
import { parseInlineContent } from './inline-parser';

export const parseStrikethrough: Parser<StrikethroughNode> = (context: ParseContext) => {
  if (peekN(context, 2) !== '~~') return failure(context);
  
  const afterDelim = consume(context, 2);
  const children: InlineNode[] = [];
  let newContext = afterDelim;
  
  while (!isAtEnd(newContext) && peekN(newContext, 2) !== '~~') {
    if (peek(newContext) === '\\' && !isAtEnd(consume(newContext))) {
      children.push({
        type: 'text',
        value: peek(consume(newContext)),
      });
      newContext = consume(newContext, 2);
    } else {
      const char = peek(newContext);
      if (char === '*' || char === '_' || char === '`' || char === '[' || char === '!') {
        break;
      }
      children.push({
        type: 'text',
        value: char,
      });
      newContext = consume(newContext);
    }
  }
  
  if (peekN(newContext, 2) !== '~~') return failure(context);
  
  return success({
    type: 'strikethrough',
    children,
  }, consume(newContext, 2));
};

export const parseTable: Parser<TableNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const firstLine = peekLine(context);
  if (!firstLine.includes('|')) return failure(context);
  
  const [, afterFirstLine] = consumeLine(context);
  const secondLine = peekLine(afterFirstLine);
  
  if (!secondLine.match(/^\s*\|?(\s*:?-+:?\s*\|\s*)*:?-+:?\s*\|?\s*$/)) {
    return failure(context);
  }
  
  const alignments = parseTableAlignment(secondLine);
  const [, afterSecondLine] = consumeLine(afterFirstLine);
  
  const headerCells = parseTableRow(firstLine);
  const headerRow: TableRowNode = {
    type: 'tableRow',
    children: headerCells.map(cell => ({
      type: 'tableCell',
      children: parseInlineContent(cell).value,
    })),
  };
  
  const rows: TableRowNode[] = [headerRow];
  let newContext = afterSecondLine;
  
  while (!isAtEnd(newContext)) {
    const line = peekLine(newContext);
    if (!line.includes('|') || line.trim() === '') break;
    
    const cells = parseTableRow(line);
    rows.push({
      type: 'tableRow',
      children: cells.map(cell => ({
        type: 'tableCell',
        children: parseInlineContent(cell).value,
      })),
    });
    
    const [, afterLine] = consumeLine(newContext);
    newContext = afterLine;
  }
  
  return success({
    type: 'table',
    align: alignments,
    children: rows,
  }, newContext);
};

const parseTableRow = (line: string): string[] => {
  const trimmed = line.trim();
  const content = trimmed.startsWith('|') ? trimmed.slice(1) : trimmed;
  const withoutEnd = content.endsWith('|') ? content.slice(0, -1) : content;
  
  return withoutEnd.split('|').map(cell => cell.trim());
};

const parseTableAlignment = (line: string): ('left' | 'right' | 'center' | null)[] => {
  const cells = parseTableRow(line);
  return cells.map(cell => {
    const trimmed = cell.trim();
    if (trimmed.startsWith(':') && trimmed.endsWith(':')) return 'center';
    if (trimmed.startsWith(':')) return 'left';
    if (trimmed.endsWith(':')) return 'right';
    return null;
  });
};

export const parseTaskListItem: Parser<ListItemNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const line = peekLine(context);
  const match = line.match(/^ {0,3}[*+-] \[([ xX])\] (.*)/);
  
  if (!match) return failure(context);
  
  const [, checkChar, content] = match;
  const checked = checkChar.toLowerCase() === 'x';
  
  const [, afterLine] = consumeLine(context);
  const inlineResult = parseInlineContent(content);
  
  return success({
    type: 'listItem',
    checked,
    children: [{
      type: 'paragraph',
      children: inlineResult.value,
    }],
  }, afterLine);
};