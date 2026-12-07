import type { ChangeSpec } from '@codemirror/state';

/** 仅改动有效 JSON 的 token 间距，以便编辑器保留选区和所有原始值。 */
export function jsonWhitespaceChanges(text: string, indent: string): ChangeSpec[] {
  const changes: ChangeSpec[] = [];
  const tokens = text.matchAll(/"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g);
  let depth = 0;
  let previousToken = '';
  let previousEnd = 0;

  for (const match of tokens) {
    const token = match[0];
    const isClosing = token === '}' || token === ']';
    const followsOpening = previousToken === '{' || previousToken === '[';
    if (isClosing) depth -= 1;

    let space = '';
    if (followsOpening ? !isClosing : isClosing || previousToken === ',') {
      space = `\n${indent.repeat(depth)}`;
    } else if (previousToken === ':') {
      space = ' ';
    }

    if (text.slice(previousEnd, match.index) !== space) {
      changes.push({ from: previousEnd, to: match.index, insert: space });
    }
    if (token === '{' || token === '[') depth += 1;
    previousToken = token;
    previousEnd = match.index + token.length;
  }

  if (previousEnd < text.length) changes.push({ from: previousEnd, to: text.length });
  return changes;
}
