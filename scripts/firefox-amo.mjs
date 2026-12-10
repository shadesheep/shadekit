/**
 * Firefox Add-ons (AMO) API v5 自管通道
 *
 * publish-browser-extension 把 AMO JWT 的 exp 写死为 iat + 30s，但带源码包的
 * 版本提交要上传数 MB，实测 20-30s，超时后服务端返回 401「Signature has expired」。
 * AMO 允许 exp 最长 iat + 5 分钟，因此这里每次请求现签一枚长时效 JWT 并自己走
 * 上传 → 轮询校验 → 提交版本 的流程。
 * 接口文档：https://mozilla.github.io/addons-server/topics/api/
 */
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename } from "node:path";

const API = "https://addons.mozilla.org/api/v5";
/** AMO 硬性上限 5 分钟；源码包上传耗时数十秒，取 290s 留余量。 */
export const AMO_JWT_TTL_S = 290;
export const AMO_JWT_MAX_TTL_S = 300;

/** 签发 AMO JWT（HS256）；ttl 超过 AMO 的 5 分钟上限直接拒绝，避免线上 401。 */
export function createAmoJwt({ issuer, secret }, ttl = AMO_JWT_TTL_S, now = Date.now()) {
  if (!issuer || !secret) throw new Error("缺少 FIREFOX_JWT_ISSUER / FIREFOX_JWT_SECRET");
  if (ttl > AMO_JWT_MAX_TTL_S) throw new Error(`AMO JWT 有效期不能超过 ${AMO_JWT_MAX_TTL_S}s（收到 ${ttl}s）`);
  const iat = Math.floor(now / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const input = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
    iss: issuer,
    iat,
    exp: iat + ttl,
    jti: `${Math.random()}`,
  })}`;
  return `${input}.${createHmac("sha256", secret).update(input).digest("base64url")}`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function amoFetch(credentials, path, init = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `JWT ${createAmoJwt(credentials)}`, ...init.headers },
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!res.ok) throw new Error(`AMO API ${res.status} ${res.statusText}: ${text.slice(0, 500)}`);
  return json;
}

/** AMO 未处理完时 validation 为 null，按 0 计。 */
export function summarizeValidation(validation) {
  const count = (list, word) => {
    const n = list?.length ?? 0;
    return `${n} ${n === 1 ? word : `${word}s`}`;
  };
  return [
    count(validation?.errors, "error"),
    count(validation?.warnings, "warning"),
    count(validation?.notices, "notice"),
  ].join(", ");
}

function zipForm(fields) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === "string") form.set(key, value);
    else form.set(key, new Blob([readFileSync(value.path)], { type: "application/zip" }), basename(value.path));
  }
  return form;
}

/** 轮询上传校验结果（AMO 校验通常 10-60s）。 */
async function waitForValidation(credentials, uuid, log) {
  const startedAt = Date.now();
  const timeoutMs = 10 * 60 * 1000;
  let failedPolls = 0;
  for (;;) {
    try {
      const upload = await amoFetch(credentials, `/addons/upload/${uuid}`);
      if (upload.processed) return upload;
      if (Date.now() - startedAt > timeoutMs) throw new Error(`AMO 校验超时（uuid=${uuid}）`);
      log(`⏳ AMO 校验中… ${summarizeValidation(upload.validation)}`);
      failedPolls = 0;
    } catch (err) {
      // 轮询是只读 GET：网络抖动或 AMO 5xx 不应中断已上传的校验，继续轮询到超时
      if (Date.now() - startedAt > timeoutMs) throw err;
      failedPolls += 1;
      log(`⚠️  轮询校验失败（第 ${failedPolls} 次），5s 后重试: ${err.message}`);
    }
    await sleep(5000);
  }
}

/** 完整流程：读取条目 → 上传 zip → 等待校验 → 提交版本（附源码包）。 */
export async function publishFirefox({
  credentials,
  extensionId,
  channel = "listed",
  zipPath,
  sourcesZipPath,
  dryRun = false,
  log = console.log,
}) {
  const addon = await amoFetch(credentials, `/addons/addon/${extensionId}`);
  // AMO 的 name/summary 是按 locale 的字典，日志里只取条目 slug
  log(`📋 AMO 条目: ${addon.slug}，当前版本 ${addon.current_version?.version ?? "无"}`);
  if (dryRun) {
    log("🧪 干跑通过：AMO 凭证与条目权限有效（未上传）");
    return { dryRun: true, addon };
  }

  log(`⬆️  上传 ${basename(zipPath)}（${channel}）...`);
  const { uuid } = await amoFetch(credentials, "/addons/upload/", {
    method: "POST",
    body: zipForm({ channel, upload: { path: zipPath } }),
  });

  const upload = await waitForValidation(credentials, uuid, log);
  log(`🔍 AMO 校验结果: ${summarizeValidation(upload.validation)}`);
  for (const message of upload.validation?.messages ?? []) {
    if (message.type === "error") log(`❌ ${message.message}`);
  }
  if (!upload.valid) throw new Error(`AMO 校验未通过（${summarizeValidation(upload.validation)}）`);

  log(`🚀 提交版本（附源码包 ${basename(sourcesZipPath)}）...`);
  const version = await amoFetch(credentials, `/addons/addon/${extensionId}/versions/`, {
    method: "POST",
    body: zipForm({ upload: uuid, source: { path: sourcesZipPath } }),
  });
  const validationUrl = `https://addons.mozilla.org/en-US/developers/addon/${addon.id}/file/${version.file.id}/validation`;
  log(`✅ Firefox 已提交审核: ${validationUrl}`);
  return { dryRun: false, addon, version, validationUrl };
}

export { API };
