import express from 'express';
import cors from 'cors';
import path from 'path';
import { parse } from './parser';
import { renderToHtml } from './html-renderer';

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

app.post('/api/convert', (req, res) => {
  try {
    const { markdown } = req.body;
    
    if (typeof markdown !== 'string') {
      return res.status(400).json({ error: 'Invalid input: markdown must be a string' });
    }
    
    const ast = parse(markdown);
    const html = renderToHtml(ast);
    
    res.json({ html, ast });
  } catch (error) {
    console.error('Error converting markdown:', error);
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