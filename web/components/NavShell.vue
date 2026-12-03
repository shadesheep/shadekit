<script setup lang="ts">
const tools = [
  { name: 'JSON 格式化', desc: '格式化、压缩、排序、校验、JSONPath 查询', href: 'json-format.html', icon: 'i-lucide-braces' },
  { name: 'JSON / 文本对比', desc: 'JSON 语义对比与文本差异高亮', href: 'json-diff.html', icon: 'i-lucide-git-compare' },
  { name: '图片 Base64', desc: '图片与 Base64 互转', href: 'image-base64.html', icon: 'i-lucide-image' },
  { name: '代码美化', desc: 'JS/CSS/HTML/XML/SQL 代码自动美化', href: 'code-beautify.html', icon: 'i-lucide-code' },
  { name: '模拟数据', desc: '批量生成中文测试数据，JSON/CSV/SQL/XML 导出', href: 'mock-data.html', icon: 'i-lucide-dices' },
];
</script>

<template>
  <main class="welcome">
    <h1 class="title">ShadeKit Web</h1>
    <p class="sub">可在网页端使用的开发者工具；与浏览器扩展同步更新</p>
    <div class="grid">
      <a
        v-for="tool in tools"
        :key="tool.href"
        class="card"
        :href="tool.href"
      >
        <div class="icon" :class="tool.icon" />
        <div class="name">{{ tool.name }}</div>
        <div class="desc">{{ tool.desc }}</div>
      </a>
    </div>
  </main>
</template>

<style scoped>
.welcome {
  max-width: 960px;
  margin: 0 auto;
  padding: 48px 24px;
}
.title {
  font-size: 32px;
  margin: 0 0 8px;
}
.sub {
  color: #64748b;
  margin: 0 0 40px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}
.card {
  display: block;
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
  text-decoration: none;
  color: inherit;
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.06);
  transition: all 0.2s ease-out;
}
.card:hover {
  transform: translateY(-1px);
  border-color: #6366f1;
  box-shadow: 0 4px 12px rgb(0 0 0 / 0.08);
}
.icon {
  width: 32px;
  height: 32px;
  color: #6366f1;
  margin-bottom: 12px;
}
.name {
  font-weight: 600;
  font-size: 15px;
  margin-bottom: 4px;
}
.desc {
  font-size: 13px;
  color: #64748b;
  line-height: 1.5;
}
</style>