<script setup lang="ts">
defineProps<{
  html: string
}>()
</script>

<template>
  <div class="markdown" v-html="html" />
</template>

<style scoped>
/*
 * System as Artifact — MarkdownContent
 * Kimi 克制路线：编辑级排版 + 负字距标题 + 链接下划线从左展开
 * 代码块样式由全局 code-theme.css 统一处理（双内阴影斜切 + 纯黑底）
 */

/* ===== 容器：防止宽表格/代码块溢出 ===== */
.markdown {
  overflow-x: auto;
  /* Editorial 章节编号：每个 markdown 实例独立计数 */
  counter-reset: md-section;
}

/* ===== 标题 ===== */
.markdown :deep(h2) {
  position: relative;
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-top: var(--space-16);
  margin-bottom: var(--space-5);
  padding-left: var(--space-4);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  /* 左侧 Accent Line 竖线（原 ::before 迁移至此）+ Amber glow */
  border-left: 3px solid var(--color-accent);
  border-top-left-radius: var(--radius-sm);
  border-bottom-left-radius: var(--radius-sm);
  box-shadow: -2px 0 8px var(--glow-accent);
  counter-increment: md-section;
}

/* Editorial 章节编号：// 01 · 标题文字 */
.markdown :deep(h2::before) {
  content: '// ' counter(md-section, decimal-leading-zero) ' \00B7\00A0';
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-regular);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  margin-right: var(--space-1);
}

.markdown :deep(h2:first-child) {
  margin-top: 0;
}

.markdown :deep(h3) {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  margin-top: var(--space-10);
  margin-bottom: var(--space-3);
}

/* ===== 段落 + 文本 ===== */
.markdown :deep(p) {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  margin-bottom: var(--space-5);
}

.markdown :deep(strong) {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.markdown :deep(em) {
  font-style: italic;
}

/* 链接 — 下划线从左展开（link-underline 模式，scaleX 0→1） */
.markdown :deep(a) {
  position: relative;
  color: var(--color-accent);
  text-decoration: none;
  text-underline-offset: 2px;
  transition:
    color var(--transition-fast),
    text-shadow var(--transition-fast) var(--ease-out);
}

.markdown :deep(a::after) {
  content: '';
  position: absolute;
  left: 0;
  bottom: -1px;
  width: 100%;
  height: 1px;
  background-color: currentColor;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--transition-fast) var(--ease-out);
}

.markdown :deep(a:hover),
.markdown :deep(a:focus-visible) {
  color: var(--color-accent-strong);
  text-shadow: 0 0 12px var(--glow-accent);
}

.markdown :deep(a:hover::after),
.markdown :deep(a:focus-visible::after) {
  transform: scaleX(1);
}

/* ===== 列表 ===== */
.markdown :deep(ul),
.markdown :deep(ol) {
  margin: var(--space-4) 0;
  padding-left: var(--space-6);
}

.markdown :deep(li) {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  margin-bottom: var(--space-2);
}

.markdown :deep(li:last-child) {
  margin-bottom: 0;
}

.markdown :deep(ul li) {
  list-style-type: disc;
}

.markdown :deep(ol li) {
  list-style-type: decimal;
}

/* ===== 核心功能卡片网格（v7 新增）
 * 自动识别 **加粗标题**：描述 格式的列表，升级为 2 列玻璃卡片
 * :has() 选择器：ul 包含 li > strong:first-child 时触发 */
.markdown :deep(ul:has(> li > strong:first-child)) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  padding-left: 0;
  margin: var(--space-5) 0;
  list-style: none;
}

.markdown :deep(ul:has(> li > strong:first-child) > li) {
  padding: var(--space-3) var(--space-4);
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-md);
  box-shadow: var(--inset-bevel), var(--shadow-sm);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--color-text-secondary);
  letter-spacing: var(--tracking-body);
  margin-bottom: 0;
  transition:
    transform var(--transition-fast) var(--ease-out),
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

.markdown :deep(ul:has(> li > strong:first-child) > li:hover) {
  transform: translateY(-1px);
  border-color: var(--color-border-strong);
  box-shadow: var(--inset-bevel), var(--shadow-md), 0 0 var(--glow-spread) var(--glow-accent);
}

/* strong 作为卡片标题 — 块级显示，accent 色 */
.markdown :deep(ul:has(> li > strong:first-child) > li > strong:first-child) {
  display: block;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  letter-spacing: var(--tracking-body);
  margin-bottom: var(--space-1);
}

/* 卡片网格内不再显示 disc 标记 */
.markdown :deep(ul:has(> li > strong:first-child) > li)::marker {
  content: none;
}

@media (max-width: 640px) {
  .markdown :deep(ul:has(> li > strong:first-child)) {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* ===== 分割线 ===== */
.markdown :deep(hr) {
  margin: var(--space-8) 0;
  border: none;
  border-top: 1px solid var(--color-border);
}

/* ===== 表格 ===== */
.markdown :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: var(--space-5) 0;
  font-size: var(--text-sm);
}

.markdown :deep(thead th) {
  text-align: left;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  letter-spacing: var(--tracking-body);
  padding: var(--space-3);
  border-bottom: 1px solid var(--color-border-strong);
}

.markdown :deep(tbody td) {
  padding: var(--space-3);
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  letter-spacing: var(--tracking-body);
}

.markdown :deep(tbody tr:hover td) {
  background-color: var(--color-accent-light);
}

.markdown :deep(tbody tr:last-child td) {
  border-bottom: none;
}

/* ===== 引用 ===== */
.markdown :deep(blockquote) {
  margin: var(--space-5) 0;
  padding: var(--space-3) var(--space-5);
  color: var(--color-text-secondary);
  border: 1px solid var(--glass-border);
  border-left: 3px solid var(--color-accent);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  /* 玻璃拟态 + Amber 微光晕 */
  box-shadow: var(--inset-bevel), 0 0 16px var(--glow-accent);
}

.markdown :deep(blockquote p) {
  margin-bottom: 0;
  letter-spacing: var(--tracking-body);
}

@media (prefers-reduced-motion: reduce) {
  .markdown :deep(a::after) {
    transition: none;
  }
  /* 保留基础玻璃阴影，移除 hover glow */
  .markdown :deep(a:hover),
  .markdown :deep(a:focus-visible) {
    text-shadow: none;
  }
}
</style>
