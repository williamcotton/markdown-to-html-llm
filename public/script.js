class MarkdownDemo {
    constructor() {
        this.markdownInput = document.getElementById('markdown-input');
        this.htmlOutput = document.getElementById('html-output');
        this.htmlSource = document.getElementById('html-source');
        this.parseTimeEl = document.getElementById('parse-time');
        this.charCountEl = document.getElementById('char-count');
        this.wordCountEl = document.getElementById('word-count');
        
        this.viewToggle = document.getElementById('view-toggle');
        this.clearBtn = document.getElementById('clear-btn');
        this.exampleBtn = document.getElementById('example-btn');
        this.copyBtn = document.getElementById('copy-btn');
        
        this.isRenderedView = true;
        this.currentHtml = '';
        this.debounceTimer = null;
        
        this.initializeEventListeners();
        this.convertMarkdown();
    }
    
    initializeEventListeners() {
        this.markdownInput.addEventListener('input', () => {
            this.updateStats();
            this.debounceConvert();
        });
        
        this.viewToggle.addEventListener('click', () => {
            this.toggleView();
        });
        
        this.clearBtn.addEventListener('click', () => {
            this.clearInput();
        });
        
        this.exampleBtn.addEventListener('click', () => {
            this.loadExample();
        });
        
        this.copyBtn.addEventListener('click', () => {
            this.copyHtml();
        });
        
        // Handle tab key in textarea
        this.markdownInput.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = this.markdownInput.selectionStart;
                const end = this.markdownInput.selectionEnd;
                
                this.markdownInput.value = 
                    this.markdownInput.value.substring(0, start) + 
                    '  ' + 
                    this.markdownInput.value.substring(end);
                
                this.markdownInput.selectionStart = this.markdownInput.selectionEnd = start + 2;
                this.debounceConvert();
            }
        });
    }
    
    debounceConvert() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.convertMarkdown();
        }, 300);
    }
    
    async convertMarkdown() {
        const markdown = this.markdownInput.value;
        const startTime = performance.now();
        
        try {
            const response = await fetch('/api/convert', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ markdown }),
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            const endTime = performance.now();
            
            this.currentHtml = data.html;
            this.updateOutput();
            this.parseTimeEl.textContent = `${(endTime - startTime).toFixed(2)}ms`;
            
        } catch (error) {
            console.error('Error converting markdown:', error);
            this.htmlOutput.innerHTML = `<div style="color: #dc2626; padding: 20px;">Error: ${error.message}</div>`;
            this.htmlSource.textContent = '';
            this.parseTimeEl.textContent = 'Error';
        }
    }
    
    updateOutput() {
        if (this.isRenderedView) {
            this.htmlOutput.innerHTML = this.currentHtml;
            this.htmlOutput.style.display = 'block';
            this.htmlSource.style.display = 'none';
        } else {
            this.htmlSource.textContent = this.formatHtml(this.currentHtml);
            this.htmlOutput.style.display = 'none';
            this.htmlSource.style.display = 'block';
        }
    }
    
    formatHtml(html) {
        // Simple HTML formatting
        return html
            .replace(/></g, '>\\n<')
            .replace(/\\n/g, '\n')
            .split('\n')
            .map(line => line.trim())
            .filter(line => line)
            .join('\n');
    }
    
    toggleView() {
        this.isRenderedView = !this.isRenderedView;
        this.viewToggle.textContent = `View: ${this.isRenderedView ? 'Rendered' : 'Source'}`;
        this.updateOutput();
    }
    
    clearInput() {
        this.markdownInput.value = '';
        this.convertMarkdown();
        this.updateStats();
        this.markdownInput.focus();
    }
    
    loadExample() {
        const exampleMarkdown = `# GitHub-Flavored Markdown Demo

This demo showcases the **TypeScript CommonMark parser** with GitHub extensions and full CommonMark compliance.

Alternative Heading Styles
===========================

This is a setext H1 heading (underlined with =)

And this is a setext H2
-----------------------

## Text Formatting

You can make text **bold**, *italic*, or ~~strikethrough~~.
You can also use \`inline code\` and [links](https://github.com).

### HTML Entities & Autolinks

HTML entities work: &amp; &lt; &gt; &quot; &#39; &#8212;
Autolinks: <https://github.com> and <user@example.com>

Raw HTML also works: <strong>Bold via HTML</strong> and <em>italic</em>.

### Emphasis Rules

*This is italic* and **this is bold**.
_Underscores work too_ and __double underscores__.
***Bold and italic combined*** or ___all three___.

Proper emphasis: word_with_underscores stays intact.

## Lists and Tasks

### Tight List
- Item one
- Item two
- Item three

### Loose List

- Item one with a blank line after

- Item two with more content
- Item three

### Ordered List
1. First item
2. Second item
   - Nested unordered item
   - Another nested item
3. Third item

### Task List
- [x] Completed task
- [ ] Pending task
- [X] Also completed (uppercase X)

## Code Blocks

Fenced code blocks:

\`\`\`javascript
function parseMarkdown(input) {
    const ast = parse(input);
    return renderToHtml(ast);
}

console.log('Hello, Markdown!');
\`\`\`

Indented code blocks:

    function indentedCode() {
        return "This is indented code";
    }

## Tables

| Feature | Status | Notes |
|---------|--------|-------|
| ATX Headers | ✅ | H1-H6 with # |
| Setext Headers | ✅ | H1 with = and H2 with - |
| Lists | ✅ | Tight/loose, ordered/unordered |
| Tables | ✅ | With alignment |
| Code | ✅ | Inline, fenced, and indented |
| Links | ✅ | Inline with titles |
| Autolinks | ✅ | URLs and email |
| HTML | ✅ | Inline HTML tags |
| Entities | ✅ | Named and numeric |

## Blockquotes

> This is a blockquote.
> 
> It can span multiple lines and contain other **formatting**.
> 
> > Nested blockquotes are also supported.

## Images & Links

![Demo Image](https://via.placeholder.com/300x200/4f46e5/ffffff?text=Markdown+Demo)

Links with titles: [GitHub](https://github.com "The world's largest code repository")

## Horizontal Rule

---

## Advanced Examples

Here's some \`inline code\` with proper escaping: \\\`not code\\\`.

**Bold text** and *italic text* can be combined ***like this***.

Line breaks work in two ways:
Hard break with backslash\\
Or two spaces at end  
Both create \`<br>\` tags.

Escaping special characters: \\* \\_ \\# \\[ \\] \\< \\> \\&

That's the power of our enhanced TypeScript CommonMark parser! 🚀`;

        this.markdownInput.value = exampleMarkdown;
        this.convertMarkdown();
        this.updateStats();
    }
    
    async copyHtml() {
        try {
            await navigator.clipboard.writeText(this.currentHtml);
            const originalText = this.copyBtn.textContent;
            this.copyBtn.textContent = 'Copied!';
            setTimeout(() => {
                this.copyBtn.textContent = originalText;
            }, 2000);
        } catch (err) {
            console.error('Failed to copy HTML:', err);
        }
    }
    
    updateStats() {
        const text = this.markdownInput.value;
        this.charCountEl.textContent = text.length.toLocaleString();
        
        const words = text.trim() === '' ? 0 : text.trim().split(/\\s+/).length;
        this.wordCountEl.textContent = words.toLocaleString();
    }
}

// Initialize the demo when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new MarkdownDemo();
});