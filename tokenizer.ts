import { ParseContext } from './types';

export const createContext = (input: string): ParseContext => ({
  input,
  position: 0,
  line: 1,
  column: 1,
});

export const peek = (context: ParseContext, offset: number = 0): string => 
  context.input[context.position + offset] || '';

export const peekN = (context: ParseContext, n: number): string =>
  context.input.slice(context.position, context.position + n);

export const consume = (context: ParseContext, n: number = 1): ParseContext => {
  let newLine = context.line;
  let newColumn = context.column;
  
  for (let i = 0; i < n && context.position + i < context.input.length; i++) {
    if (context.input[context.position + i] === '\n') {
      newLine++;
      newColumn = 1;
    } else {
      newColumn++;
    }
  }
  
  return {
    ...context,
    position: Math.min(context.position + n, context.input.length),
    line: newLine,
    column: newColumn,
  };
};

export const isAtEnd = (context: ParseContext): boolean =>
  context.position >= context.input.length;

export const skipWhitespace = (context: ParseContext): ParseContext => {
  let newContext = context;
  while (!isAtEnd(newContext) && /\s/.test(peek(newContext))) {
    newContext = consume(newContext);
  }
  return newContext;
};

export const skipSpaces = (context: ParseContext): ParseContext => {
  let newContext = context;
  while (!isAtEnd(newContext) && peek(newContext) === ' ') {
    newContext = consume(newContext);
  }
  return newContext;
};

export const consumeChar = (context: ParseContext, char: string): ParseContext | null => {
  if (peek(context) === char) {
    return consume(context);
  }
  return null;
};

export const consumeString = (context: ParseContext, str: string): ParseContext | null => {
  if (peekN(context, str.length) === str) {
    return consume(context, str.length);
  }
  return null;
};

export const consumeWhile = (context: ParseContext, predicate: (char: string) => boolean): [string, ParseContext] => {
  let result = '';
  let newContext = context;
  
  while (!isAtEnd(newContext) && predicate(peek(newContext))) {
    result += peek(newContext);
    newContext = consume(newContext);
  }
  
  return [result, newContext];
};

export const consumeUntil = (context: ParseContext, predicate: (char: string) => boolean): [string, ParseContext] => {
  return consumeWhile(context, (char) => !predicate(char));
};

export const consumeLine = (context: ParseContext): [string, ParseContext] => {
  const [line, newContext] = consumeUntil(context, (char) => char === '\n');
  return [line, peek(newContext) === '\n' ? consume(newContext) : newContext];
};

export const peekLine = (context: ParseContext): string => {
  const [line] = consumeLine(context);
  return line;
};

export const isLineStart = (context: ParseContext): boolean => {
  return context.position === 0 || context.input[context.position - 1] === '\n';
};

export const countLeadingSpaces = (line: string): number => {
  let count = 0;
  for (const char of line) {
    if (char === ' ') count++;
    else if (char === '\t') count += 4;
    else break;
  }
  return count;
};

export const isBlankLine = (line: string): boolean => 
  /^\s*$/.test(line);

export const consumeBlankLines = (context: ParseContext): ParseContext => {
  let newContext = context;
  while (!isAtEnd(newContext)) {
    const line = peekLine(newContext);
    if (isBlankLine(line)) {
      const [, nextContext] = consumeLine(newContext);
      newContext = nextContext;
    } else {
      break;
    }
  }
  return newContext;
};