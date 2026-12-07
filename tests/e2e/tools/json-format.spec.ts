import { test, expect } from '../fixtures/extension';

test('整理缩进保留原始 JSON，整理和清空都可以撤销', async ({
  openExtensionPage,
  readStorage,
  writeStorage,
}) => {
  await expect.poll(() => readStorage('devtools-json-formatter')).toBeDefined();
  await writeStorage({ 'devtools-json-formatter': { indent: 4 } });
  const page = await openExtensionPage('json-format.html');
  const editor = page.getByRole('textbox', { name: 'JSON 编辑器' });
  const original = '{"id":9007199254740993,"id":-0,"text":"\\u6210 { [ , ] }","items":[{},1e+20]}';
  const formatted = [
    '{',
    '    "id": 9007199254740993,',
    '    "id": -0,',
    '    "text": "\\u6210 { [ , ] }",',
    '    "items": [',
    '        {},',
    '        1e+20',
    '    ]',
    '}',
  ].join('\n');
  const readEditor = async () => (await editor.locator('.cm-line').allTextContents()).join('\n');

  await editor.fill(original);
  await page.getByRole('button', { name: '整理缩进' }).click();
  await expect.poll(readEditor).toBe(formatted);
  await page.getByRole('button', { name: '撤销' }).click();
  await expect.poll(readEditor).toBe(original);
  await page.getByRole('button', { name: '重做' }).click();
  await expect.poll(readEditor).toBe(formatted);
  await expect(page.locator('.output-content')).toBeVisible();
  await page.getByRole('button', { name: '清空编辑器' }).click();
  await expect(page.getByText('输入 JSON 后自动显示格式化结果')).toBeVisible();
  await page.getByRole('button', { name: '撤销' }).click();
  await expect.poll(readEditor).toBe(formatted);
});

test('编辑时就地定位错误，查找替换后安静地刷新预览', async ({ openExtensionPage }) => {
  const page = await openExtensionPage('json-format.html');
  const editor = page.getByRole('textbox', { name: 'JSON 编辑器' });
  const output = page.locator('.output-content');

  await editor.fill('{"name":"before"}');
  await expect(output).toContainText('before');
  await editor.fill('{\n  "name":\n}');
  const jump = page.getByRole('button', { name: '定位到第 3 行第 1 列' });
  await expect(jump).toBeVisible();
  await expect(page.getByText('上次有效结果')).toBeVisible();
  await expect(output).toContainText('before');
  await expect(page.locator('.toast-item')).toHaveCount(0);
  await jump.click();
  await expect(editor).toBeFocused();
  await expect(page.locator('.editor-position')).toHaveText('第 3 行，第 1 列');

  await editor.fill('{"name":"before"}');
  await page.getByRole('button', { name: '查找替换' }).click();
  const search = page.getByRole('textbox', { name: '查找', exact: true });
  await expect(search).toBeFocused();
  await search.fill('before');
  await page.getByRole('textbox', { name: '替换为' }).fill('after');
  await page.getByRole('button', { name: '全部替换' }).click();

  await expect(output).toContainText('after');
  await expect(jump).toHaveCount(0);
  await expect(page.locator('.toast-item')).toHaveCount(0);
});

test('查找替换在原有分栏和窄窗口中对齐', async ({ openExtensionPage }) => {
  const page = await openExtensionPage('json-format.html');
  const panel = page.locator('.editor-panel');
  const editorWidth = await panel.evaluate((element) => {
    const container = element.parentElement!;
    const padding = Number.parseFloat(getComputedStyle(container).paddingInlineStart);
    return element.getBoundingClientRect().width / (container.clientWidth - 2 * padding);
  });
  expect(editorWidth).toBeCloseTo(0.35, 2);
  await page.getByRole('button', { name: '查找替换' }).click();

  for (const width of [1440, 840]) {
    await page.setViewportSize({ width, height: 820 });
    const search = (await page.getByRole('textbox', { name: '查找', exact: true }).boundingBox())!;
    const replace = (await page.getByRole('textbox', { name: '替换为' }).boundingBox())!;
    const next = (await panel.getByRole('button', { name: '下一个' }).boundingBox())!;
    const apply = (await panel.getByRole('button', { name: '替换', exact: true }).boundingBox())!;
    const options = await panel.getByRole('checkbox').evaluateAll((inputs) =>
      inputs.map((input) => input.getBoundingClientRect().y),
    );
    expect(replace.x).toBe(search.x);
    expect(replace.width).toBe(search.width);
    expect(search.x + search.width).toBeLessThan(next.x);
    expect(replace.x + replace.width).toBeLessThan(apply.x);
    expect(options).toHaveLength(3);
    expect(new Set(options).size).toBe(1);
    await expect(panel.getByRole('button', { name: '关闭查找' })).toBeInViewport();
  }
});

test('亮色和暗色下都能辨认双击选中的文本', async ({ openExtensionPage }) => {
  const page = await openExtensionPage('json-format.html');
  const editor = page.getByRole('textbox', { name: 'JSON 编辑器' });

  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.reload();
    await editor.fill('{\n  "term": "alpha alpha"\n}');
    await editor.getByText('"alpha alpha"', { exact: true }).dblclick({ position: { x: 16, y: 6 } });
    await expect.poll(() => page.evaluate(() => window.getSelection()?.toString())).toBe('alpha');

    const selectionLayer = page.locator('.editor-panel .cm-selectionBackground').first();
    await expect(selectionLayer).toBeVisible();
    await expect(selectionLayer).toHaveCSS('background-color', theme === 'dark'
      ? 'rgba(56, 139, 253, 0.55)'
      : 'rgba(59, 130, 246, 0.4)');
    await expect(editor.locator('.cm-activeLine')).toHaveCSS('background-color', /^rgba\(/);

    await page.getByRole('button', { name: '查找替换' }).click();
    await expect(page.getByRole('textbox', { name: '查找', exact: true })).toHaveValue('alpha');
    await expect(editor.locator('.cm-searchMatch-selected')).toHaveCSS('outline-style', 'solid');
  }
});
