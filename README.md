# Markdown to HTML Parser

A complete GitHub-flavored CommonMark parser written in TypeScript using functional recursive descent parsing. Features a real-time demo server with live HTML rendering.

## 🚀 Features

### Core CommonMark Support
- ✅ **ATX Headings** (`# ## ###`) and **Setext Headings** (`===` / `---`)
- ✅ **Paragraphs** with proper line break handling
- ✅ **Emphasis** (`*italic*` and `_italic_`) and **Strong** (`**bold**` and `__bold__`)
- ✅ **Code Spans** (`` `inline code` ``) and **Code Blocks** (fenced and indented)
- ✅ **Links** with titles and **Images** with alt text
- ✅ **Blockquotes** with nesting support
- ✅ **Lists** (ordered/unordered) with tight/loose rendering
- ✅ **Horizontal Rules** (`---`, `***`, `___`)
- ✅ **Line Breaks** (hard and soft)
- ✅ **HTML Entities** (`&amp;`, `&lt;`, `&#39;`, etc.)
- ✅ **Character Escaping** (`\*`, `\_`, `\#`, etc.)
- ✅ **Autolinks** (`<https://example.com>`, `<email@domain.com>`)
- ✅ **Inline HTML** (`<strong>`, `<em>`, custom tags)

### GitHub Extensions
- ✅ **Tables** with alignment support
- ✅ **Strikethrough** (`~~deleted text~~`)
- ✅ **Task Lists** (`- [x] completed`, `- [ ] pending`)

### Parser Architecture
- 🔧 **Functional Style** - No classes, pure functions
- 🔧 **Recursive Descent** - Each grammar rule maps to a parser function
- 🔧 **Type-Safe AST** - Strongly typed Abstract Syntax Tree
- 🔧 **Composable** - Parser combinators for easy extension
- 🔧 **Performance** - Efficient tokenization and parsing

## 📋 Project Structure

```
├── types.ts           # TypeScript AST node definitions
├── tokenizer.ts       # Low-level text parsing utilities
├── parser-utils.ts    # Functional parser combinators
├── block-parser.ts    # Block-level element parsing
├── inline-parser.ts   # Inline element parsing
├── github-extensions.ts # GitHub-specific features
├── html-renderer.ts   # AST to HTML converter
├── parser.ts          # Main parser entry point
├── server.ts          # Express demo server
└── public/           # Demo web interface
    ├── index.html    # Demo HTML
    ├── styles.css    # Demo styling
    └── script.js     # Demo JavaScript
```

## 🛠️ Installation

```bash
# Clone or create the project
cd markdown_to_html

# Install dependencies
npm install

# Build TypeScript
npm run build
```

## 🎯 Usage

### As a Library

```typescript
import { parse, renderToHtml } from './parser';

const markdown = `
# Hello World

This is **bold** and *italic* text.

- [x] Task completed
- [ ] Task pending

| Column 1 | Column 2 |
|----------|----------|
| Cell 1   | Cell 2   |
`;

// Parse markdown to AST
const ast = parse(markdown);

// Render AST to HTML
const html = renderToHtml(ast);

console.log(html);
```

### Demo Server

Start the real-time demo server:

```bash
npm start
```

Then open your browser to `http://localhost:3000`

The demo includes:
- 📝 **Real-time editor** - Type markdown and see HTML instantly
- 👀 **Dual view** - Toggle between rendered HTML and raw HTML source
- 📊 **Performance metrics** - Parse time, character count, word count
- 📋 **Example content** - Load comprehensive examples with one click
- 🎨 **Professional styling** - GitHub-like rendering

## 🏗️ Development

### Available Scripts

```bash
npm run build    # Compile TypeScript to JavaScript
npm run dev      # Watch mode (rebuild on changes) + nodemon
npm start        # Build and start production server
npm run clean    # Remove built files
```

### Parser Architecture

The parser uses functional recursive descent with these key components:

1. **Tokenizer** (`tokenizer.ts`)
   - Character-by-character parsing utilities
   - Position tracking and line/column counting
   - Whitespace handling and line processing

2. **Parser Combinators** (`parser-utils.ts`)
   - Functional composition utilities (`map`, `chain`, `choice`, `many`)
   - Success/failure result types
   - Reusable parsing patterns

3. **Block Parser** (`block-parser.ts`)
   - Document structure parsing (headings, paragraphs, lists, etc.)
   - Handles block-level nesting and precedence
   - Setext and ATX heading support

4. **Inline Parser** (`inline-parser.ts`)
   - Text formatting within blocks
   - Emphasis, strong, links, images, code spans
   - Proper delimiter rules and escaping

5. **GitHub Extensions** (`github-extensions.ts`)
   - Tables, strikethrough, task lists
   - GitHub-flavored Markdown additions

6. **HTML Renderer** (`html-renderer.ts`)
   - AST to HTML conversion
   - Proper HTML escaping and formatting
   - Tight/loose list handling

## 📚 Examples

### Basic Formatting

```markdown
# Heading 1
## Heading 2

Alternative H1
==============

Alternative H2
--------------

**Bold text** and *italic text*
~~Strikethrough text~~

`inline code` and:

```javascript
// Fenced code block
function hello() {
    console.log('Hello, world!');
}
```
```

### Lists and Tables

```markdown
### Unordered List
- Item 1
- Item 2
  - Nested item
  - Another nested item

### Task List
- [x] Completed task
- [ ] Pending task
- [X] Also completed (uppercase X works)

### Table
| Feature | Status | Notes |
|---------|--------|-------|
| Headers | ✅ | H1-H6 |
| Lists | ✅ | Nested support |
| Tables | ✅ | With alignment |
```

### Advanced Features

```markdown
### Autolinks and HTML
- Autolink: <https://github.com>
- Email: <user@example.com>
- HTML: <strong>Bold via HTML</strong>

### Entities and Escaping
- Entities: &amp; &lt; &gt; &#8212;
- Escaping: \* \_ \# \[ \] \< \> \&

### Line Breaks
Hard break with backslash\
Or two spaces at end  
Both create <br> tags.

> Blockquotes support **formatting**
> and can be nested
> 
> > Like this nested quote
```

## 🧪 Testing

The demo server provides extensive examples demonstrating:
- All CommonMark features
- GitHub extensions
- Edge cases and proper parsing
- Real-time performance metrics

Load the demo at `http://localhost:3000` and click "Load Example" to see comprehensive test cases.

## 🎨 Customization

### Adding Custom Renderers

```typescript
// Extend the HTML renderer
const customRender = (ast: DocumentNode): string => {
  // Add custom rendering logic
  return renderToHtml(ast);
};
```

### Custom Parser Extensions

```typescript
// Add new inline elements
const parseCustomInline: Parser<CustomNode> = (context) => {
  // Custom parsing logic
  return success(customNode, newContext);
};

// Integrate into parser chain
const customInlineParser = choice([
  parseCustomInline,
  ...existingParsers
]);
```

## 📖 Specification

This parser implements the [CommonMark 0.30](https://spec.commonmark.org/0.30/) specification with [GitHub Flavored Markdown](https://github.github.com/gfm/) extensions:

- ✅ **CommonMark compliance** - Follows official specification
- ✅ **GitHub extensions** - Tables, task lists, strikethrough
- ✅ **HTML safety** - Proper escaping prevents XSS
- ✅ **Performance** - Efficient recursive descent parsing

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

- [CommonMark Specification](https://spec.commonmark.org/)
- [GitHub Flavored Markdown Spec](https://github.github.com/gfm/)
- Inspired by functional parsing techniques