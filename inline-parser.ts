import {
  InlineNode,
  TextNode,
  EmphasisNode,
  StrongNode,
  CodeSpanNode,
  LinkNode,
  ImageNode,
  LineBreakNode,
  AutolinkNode,
  HtmlInlineNode,
  EntityNode,
  ParseContext,
} from './types';
import {
  createContext,
  peek,
  peekN,
  consume,
  consumeChar,
  consumeString,
  consumeWhile,
  consumeUntil,
  isAtEnd,
} from './tokenizer';
import { Parser, success, failure, choice, many } from './parser-utils';
import { parseStrikethrough } from './github-extensions';

export const parseText: Parser<TextNode> = (context: ParseContext) => {
  if (isAtEnd(context)) return failure(context);
  
  const [text, newContext] = consumeWhile(context, (char) => {
    return char !== '*' && char !== '_' && char !== '`' && 
           char !== '[' && char !== ']' && char !== '!' &&
           char !== '<' && char !== '\\' && char !== '\n' &&
           char !== '&' && char !== '~';
  });
  
  if (text.length === 0) return failure(context);
  
  return success({
    type: 'text',
    value: text,
  }, newContext);
};

export const parseCodeSpan: Parser<CodeSpanNode> = (context: ParseContext) => {
  if (peek(context) !== '`') return failure(context);
  
  let backticks = 0;
  let newContext = context;
  while (peek(newContext) === '`') {
    backticks++;
    newContext = consume(newContext);
  }
  
  if (peek(newContext) === ' ') {
    newContext = consume(newContext);
  }
  
  let content = '';
  let scanContext = newContext;
  while (!isAtEnd(scanContext)) {
    const remaining = scanContext.input.slice(scanContext.position);
    if (remaining.startsWith('`'.repeat(backticks))) break;
    content += peek(scanContext);
    scanContext = consume(scanContext);
  }
  const afterContent = scanContext;
  
  if (isAtEnd(afterContent) || !peekN(afterContent, backticks).startsWith('`'.repeat(backticks))) {
    return failure(context);
  }
  
  let finalContent = content;
  if (finalContent.endsWith(' ') && finalContent.length > 1) {
    finalContent = finalContent.slice(0, -1);
  }
  
  const finalContext = consume(afterContent, backticks);
  
  return success({
    type: 'codeSpan',
    value: finalContent,
  }, finalContext);
};

export const parseEmphasis: Parser<EmphasisNode> = (context: ParseContext) => {
  const char = peek(context);
  if (char !== '*' && char !== '_') return failure(context);
  
  // Don't parse if this is actually strong emphasis
  if (peek(context, 1) === char) return failure(context);
  
  // Check for proper emphasis delimiter rules
  if (!canOpenEmphasis(context, char)) return failure(context);
  
  const afterDelim = consume(context);
  const children: InlineNode[] = [];
  let newContext = afterDelim;
  
  while (!isAtEnd(newContext) && (peek(newContext) !== char || !canCloseEmphasis(newContext, char))) {
    if (peek(newContext) === char && !canCloseEmphasis(newContext, char)) {
      children.push({
        type: 'text',
        value: char,
      });
      newContext = consume(newContext);
      continue;
    }
    
    if (peek(newContext) === '\\' && !isAtEnd(consume(newContext))) {
      children.push({
        type: 'text',
        value: peek(consume(newContext)),
      });
      newContext = consume(newContext, 2);
    } else {
      // Parse other inline elements but avoid infinite recursion
      const parsers = [parseCodeSpan, parseAutolink, parseHtmlInline, parseEntity];
      let parsed = false;
      
      for (const parser of parsers) {
        const result = parser(newContext);
        if (result.success) {
          children.push(result.value);
          newContext = result.context;
          parsed = true;
          break;
        }
      }
      
      if (!parsed) {
        children.push({
          type: 'text',
          value: peek(newContext),
        });
        newContext = consume(newContext);
      }
    }
  }
  
  if (peek(newContext) !== char) return failure(context);
  
  return success({
    type: 'emphasis',
    children,
  }, consume(newContext));
};

const canOpenEmphasis = (context: ParseContext, char: string): boolean => {
  const before = context.position > 0 ? context.input[context.position - 1] : ' ';
  const after = peek(context, 1);
  return !(/\s/.test(after)) && !(char === '_' && /\w/.test(before));
};

const canCloseEmphasis = (context: ParseContext, char: string): boolean => {
  const before = context.position > 0 ? context.input[context.position - 1] : ' ';
  const after = peek(context, 1);
  return !(/\s/.test(before)) && !(char === '_' && /\w/.test(after));
};

export const parseStrong: Parser<StrongNode> = (context: ParseContext) => {
  const char = peek(context);
  if (char !== '*' && char !== '_') return failure(context);
  if (peek(context, 1) !== char) return failure(context);
  
  const afterDelim = consume(context, 2);
  const children: InlineNode[] = [];
  let newContext = afterDelim;
  
  while (!isAtEnd(newContext) && peekN(newContext, 2) !== char.repeat(2)) {
    if (peek(newContext) === '\\' && !isAtEnd(consume(newContext))) {
      children.push({
        type: 'text',
        value: peek(consume(newContext)),
      });
      newContext = consume(newContext, 2);
    } else {
      const childResult = parseInlineElement(newContext);
      if (!childResult.success) {
        children.push({
          type: 'text',
          value: peek(newContext),
        });
        newContext = consume(newContext);
      } else {
        children.push(childResult.value);
        newContext = childResult.context;
      }
    }
  }
  
  if (peekN(newContext, 2) !== char.repeat(2)) return failure(context);
  
  return success({
    type: 'strong',
    children,
  }, consume(newContext, 2));
};

export const parseLink: Parser<LinkNode> = (context: ParseContext) => {
  if (peek(context) !== '[') return failure(context);
  
  const afterOpenBracket = consume(context);
  const [linkText, afterLinkText] = consumeUntil(afterOpenBracket, (char) => char === ']');
  
  if (peek(afterLinkText) !== ']') return failure(context);
  
  const afterCloseBracket = consume(afterLinkText);
  if (peek(afterCloseBracket) !== '(') return failure(context);
  
  const afterOpenParen = consume(afterCloseBracket);
  const [urlAndTitle, afterUrl] = consumeUntil(afterOpenParen, (char) => char === ')');
  
  if (peek(afterUrl) !== ')') return failure(context);
  
  const urlTitleMatch = urlAndTitle.match(/^([^\s]+)(?:\s+"([^"]*)")?$/);
  const url = urlTitleMatch ? urlTitleMatch[1] : urlAndTitle.trim();
  const title = urlTitleMatch ? urlTitleMatch[2] : undefined;
  
  const linkTextResult = parseInlineContent(linkText);
  if (!linkTextResult.success) return failure(context);
  
  return success({
    type: 'link',
    url,
    title,
    children: linkTextResult.value,
  }, consume(afterUrl));
};

export const parseImage: Parser<ImageNode> = (context: ParseContext) => {
  if (peekN(context, 2) !== '![') return failure(context);
  
  const afterExclamation = consume(context, 2);
  const [altText, afterAltText] = consumeUntil(afterExclamation, (char) => char === ']');
  
  if (peek(afterAltText) !== ']') return failure(context);
  
  const afterCloseBracket = consume(afterAltText);
  if (peek(afterCloseBracket) !== '(') return failure(context);
  
  const afterOpenParen = consume(afterCloseBracket);
  const [urlAndTitle, afterUrl] = consumeUntil(afterOpenParen, (char) => char === ')');
  
  if (peek(afterUrl) !== ')') return failure(context);
  
  const urlTitleMatch = urlAndTitle.match(/^([^\s]+)(?:\s+"([^"]*)")?$/);
  const url = urlTitleMatch ? urlTitleMatch[1] : urlAndTitle.trim();
  const title = urlTitleMatch ? urlTitleMatch[2] : undefined;
  
  return success({
    type: 'image',
    url,
    alt: altText,
    title,
  }, consume(afterUrl));
};

export const parseLineBreak: Parser<LineBreakNode> = (context: ParseContext) => {
  if (peek(context) === '\n') {
    return success({
      type: 'lineBreak',
      hard: false,
    }, consume(context));
  }
  
  if (peekN(context, 3) === '  \n') {
    return success({
      type: 'lineBreak',
      hard: true,
    }, consume(context, 3));
  }
  
  if (peekN(context, 2) === '\\\n') {
    return success({
      type: 'lineBreak',
      hard: true,
    }, consume(context, 2));
  }
  
  return failure(context);
};

export const parseEscape: Parser<TextNode> = (context: ParseContext) => {
  if (peek(context) !== '\\') return failure(context);
  
  const nextChar = peek(context, 1);
  if (!'\\`*_{}[]()#+-.!~|<>&'.includes(nextChar)) return failure(context);
  
  return success({
    type: 'text',
    value: nextChar,
  }, consume(context, 2));
};

export const parseAutolink: Parser<AutolinkNode> = (context: ParseContext) => {
  if (peek(context) !== '<') return failure(context);
  
  const afterOpen = consume(context);
  const [content, afterContent] = consumeWhile(afterOpen, (char) => char !== '>' && char !== '\n');
  
  if (peek(afterContent) !== '>' || content.length === 0) return failure(context);
  
  const isEmail = content.includes('@') && !content.startsWith('http');
  const url = isEmail ? `mailto:${content}` : content;
  
  // Basic validation
  if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content)) return failure(context);
  if (!isEmail && !/^https?:\/\//.test(content)) return failure(context);
  
  return success({
    type: 'autolink',
    url,
    email: isEmail,
  }, consume(afterContent));
};

export const parseHtmlInline: Parser<HtmlInlineNode> = (context: ParseContext) => {
  if (peek(context) !== '<') return failure(context);
  
  const afterOpen = consume(context);
  let content = '<';
  let newContext = afterOpen;
  let inTag = true;
  
  // Simple HTML tag parsing
  while (!isAtEnd(newContext) && inTag) {
    const char = peek(newContext);
    content += char;
    newContext = consume(newContext);
    
    if (char === '>') {
      inTag = false;
    } else if (char === '\n') {
      return failure(context);
    }
  }
  
  if (inTag) return failure(context);
  
  // Basic validation for HTML tags
  if (!/^<\/?[a-zA-Z][a-zA-Z0-9\-]*(\s+[^>]*)?>$/.test(content)) return failure(context);
  
  return success({
    type: 'htmlInline',
    value: content,
  }, newContext);
};

export const parseEntity: Parser<EntityNode> = (context: ParseContext) => {
  if (peek(context) !== '&') return failure(context);
  
  const afterAmp = consume(context);
  const [content, afterContent] = consumeWhile(afterAmp, (char) => 
    /[a-zA-Z0-9#]/.test(char)
  );
  
  if (peek(afterContent) !== ';' || content.length === 0) return failure(context);
  
  const entityMap: Record<string, string> = {
    'amp': '&',
    'lt': '<',
    'gt': '>',
    'quot': '"',
    'apos': "'",
    'nbsp': ' ',
  };
  
  let value: string;
  if (content.startsWith('#')) {
    // Numeric entity
    const num = content.startsWith('#x') 
      ? parseInt(content.slice(2), 16)
      : parseInt(content.slice(1), 10);
    value = String.fromCharCode(num);
  } else {
    // Named entity
    value = entityMap[content] || `&${content};`;
  }
  
  return success({
    type: 'entity',
    value,
    name: content,
  }, consume(afterContent));
};

const parseInlineElement: Parser<InlineNode> = (context: ParseContext) => {
  const parsers = [
    parseEscape,
    parseEntity,
    parseCodeSpan,
    parseAutolink,
    parseHtmlInline,
    parseImage,
    parseLink,
    parseStrong,
    parseEmphasis,
    parseStrikethrough,
    parseLineBreak,
    parseText,
  ];
  
  for (const parser of parsers) {
    const result = parser(context);
    if (result.success) return result;
  }
  
  return failure(context);
};

export const parseInlineContent = (input: string): { success: true; value: InlineNode[] } => {
  const context = createContext(input);
  const nodes: InlineNode[] = [];
  let newContext = context;
  
  while (!isAtEnd(newContext)) {
    const result = parseInlineElement(newContext);
    if (!result.success) {
      nodes.push({
        type: 'text',
        value: peek(newContext),
      });
      newContext = consume(newContext);
    } else {
      nodes.push(result.value);
      newContext = result.context;
    }
  }
  
  return { success: true, value: nodes };
};