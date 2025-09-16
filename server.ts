import express from 'express';
import cors from 'cors';
import path from 'path';
import { parse } from './parser';
import { renderToHtml } from './html-renderer';
import { parseHtmlToAST } from './html-parser';
import { renderToMarkdown } from './markdown-renderer';

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

app.post('/api/convert', (req, res) => {
  try {
    const { markdown, html, mode } = req.body;
    
    if (mode === 'html-to-markdown') {
      // Convert HTML to Markdown
      if (typeof html !== 'string') {
        return res.status(400).json({ error: 'Invalid input: html must be a string' });
      }
      
      const ast = parseHtmlToAST(html);
      const convertedMarkdown = renderToMarkdown(ast);
      
      res.json({ markdown: convertedMarkdown, ast });
    } else {
      // Convert Markdown to HTML (default)
      if (typeof markdown !== 'string') {
        return res.status(400).json({ error: 'Invalid input: markdown must be a string' });
      }
      
      const ast = parse(markdown);
      const convertedHtml = renderToHtml(ast);
      
      res.json({ html: convertedHtml, ast });
    }
  } catch (error) {
    console.error('Error converting:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(port, () => {
  console.log(`Markdown to HTML server running at http://localhost:${port}`);
  console.log('Open your browser and navigate to the URL above to try the demo');
});