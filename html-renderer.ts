import {
  ASTNode,
  BlockNode,
  InlineNode,
  DocumentNode,
  HeadingNode,
  ParagraphNode,
  CodeBlockNode,
  BlockQuoteNode,
  ListNode,
  ListItemNode,
  HorizontalRuleNode,
  TableNode,
  TableRowNode,
  TableCellNode,
  TextNode,
  EmphasisNode,
  StrongNode,
  CodeSpanNode,
  LinkNode,
  ImageNode,
  LineBreakNode,
  StrikethroughNode,
  AutolinkNode,
  HtmlInlineNode,
  EntityNode,
} from './types';

const escapeHtml = (text: string): string => {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const renderInlineNodes = (nodes: InlineNode[]): string => {
  return nodes.map(renderInlineNode).join('');
};

const renderBlockNodes = (nodes: BlockNode[]): string => {
  return nodes.map(renderBlockNode).join('');
};

const renderListItem = (item: ListItemNode, tight: boolean): string => {
  const checkbox = item.checked !== undefined 
    ? `<input type="checkbox" ${item.checked ? 'checked' : ''} disabled /> `
    : '';
  
  if (tight && item.children.length === 1 && item.children[0].type === 'paragraph') {
    // In tight lists, render paragraph content directly without <p> tags
    // For task lists, we especially don't want <p> tags around the checkbox content
    return `<li>${checkbox}${renderInlineNodes((item.children[0] as any).children)}</li>`;
  } else {
    // In loose lists, keep the <p> tags but not for task lists
    if (item.checked !== undefined && item.children.length === 1 && item.children[0].type === 'paragraph') {
      return `<li>${checkbox}${renderInlineNodes((item.children[0] as any).children)}</li>`;
    }
    return `<li>${checkbox}${renderBlockNodes(item.children)}</li>`;
  }
};

const renderInlineNode = (node: InlineNode): string => {
  switch (node.type) {
    case 'text':
      return escapeHtml(node.value);
    
    case 'emphasis':
      return `<em>${renderInlineNodes(node.children)}</em>`;
    
    case 'strong':
      return `<strong>${renderInlineNodes(node.children)}</strong>`;
    
    case 'codeSpan':
      return `<code>${escapeHtml(node.value)}</code>`;
    
    case 'link':
      const titleAttr = node.title ? ` title="${escapeHtml(node.title)}"` : '';
      return `<a href="${escapeHtml(node.url)}"${titleAttr}>${renderInlineNodes(node.children)}</a>`;
    
    case 'image':
      const imgTitleAttr = node.title ? ` title="${escapeHtml(node.title)}"` : '';
      return `<img src="${escapeHtml(node.url)}" alt="${escapeHtml(node.alt)}"${imgTitleAttr} />`;
    
    case 'lineBreak':
      return node.hard ? '<br />' : '\n';
    
    case 'strikethrough':
      return `<del>${renderInlineNodes(node.children)}</del>`;
    
    case 'autolink':
      const linkText = node.email ? node.url.replace('mailto:', '') : node.url;
      return `<a href="${escapeHtml(node.url)}">${escapeHtml(linkText)}</a>`;
    
    case 'htmlInline':
      return node.value;
    
    case 'entity':
      return node.value;
    
    default:
      return '';
  }
};

const renderBlockNode = (node: BlockNode): string => {
  switch (node.type) {
    case 'document':
      return renderBlockNodes(node.children);
    
    case 'heading':
      const level = node.level;
      return `<h${level}>${renderInlineNodes(node.children)}</h${level}>`;
    
    case 'paragraph':
      return `<p>${renderInlineNodes(node.children)}</p>`;
    
    case 'codeBlock':
      const langClass = node.language ? ` class="language-${escapeHtml(node.language)}"` : '';
      return `<pre><code${langClass}>${escapeHtml(node.value)}</code></pre>`;
    
    case 'blockquote':
      return `<blockquote>${renderBlockNodes(node.children)}</blockquote>`;
    
    case 'list':
      const listTag = node.ordered ? 'ol' : 'ul';
      const startAttr = node.ordered && node.start && node.start !== 1 ? ` start="${node.start}"` : '';
      const listItems = node.children.map(item => renderListItem(item, node.tight)).join('');
      return `<${listTag}${startAttr}>${listItems}</${listTag}>`;
    
    case 'listItem':
      const checkbox = node.checked !== undefined 
        ? `<input type="checkbox" ${node.checked ? 'checked' : ''} disabled /> `
        : '';
      return `<li>${checkbox}${renderBlockNodes(node.children)}</li>`;
    
    case 'horizontalRule':
      return '<hr />';
    
    case 'table':
      const rows = node.children;
      if (rows.length === 0) return '';
      
      const headerRow = rows[0];
      const bodyRows = rows.slice(1);
      
      let html = '<table>';
      
      // Header
      html += '<thead><tr>';
      headerRow.children.forEach((cell, index) => {
        const align = node.align[index];
        const alignAttr = align ? ` style="text-align: ${align}"` : '';
        html += `<th${alignAttr}>${renderInlineNodes(cell.children)}</th>`;
      });
      html += '</tr></thead>';
      
      // Body
      if (bodyRows.length > 0) {
        html += '<tbody>';
        bodyRows.forEach(row => {
          html += '<tr>';
          row.children.forEach((cell, index) => {
            const align = node.align[index];
            const alignAttr = align ? ` style="text-align: ${align}"` : '';
            html += `<td${alignAttr}>${renderInlineNodes(cell.children)}</td>`;
          });
          html += '</tr>';
        });
        html += '</tbody>';
      }
      
      html += '</table>';
      return html;
    
    case 'tableRow':
    case 'tableCell':
      return '';
    
    default:
      return '';
  }
};

export const renderToHtml = (ast: DocumentNode): string => {
  return renderBlockNode(ast);
};