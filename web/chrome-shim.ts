/**
 * Web 端 chrome.storage shim：把扩展存储映射到 localStorage。
 *
 * 网页版工具页（json-format / json-diff / image-base64 / code-beautify /
 * mock-data）复用 entrypoints/ 源码，其中配置读写统一走
 * `entrypoints/shared/tool-config.ts` → `chrome.storage.local`。本模块在
 * 各工具页 main.ts 中最先导入，为这些调用提供无扩展环境下的等价实现：
 *
 * - local/sync 合并映射为 localStorage（精确到 key）
 * - onChanged 桥接：同一页面内 set 触发本页监听；跨标签页经
 *   window 'storage' 事件触发
 *
 * 注意：这只是一个功能等价物，不保证与 chrome.storage 完全一致的
 * 配额/序列化语义——网页版配置量小，localStorage 足够。
 * 账号与环境的配置（account-switch）不进入网页版，也不在此范围内。
 */

type Listener = (
  changes: Record<string, { oldValue?: unknown; newValue?: unknown }>,
  areaName: string,
) => void;

// 监听器按 area 区分：local 与 sync 都指向同一 localStorage，统一用 'local' 上报
const listeners = new Set<Listener>();

function parseValue(raw: string | null): unknown {
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return raw;
  }
}

function readAll(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key !== null) out[key] = parseValue(localStorage.getItem(key));
  }
  return out;
}

interface StorageArea {
  get(keys: string | string[] | Record<string, unknown> | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
  clear(): Promise<void>;
}

const localArea: StorageArea = {
  async get(keys) {
    const all = readAll();
    if (keys == null) return all;
    const list =
      typeof keys === 'string'
        ? [keys]
        : Array.isArray(keys)
          ? (keys as string[])
          : Object.keys(keys);
    const out: Record<string, unknown> = {};
    for (const key of list) {
      if (key in all) out[key] = all[key];
    }
    return out;
  },
  async set(items) {
    const changes: Record<string, { oldValue?: unknown; newValue?: unknown }> = {};
    for (const [key, value] of Object.entries(items)) {
      const oldValue = parseValue(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify(value));
      changes[key] = { oldValue, newValue: value };
    }
    for (const listener of listeners) {
      listener(changes, 'local');
    }
  },
  async remove(keys) {
    const all = readAll();
    const list =
      keys == null
        ? Object.keys(all)
        : typeof keys === 'string'
          ? [keys]
          : (keys as string[]);
    const changes: Record<string, { oldValue?: unknown; newValue?: unknown }> = {};
    for (const key of list) {
      const oldRaw = localStorage.getItem(key);
      if (oldRaw === null) continue;
      changes[key] = { oldValue: parseValue(oldRaw), newValue: undefined };
      localStorage.removeItem(key);
    }
    for (const listener of listeners) {
      listener(changes, 'local');
    }
  },
  async clear() {
    const all = readAll();
    const changes: Record<string, { oldValue?: unknown; newValue?: unknown }> = {};
    for (const [key, value] of Object.entries(all)) {
      changes[key] = { oldValue: value, newValue: undefined };
    }
    localStorage.clear();
    for (const listener of listeners) {
      listener(changes, 'local');
    }
  },
};

// 跨标签页同步：window 'storage' 事件只在其他标签触发，这里转成 onChanged
window.addEventListener('storage', (event: StorageEvent) => {
  if (event.key === null || event.storageArea !== localStorage) return;
  const changes: Record<string, { oldValue?: unknown; newValue?: unknown }> = {
    [event.key]: {
      oldValue: parseValue(event.oldValue),
      newValue: parseValue(event.newValue),
    },
  };
  for (const listener of listeners) {
    listener(changes, 'local');
  }
});

interface ChromeStorageShape {
  local: StorageArea;
  sync: StorageArea;
  onChanged: {
    addListener: (listener: Listener) => void;
    removeListener: (listener: Listener) => void;
  };
}

const storageArea: ChromeStorageShape = {
  local: localArea,
  sync: localArea,
  onChanged: {
    addListener: (listener) => {
      listeners.add(listener);
    },
    removeListener: (listener) => {
      listeners.delete(listener);
    },
  },
};

// 不覆盖真实扩展环境（若未来把网页版部署进扩展 iframe 之类）。
// 注意：@types/chrome 把 window.chrome 声明为完整 chrome 命名空间，
// 这里用局部化类型绕过，避免与真实扩展类型合并冲突。
const chromeTarget = window as unknown as {
  chrome?: Record<string, unknown>;
};

if (!chromeTarget.chrome?.storage) {
  (chromeTarget.chrome ??= {}).storage = storageArea;
}

export {};