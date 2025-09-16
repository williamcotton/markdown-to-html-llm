import { ParseResult, ParseContext } from './types';

export type Parser<T> = (context: ParseContext) => ParseResult<T>;

export const success = <T>(value: T, context: ParseContext): ParseResult<T> => ({
  success: true,
  value,
  context,
});

export const failure = <T>(context: ParseContext): ParseResult<T> => ({
  success: false,
  context,
});

export const map = <T, U>(parser: Parser<T>, fn: (value: T) => U): Parser<U> =>
  (context: ParseContext) => {
    const result = parser(context);
    return result.success 
      ? success(fn(result.value), result.context)
      : failure(result.context);
  };

export const chain = <T, U>(parser: Parser<T>, fn: (value: T) => Parser<U>): Parser<U> =>
  (context: ParseContext) => {
    const result = parser(context);
    if (!result.success) return failure(result.context);
    return fn(result.value)(result.context);
  };

export const or = <T>(parser1: Parser<T>, parser2: Parser<T>): Parser<T> =>
  (context: ParseContext) => {
    const result1 = parser1(context);
    return result1.success ? result1 : parser2(context);
  };

export const choice = <T>(parsers: Parser<T>[]): Parser<T> =>
  (context: ParseContext) => {
    for (const parser of parsers) {
      const result = parser(context);
      if (result.success) return result;
    }
    return failure(context);
  };

export const sequence = <T>(parsers: Parser<T>[]): Parser<T[]> =>
  (context: ParseContext) => {
    const results: T[] = [];
    let currentContext = context;
    
    for (const parser of parsers) {
      const result = parser(currentContext);
      if (!result.success) return failure(currentContext);
      results.push(result.value);
      currentContext = result.context;
    }
    
    return success(results, currentContext);
  };

export const many = <T>(parser: Parser<T>): Parser<T[]> =>
  (context: ParseContext) => {
    const results: T[] = [];
    let currentContext = context;
    
    while (true) {
      const result = parser(currentContext);
      if (!result.success) break;
      results.push(result.value);
      currentContext = result.context;
    }
    
    return success(results, currentContext);
  };

export const many1 = <T>(parser: Parser<T>): Parser<T[]> =>
  (context: ParseContext) => {
    const result = parser(context);
    if (!result.success) return failure(context);
    
    const manyResult = many(parser)(result.context);
    if (!manyResult.success) return failure(result.context);
    return success([result.value, ...manyResult.value], manyResult.context);
  };

export const optional = <T>(parser: Parser<T>): Parser<T | null> =>
  (context: ParseContext) => {
    const result = parser(context);
    return result.success 
      ? success(result.value, result.context)
      : success(null, context);
  };

export const lookahead = <T>(parser: Parser<T>): Parser<T> =>
  (context: ParseContext) => {
    const result = parser(context);
    return result.success 
      ? success(result.value, context)
      : failure(context);
  };

export const not = <T>(parser: Parser<T>): Parser<null> =>
  (context: ParseContext) => {
    const result = parser(context);
    return result.success 
      ? failure(context)
      : success(null, context);
  };

export const sepBy = <T, S>(parser: Parser<T>, separator: Parser<S>): Parser<T[]> =>
  (context: ParseContext) => {
    const first = parser(context);
    if (!first.success) return success([], context);
    
    const results = [first.value];
    let currentContext = first.context;
    
    while (true) {
      const sepResult = separator(currentContext);
      if (!sepResult.success) break;
      
      const nextResult = parser(sepResult.context);
      if (!nextResult.success) break;
      
      results.push(nextResult.value);
      currentContext = nextResult.context;
    }
    
    return success(results, currentContext);
  };

export const between = <T, L, R>(left: Parser<L>, parser: Parser<T>, right: Parser<R>): Parser<T> =>
  (context: ParseContext) => {
    const leftResult = left(context);
    if (!leftResult.success) return failure(context);
    
    const valueResult = parser(leftResult.context);
    if (!valueResult.success) return failure(leftResult.context);
    
    const rightResult = right(valueResult.context);
    if (!rightResult.success) return failure(valueResult.context);
    
    return success(valueResult.value, rightResult.context);
  };

export const skipThen = <T, S>(skip: Parser<S>, parser: Parser<T>): Parser<T> =>
  (context: ParseContext) => {
    const skipResult = skip(context);
    if (!skipResult.success) return failure(context);
    return parser(skipResult.context);
  };

export const thenSkip = <T, S>(parser: Parser<T>, skip: Parser<S>): Parser<T> =>
  (context: ParseContext) => {
    const result = parser(context);
    if (!result.success) return failure(context);
    
    const skipResult = skip(result.context);
    if (!skipResult.success) return failure(result.context);
    
    return success(result.value, skipResult.context);
  };