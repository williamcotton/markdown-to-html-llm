class MarkdownDemo {
    constructor() {
        this.textInput = document.getElementById('text-input');
        this.renderedOutput = document.getElementById('rendered-output');
        this.sourceOutput = document.getElementById('source-output');
        this.parseTimeEl = document.getElementById('parse-time');
        this.charCountEl = document.getElementById('char-count');
        this.wordCountEl = document.getElementById('word-count');
        
        this.modeToggle = document.getElementById('mode-toggle');
        this.viewToggle = document.getElementById('view-toggle');
        this.clearBtn = document.getElementById('clear-btn');
        this.exampleBtn = document.getElementById('example-btn');
        this.copyBtn = document.getElementById('copy-btn');
        
        this.inputTitle = document.getElementById('input-title');
        this.outputTitle = document.getElementById('output-title');
        
        this.isMarkdownMode = true; // true = MD->HTML, false = HTML->MD
        this.isRenderedView = true;
        this.currentOutput = '';
        this.debounceTimer = null;
        
        this.initializeEventListeners();
        this.convert();
    }
    
    initializeEventListeners() {
        this.textInput.addEventListener('input', () => {
            this.updateStats();
            this.debounceConvert();
        });
        
        this.modeToggle.addEventListener('click', () => {
            this.toggleMode();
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
            this.copyOutput();
        });
        
        // Handle tab key in textarea
        this.textInput.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = this.textInput.selectionStart;
                const end = this.textInput.selectionEnd;
                
                this.textInput.value = 
                    this.textInput.value.substring(0, start) + 
                    '  ' + 
                    this.textInput.value.substring(end);
                
                this.textInput.selectionStart = this.textInput.selectionEnd = start + 2;
                this.debounceConvert();
            }
        });
    }
    
    debounceConvert() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.convert();
        }, 300);
    }
    
    async convert() {
        const input = this.textInput.value;
        const startTime = performance.now();
        
        try {
            const requestBody = this.isMarkdownMode 
                ? { markdown: input, mode: 'markdown-to-html' }
                : { html: input, mode: 'html-to-markdown' };
            
            const response = await fetch('/api/convert', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody),
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            const endTime = performance.now();
            
            this.currentOutput = this.isMarkdownMode ? data.html : data.markdown;
            this.updateOutput();
            this.parseTimeEl.textContent = `${(endTime - startTime).toFixed(2)}ms`;
            
        } catch (error) {
            console.error('Error converting:', error);
            this.renderedOutput.innerHTML = `<div style="color: #dc2626; padding: 20px;">Error: ${error.message}</div>`;
            this.sourceOutput.textContent = '';
            this.parseTimeEl.textContent = 'Error';
        }
    }
    
    toggleMode() {
        this.isMarkdownMode = !this.isMarkdownMode;
        
        if (this.isMarkdownMode) {
            this.modeToggle.textContent = 'Mode: Markdown → HTML';
            this.inputTitle.textContent = 'Markdown Input';
            this.outputTitle.textContent = 'HTML Output';
            this.textInput.placeholder = this.getMarkdownPlaceholder();
            this.viewToggle.textContent = 'View: Rendered';
            this.copyBtn.textContent = 'Copy HTML';
            this.isRenderedView = true;
        } else {
            this.modeToggle.textContent = 'Mode: HTML → Markdown';
            this.inputTitle.textContent = 'HTML Input';
            this.outputTitle.textContent = 'Markdown Output';
            this.textInput.placeholder = this.getHtmlPlaceholder();
            this.viewToggle.textContent = 'View: Source';
            this.copyBtn.textContent = 'Copy Markdown';
            this.isRenderedView = false;
        }
        
        this.updateOutput();
        this.convert();
    }
    
    updateOutput() {
        if (this.isMarkdownMode) {
            // Markdown to HTML mode
            if (this.isRenderedView) {
                this.renderedOutput.innerHTML = this.currentOutput;
                this.renderedOutput.style.display = 'block';
                this.sourceOutput.style.display = 'none';
            } else {
                this.sourceOutput.textContent = this.formatHtml(this.currentOutput);
                this.renderedOutput.style.display = 'none';
                this.sourceOutput.style.display = 'block';
            }
        } else {
            // HTML to Markdown mode
            this.sourceOutput.textContent = this.currentOutput;
            this.renderedOutput.style.display = 'none';
            this.sourceOutput.style.display = 'block';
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
        if (!this.isMarkdownMode) return; // Only works in markdown mode
        
        this.isRenderedView = !this.isRenderedView;
        this.viewToggle.textContent = `View: ${this.isRenderedView ? 'Rendered' : 'Source'}`;
        this.updateOutput();
    }
    
    clearInput() {
        this.textInput.value = '';
        this.convert();
        this.updateStats();
        this.textInput.focus();
    }
    
    getMarkdownPlaceholder() {
        return `# Enter your markdown here...

Try these features:
- **Bold** and *italic* text
- [Links](https://example.com)
- \`inline code\`
- ~~strikethrough~~

## Lists
- [ ] Todo item
- [x] Completed item

## Tables
| Column 1 | Column 2 |
|----------|----------|
| Cell 1   | Cell 2   |

\`\`\`javascript
// Code blocks with syntax highlighting
function hello() {
    console.log('Hello, world!');
}
\`\`\`

> Blockquotes work too!`;
    }
    
    getHtmlPlaceholder() {
        return `<h1>Enter your HTML here...</h1>

<p>Try pasting HTML like:</p>

<h2>Formatted Text</h2>
<p>This is <strong>bold</strong> and <em>italic</em> text.</p>
<p>Here's a <a href="https://example.com">link</a> and <code>inline code</code>.</p>

<h2>Lists</h2>
<ul>
    <li><input type="checkbox" checked disabled /> Completed task</li>
    <li><input type="checkbox" disabled /> Pending task</li>
</ul>

<h2>Tables</h2>
<table>
    <thead>
        <tr>
            <th>Column 1</th>
            <th>Column 2</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td>Cell 1</td>
            <td>Cell 2</td>
        </tr>
    </tbody>
</table>

<pre><code class="language-javascript">// Code blocks
function hello() {
    console.log('Hello, world!');
}
</code></pre>

<blockquote>
    <p>Blockquotes work too!</p>
</blockquote>`;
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

        if (this.isMarkdownMode) {
            this.textInput.value = exampleMarkdown;
        } else {
            this.textInput.value = this.getHtmlExample();
        }
        this.convert();
        this.updateStats();
    }
    
    getHtmlExample() {
        return `<h1>GitHub-Flavored HTML Demo</h1>

<p>This demonstrates converting <strong>HTML back to Markdown</strong> with full support for GitHub extensions.</p>

<h1>Alternative Heading Styles</h1>

<p>This was originally a setext H1 heading (underlined with =)</p>

<h2>And this was a setext H2</h2>

<h2>Text Formatting</h2>

<p>You can make text <strong>bold</strong>, <em>italic</em>, or <del>strikethrough</del>.</p>
<p>You can also use <code>inline code</code> and <a href="https://github.com" title="GitHub">links with titles</a>.</p>

<h3>Lists and Tasks</h3>

<h4>Unordered List</h4>
<ul>
<li>Item one</li>
<li>Item two</li>
<li>Item three</li>
</ul>

<h4>Task List</h4>
<ul>
<li><input type="checkbox" checked disabled /> Completed task</li>
<li><input type="checkbox" disabled /> Pending task</li>
<li><input type="checkbox" checked disabled /> Also completed (uppercase X)</li>
</ul>

<h4>Ordered List</h4>
<ol>
<li>First item</li>
<li>Second item</li>
<li>Third item</li>
</ol>

<h2>Code Blocks</h2>

<p>Fenced code blocks:</p>

<pre><code class="language-javascript">function parseMarkdown(input) {
    const ast = parse(input);
    return renderToHtml(ast);
}

console.log('Hello, Markdown!');
</code></pre>

<h2>Tables</h2>

<table>
<thead>
<tr>
<th>Feature</th>
<th style="text-align: center">Status</th>
<th style="text-align: right">Notes</th>
</tr>
</thead>
<tbody>
<tr>
<td>Headers</td>
<td style="text-align: center">✅</td>
<td style="text-align: right">H1-H6 supported</td>
</tr>
<tr>
<td>Lists</td>
<td style="text-align: center">✅</td>
<td style="text-align: right">Ordered and unordered</td>
</tr>
<tr>
<td>Tables</td>
<td style="text-align: center">✅</td>
<td style="text-align: right">With alignment</td>
</tr>
</tbody>
</table>

<h2>Blockquotes</h2>

<blockquote>
<p>This is a blockquote.</p>
<p>It can span multiple lines and contain other <strong>formatting</strong>.</p>
<blockquote>
<p>Nested blockquotes are also supported.</p>
</blockquote>
</blockquote>

<h2>Images &amp; Links</h2>

<p><img src="https://via.placeholder.com/300x200/4f46e5/ffffff?text=HTML+Demo" alt="Demo Image" /></p>

<p>Links with titles: <a href="https://github.com" title="The world's largest code repository">GitHub</a></p>

<h2>Horizontal Rule</h2>

<hr />

<p>That's the power of our bidirectional TypeScript parser! 🚀</p>`;
    }
    
    async copyOutput() {
        try {
            await navigator.clipboard.writeText(this.currentOutput);
            const originalText = this.copyBtn.textContent;
            this.copyBtn.textContent = 'Copied!';
            setTimeout(() => {
                this.copyBtn.textContent = originalText;
            }, 2000);
        } catch (err) {
            console.error('Failed to copy output:', err);
        }
    }
    
    updateStats() {
        const text = this.textInput.value;
        this.charCountEl.textContent = text.length.toLocaleString();
        
        const words = text.trim() === '' ? 0 : text.trim().split(/\\s+/).length;
        this.wordCountEl.textContent = words.toLocaleString();
    }
}

// Initialize the demo when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new MarkdownDemo();
});