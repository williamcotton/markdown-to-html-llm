import { DocumentNode } from './types';
import { parseBlocks } from './block-parser';

export const parse = (input: string): DocumentNode => {
  const result = parseBlocks(input);
  
  return {
    type: 'document',
    children: result.value,
  };
};

export * from './types';
export * from './tokenizer';
export * from './parser-utils';
export * from './block-parser';
export * from './inline-parser';
export * from './github-extensions';
export * from './html-parser';
export * from './markdown-renderer';