import type { DocumentBlockNode, InlineRunNode } from './documentAst';

function runsToPlainText(runs: InlineRunNode[]): string {
  return runs
    .map((r) => (r.type === 'link' ? `${r.text} (${r.url})` : r.value))
    .join('');
}

export function generateReadableTxt(ast: DocumentBlockNode[], title: string): string {
  const out: string[] = [];
  if (title.trim()) {
    out.push(title.trim().toUpperCase());
    out.push('='.repeat(Math.min(60, title.trim().length)));
    out.push('');
  }

  for (const node of ast) {
    if (node.type === 'heading') {
      const text = runsToPlainText(node.runs);
      out.push(text);
      out.push((node.level <= 2 ? '=' : '-').repeat(Math.min(50, text.length)));
      out.push('');
    } else if (node.type === 'paragraph') {
      out.push(runsToPlainText(node.runs));
      out.push('');
    } else if (node.type === 'blockquote') {
      out.push(`> ${runsToPlainText(node.runs)}`);
      out.push('');
    } else if (node.type === 'hr') {
      out.push('----------------------------------------');
      out.push('');
    } else if (node.type === 'pageBreak') {
      out.push('--- [PAGE BREAK] ---');
      out.push('');
    } else if (node.type === 'list') {
      let idx = 1;
      for (const item of node.items) {
        const indent = '  '.repeat(item.level);
        const marker =
          item.checked !== undefined
            ? item.checked
              ? '[x]'
              : '[ ]'
            : item.ordered
              ? `${idx++}.`
              : '*';
        out.push(`${indent}${marker} ${runsToPlainText(item.runs)}`);
      }
      out.push('');
    } else if (node.type === 'table') {
      out.push(`| ${node.headers.join(' | ')} |`);
      out.push(`| ${node.headers.map(() => '---').join(' | ')} |`);
      for (const row of node.rows) {
        out.push(`| ${row.join(' | ')} |`);
      }
      out.push('');
    } else if (node.type === 'code') {
      out.push(`[Code: ${node.language}]`);
      out.push(node.code);
      out.push('');
    } else if (node.type === 'diagram') {
      out.push(`[Diagram: ${node.diagramType.toUpperCase()}]`);
      out.push(node.source);
      out.push('');
    } else if (node.type === 'image') {
      out.push(`[Image: ${node.caption || node.alt || node.src}]`);
      out.push('');
    } else if (node.type === 'math') {
      out.push(`[Math: ${node.expression}]`);
      out.push('');
    }
  }

  return out.join('\n').trim() + '\n';
}
