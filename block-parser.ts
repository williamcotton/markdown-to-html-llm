import {
  BlockNode,
  HeadingNode,
  ParagraphNode,
  CodeBlockNode,
  BlockQuoteNode,
  ListNode,
  ListItemNode,
  HorizontalRuleNode,
  ParseContext,
} from './types';
import {
  peek,
  peekN,
  consume,
  consumeChar,
  consumeString,
  consumeWhile,
  consumeLine,
  peekLine,
  isAtEnd,
  isLineStart,
  countLeadingSpaces,
  isBlankLine,
  consumeBlankLines,
  skipSpaces,
} from './tokenizer';
import { Parser, success, failure, choice, many, optional } from './parser-utils';
import { parseInlineContent } from './inline-parser';
import { parseTable, parseTaskListItem } from './github-extensions';

export const parseHeading: Parser<HeadingNode> = (context: ParseContext) => {
  // Try ATX heading first (# ## ###)
  const atxResult = parseAtxHeading(context);
  if (atxResult.success) return atxResult;
  
  // Try setext heading (underlined with = or -)
  return parseSetextHeading(context);
};

const parseAtxHeading: Parser<HeadingNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  let newContext = context;
  let level = 0;
  
  while (level < 6 && peek(newContext) === '#') {
    level++;
    newContext = consume(newContext);
  }
  
  if (level === 0) return failure(context);
  
  if (peek(newContext) !== ' ' && !isAtEnd(newContext) && peek(newContext) !== '\n') {
    return failure(context);
  }
  
  newContext = skipSpaces(newContext);
  const [content, afterContent] = consumeLine(newContext);
  
  const trimmedContent = content.replace(/#+\s*$/, '');
  const inlineResult = parseInlineContent(trimmedContent);
  if (!inlineResult.success) return failure(context);
  
  return success({
    type: 'heading',
    level: level as 1 | 2 | 3 | 4 | 5 | 6,
    children: inlineResult.value,
  }, afterContent);
};

const parseSetextHeading: Parser<HeadingNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const line = peekLine(context);
  if (isBlankLine(line)) return failure(context);
  
  const [, afterFirstLine] = consumeLine(context);
  const underlineLine = peekLine(afterFirstLine);
  
  // Check if next line is setext underline (= for H1, - for H2)
  const h1Match = underlineLine.match(/^ {0,3}=+\s*$/);
  const h2Match = underlineLine.match(/^ {0,3}-+\s*$/);
  
  if (!h1Match && !h2Match) return failure(context);
  
  const level = h1Match ? 1 : 2;
  const [, afterUnderline] = consumeLine(afterFirstLine);
  
  const inlineResult = parseInlineContent(line.trim());
  if (!inlineResult.success) return failure(context);
  
  return success({
    type: 'heading',
    level: level as 1 | 2,
    children: inlineResult.value,
  }, afterUnderline);
};

export const parseCodeBlock: Parser<CodeBlockNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const line = peekLine(context);
  const fenceMatch = line.match(/^( {0,3})```(.*)$/);
  if (!fenceMatch) {
    return parseIndentedCodeBlock(context);
  }
  
  const [, indent, langInfo] = fenceMatch;
  const language = langInfo.trim() || undefined;
  const [, afterFirstLine] = consumeLine(context);
  
  const lines: string[] = [];
  let newContext = afterFirstLine;
  
  while (!isAtEnd(newContext)) {
    const currentLine = peekLine(newContext);
    const [lineContent, afterLine] = consumeLine(newContext);
    
    if (currentLine.trim() === '```' && currentLine.startsWith(indent)) {
      return success({
        type: 'codeBlock',
        language,
        value: lines.join('\n'),
        fenced: true,
      }, afterLine);
    }
    
    lines.push(currentLine.startsWith(indent) ? currentLine.slice(indent.length) : currentLine);
    newContext = afterLine;
  }
  
  return success({
    type: 'codeBlock',
    language,
    value: lines.join('\n'),
    fenced: true,
  }, newContext);
};

const parseIndentedCodeBlock: Parser<CodeBlockNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const line = peekLine(context);
  if (countLeadingSpaces(line) < 4 || isBlankLine(line)) {
    return failure(context);
  }
  
  const lines: string[] = [];
  let newContext = context;
  
  while (!isAtEnd(newContext)) {
    const currentLine = peekLine(newContext);
    const [lineContent, afterLine] = consumeLine(newContext);
    
    if (isBlankLine(currentLine)) {
      lines.push('');
      newContext = afterLine;
      continue;
    }
    
    if (countLeadingSpaces(currentLine) < 4) {
      break;
    }
    
    lines.push(currentLine.slice(4));
    newContext = afterLine;
  }
  
  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  
  return success({
    type: 'codeBlock',
    language: undefined,
    value: lines.join('\n'),
    fenced: false,
  }, newContext);
};

export const parseBlockQuote: Parser<BlockQuoteNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const line = peekLine(context);
  if (!line.match(/^ {0,3}>/)) return failure(context);
  
  const lines: string[] = [];
  let newContext = context;
  
  while (!isAtEnd(newContext)) {
    const currentLine = peekLine(newContext);
    const [, afterLine] = consumeLine(newContext);
    
    if (currentLine.match(/^ {0,3}>/)) {
      const content = currentLine.replace(/^ {0,3}> ?/, '');
      lines.push(content);
      newContext = afterLine;
    } else if (isBlankLine(currentLine)) {
      lines.push('');
      newContext = afterLine;
    } else {
      break;
    }
  }
  
  const blockContent = lines.join('\n');
  const childResult = parseBlocks(blockContent);
  if (!childResult.success) return failure(context);
  
  return success({
    type: 'blockquote',
    children: childResult.value,
  }, newContext);
};

export const parseHorizontalRule: Parser<HorizontalRuleNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const line = peekLine(context);
  const hrRegex = /^ {0,3}((-\s*){3,}|(\*\s*){3,}|(=\s*){3,})$/;
  
  if (!hrRegex.test(line)) return failure(context);
  
  const [, afterLine] = consumeLine(context);
  return success({ type: 'horizontalRule' }, afterLine);
};

export const parseList: Parser<ListNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const line = peekLine(context);
  const unorderedMatch = line.match(/^ {0,3}([*+-]) /);
  const orderedMatch = line.match(/^ {0,3}(\d{1,9})[.)] /);
  
  if (!unorderedMatch && !orderedMatch) return failure(context);
  
  const ordered = !!orderedMatch;
  const start = ordered ? parseInt(orderedMatch![1], 10) : undefined;
  const items: ListItemNode[] = [];
  let newContext = context;
  let tight = true;
  
  while (!isAtEnd(newContext)) {
    const itemResult = parseListItem(ordered)(newContext);
    if (!itemResult.success) break;
    
    items.push(itemResult.value);
    newContext = itemResult.context;
    
    if (peek(newContext) === '\n') {
      const blankContext = consumeBlankLines(newContext);
      if (blankContext.position !== newContext.position) {
        tight = false;
        newContext = blankContext;
      }
    }
  }
  
  return success({
    type: 'list',
    ordered,
    start: ordered && start !== 1 ? start : undefined,
    tight,
    children: items,
  }, newContext);
};

const parseListItem = (ordered: boolean): Parser<ListItemNode> => (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const line = peekLine(context);
  const unorderedMatch = line.match(/^ {0,3}([*+-]) (.*)/);
  const orderedMatch = line.match(/^ {0,3}\d{1,9}[.)] (.*)/);
  const taskMatch = line.match(/^ {0,3}[*+-] \[([ xX])\] (.*)/);
  
  if (ordered && !orderedMatch) return failure(context);
  if (!ordered && !unorderedMatch && !taskMatch) return failure(context);
  
  const isTaskItem = !!taskMatch;
  const checked = isTaskItem ? taskMatch[1].toLowerCase() === 'x' : undefined;
  const content = isTaskItem ? taskMatch[2] : (ordered ? orderedMatch![1] : unorderedMatch![2]);
  
  const [, afterLine] = consumeLine(context);
  const inlineResult = parseInlineContent(content);
  if (!inlineResult.success) return failure(context);
  
  const paragraph: ParagraphNode = {
    type: 'paragraph',
    children: inlineResult.value,
  };
  
  return success({
    type: 'listItem',
    checked,
    children: [paragraph],
  }, afterLine);
};

export const parseParagraph: Parser<ParagraphNode> = (context: ParseContext) => {
  if (!isLineStart(context)) return failure(context);
  
  const line = peekLine(context);
  if (isBlankLine(line)) return failure(context);
  
  const lines: string[] = [];
  let newContext = context;
  
  while (!isAtEnd(newContext)) {
    const currentLine = peekLine(newContext);
    const [lineContent, afterLine] = consumeLine(newContext);
    
    if (isBlankLine(currentLine)) break;
    
    const nextLine = !isAtEnd(afterLine) ? peekLine(afterLine) : '';
    if (currentLine.match(/^ {0,3}[#>]/) || 
        currentLine.match(/^ {0,3}```/) ||
        currentLine.match(/^ {0,3}((-\s*){3,}|(\*\s*){3,}|(=\s*){3,})$/) ||
        currentLine.match(/^ {0,3}[*+-] /) ||
        currentLine.match(/^ {0,3}\d{1,9}[.)] /)) {
      if (lines.length === 0) break;
    }
    
    lines.push(currentLine);
    newContext = afterLine;
  }
  
  if (lines.length === 0) return failure(context);
  
  const content = lines.join('\n');
  const inlineResult = parseInlineContent(content);
  if (!inlineResult.success) return failure(context);
  
  return success({
    type: 'paragraph',
    children: inlineResult.value,
  }, newContext);
};

export const parseBlock: Parser<BlockNode> = (context: ParseContext) => {
  const parsers = [
    parseHeading,
    parseCodeBlock,
    parseBlockQuote,
    parseHorizontalRule,
    parseTable,
    parseList,
    parseParagraph,
  ];
  
  for (const parser of parsers) {
    const result = parser(context);
    if (result.success) return result;
  }
  
  return failure(context);
};

export const parseBlocks = (input: string): { success: true; value: BlockNode[] } => {
  const context = { input, position: 0, line: 1, column: 1 };
  const blocks: BlockNode[] = [];
  let newContext = consumeBlankLines(context);
  
  while (!isAtEnd(newContext)) {
    const blockResult = parseBlock(newContext);
    if (!blockResult.success) {
      const [, afterLine] = consumeLine(newContext);
      newContext = afterLine;
      continue;
    }
    
    blocks.push(blockResult.value);
    newContext = consumeBlankLines(blockResult.context);
  }
  
  return { success: true, value: blocks };
};