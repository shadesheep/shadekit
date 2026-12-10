import { describe, expect, it } from 'vitest';
import { css as cssBeautify } from 'js-beautify';
import {
  CODE_TYPE_FILE_META,
  PREVIEW_MAX_CHARS,
  PREVIEW_MAX_LINES,
  addCssLineBreaks,
  buildPreview,
  detectTypeFromFileName,
  formatCode,
  formatWithHighlight,
  highlightHTML,
} from '../entrypoints/shared/lib/code-beautifier';
import { beautifyXml } from '../entrypoints/shared/lib/xml-beautifier';

describe('detectTypeFromFileName', () => {
  it('按后缀匹配支持的语言', () => {
    expect(detectTypeFromFileName('app.js')).toBe('javascript');
    expect(detectTypeFromFileName('style.css')).toBe('css');
    expect(detectTypeFromFileName('index.html')).toBe('html');
    expect(detectTypeFromFileName('config.xml')).toBe('xml');
    expect(detectTypeFromFileName('query.sql')).toBe('sql');
    expect(detectTypeFromFileName('data.json')).toBe('json');
  });

  it('常见变体后缀', () => {
    expect(detectTypeFromFileName('bundle.mjs')).toBe('javascript');
    expect(detectTypeFromFileName('legacy.cjs')).toBe('javascript');
    expect(detectTypeFromFileName('page.htm')).toBe('html');
  });

  it('后缀大小写不敏感', () => {
    expect(detectTypeFromFileName('APP.JS')).toBe('javascript');
    expect(detectTypeFromFileName('Style.CSS')).toBe('css');
  });

  it('多级后缀取最后一段', () => {
    expect(detectTypeFromFileName('archive.min.js')).toBe('javascript');
  });

  it('不支持的后缀返回 null', () => {
    expect(detectTypeFromFileName('readme.md')).toBeNull();
    expect(detectTypeFromFileName('image.png')).toBeNull();
    expect(detectTypeFromFileName('script.py')).toBeNull();
    expect(detectTypeFromFileName('code.ts')).toBeNull();
  });

  it('无后缀或隐藏文件返回 null', () => {
    expect(detectTypeFromFileName('Makefile')).toBeNull();
    expect(detectTypeFromFileName('.gitignore')).toBeNull();
    expect(detectTypeFromFileName('')).toBeNull();
  });
});

describe('CODE_TYPE_FILE_META', () => {
  it('每种语言的下载后缀与 MIME 类型齐全', () => {
    expect(CODE_TYPE_FILE_META.javascript).toEqual({
      ext: 'js',
      mime: 'text/javascript',
    });
    expect(CODE_TYPE_FILE_META.css).toEqual({ ext: 'css', mime: 'text/css' });
    expect(CODE_TYPE_FILE_META.html).toEqual({
      ext: 'html',
      mime: 'text/html',
    });
    expect(CODE_TYPE_FILE_META.xml).toEqual({
      ext: 'xml',
      mime: 'application/xml',
    });
    expect(CODE_TYPE_FILE_META.sql).toEqual({ ext: 'sql', mime: 'text/plain' });
    expect(CODE_TYPE_FILE_META.json).toEqual({
      ext: 'json',
      mime: 'application/json',
    });
  });
});

describe('highlightHTML — 文本中的 & 不会卡死', () => {
  it('实体引用（&nbsp; / &amp;）后的文本原样保留且不挂起', () => {
    const html = highlightHTML('<p>a&nbsp;b &amp; c</p>');
    expect(html).toContain('&amp;nbsp;');
    expect(html).toContain('b');
    expect(html).toContain('c');
  });

  it('整段 Word 导出 HTML 高亮在时限内完成', () => {
    const doc = '<p class="p" style="line-height: 150%;" align="center"><strong><span style="font-size: 12pt;">项目编号：</span></strong></p><p><span style="font-size: 12pt;">&nbsp;</span></p>';
    const started = Date.now();
    const html = highlightHTML(doc);
    expect(Date.now() - started).toBeLessThan(1000);
    expect(html).toContain('项目编号：');
    expect(html).toContain('&amp;nbsp;');
  });

  it('formatWithHighlight(html) 含 &nbsp; 时不卡死', () => {
    const started = Date.now();
    const { html, truncated } = formatWithHighlight('<p>a&nbsp;b</p>', 'html', true);
    expect(Date.now() - started).toBeLessThan(1000);
    expect(truncated).toBe(false);
    expect(html).toContain('line-numbers-gutter');
  });
});

describe('addCssLineBreaks — 压缩 CSS 的 O(n²) 防护', () => {
  it('无空白 CSS 在结构 token 后补换行', () => {
    expect(addCssLineBreaks('.a{color:red}.b{color:blue}')).toBe(
      '.a{\ncolor:red}\n.b{\ncolor:blue}',
    );
    expect(addCssLineBreaks('.a{b:c;d:e}')).toBe('.a{\nb:c;\nd:e}');
  });

  it('已含空白的输入不重复插入', () => {
    expect(addCssLineBreaks('.a{color:red}\n.b{color:blue}')).toBe(
      '.a{\ncolor:red}\n.b{\ncolor:blue}',
    );
  });

  it('不触碰字符串、注释与括号内部', () => {
    const src = '.a::after{content:";}"}.b{background:url(data:a;b)}/* ; } */';
    expect(addCssLineBreaks(src)).toBe(
      '.a::after{\ncontent:";}"}\n.b{\nbackground:url(data:a;b)}\n/* ; } */',
    );
  });

  it('顶层反斜杠转义后的字符不参与结构判定', () => {
    expect(addCssLineBreaks('a\\{b')).toBe('a\\{b');
  });

  it('归一化不改变 css_beautify 输出', () => {
    const src = '.a{color:red}.b{color:blue}@media (min-width:1px){.c{margin:0 auto}}';
    const opts = { indent_size: 4, indent_char: ' ' };
    expect(cssBeautify(addCssLineBreaks(src), opts)).toBe(cssBeautify(src, opts));
  });

  it('400KB 无空白 CSS 在时限内完成', () => {
    let src = '';
    let i = 0;
    while (src.length < 400 * 1024) src += `.c${i++}{color:red}`;
    const started = Date.now();
    formatCode(src, 'css', { indentSize: 4 });
    expect(Date.now() - started).toBeLessThan(3000);
  });
});

describe('buildPreview — 输出体积防护', () => {
  it('未超限时原样返回且不标记截断', () => {
    const r = buildPreview('a\nb\nc');
    expect(r).toEqual({ text: 'a\nb\nc', truncated: false });
  });

  it('超过字符上限时截断并标记', () => {
    const src = 'x'.repeat(PREVIEW_MAX_CHARS + 5000);
    const r = buildPreview(src);
    expect(r.truncated).toBe(true);
    expect(r.text.length).toBeLessThanOrEqual(PREVIEW_MAX_CHARS);
  });

  it('超过行数上限时按行边界截断', () => {
    const src = 'line\n'.repeat(PREVIEW_MAX_LINES + 100);
    const r = buildPreview(src);
    expect(r.truncated).toBe(true);
    expect(r.text.split('\n').length).toBeLessThanOrEqual(PREVIEW_MAX_LINES + 1);
    expect(r.text.endsWith('line')).toBe(true);
  });

  it('未闭合标签的爆炸输出不会整段高亮', () => {
    // 4000 个未闭合 div：原始输出约 61MB
    const result = formatCode('<div class="a">'.repeat(4000), 'html', { indentSize: 4 });
    expect(result.result.length).toBeGreaterThan(PREVIEW_MAX_CHARS);
    const started = Date.now();
    const { html, truncated, shownChars } = formatWithHighlight(result.result, 'html', true);
    expect(Date.now() - started).toBeLessThan(3000);
    expect(truncated).toBe(true);
    expect(shownChars).toBeLessThanOrEqual(PREVIEW_MAX_CHARS);
    expect(html.length).toBeLessThan(20 * 1024 * 1024);
  });
});

describe('beautifyXml — 深层嵌套不产生 undefined', () => {
  it('深度 200 的 XML 缩进不含 undefined', () => {
    const src = `${'<a>'.repeat(200)}x${'</a>'.repeat(200)}`;
    const out = formatCode(src, 'xml', { indentSize: 2 }).result;
    expect(out).not.toContain('undefined');
    // 相邻开闭标签被合并为 <elm></elm>，行数为 2d-1
    expect(out.split('\n').length).toBe(399);
  });

  it('深度 100 以内与逐层缩进一致', () => {
    const out = beautifyXml('<a><b><c>x</c></b></a>', 2);
    expect(out).toBe('<a>\n  <b>\n    <c>x</c>\n  </b>\n</a>');
  });
});
