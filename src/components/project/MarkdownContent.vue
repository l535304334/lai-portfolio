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
 * Dossier — MarkdownContent（档案正文排版）
 * CJK 长文阅读档：正文行高 1.75（--leading-prose，规则 7）
 * 章节 = mono 编号（// 01 ·）+ 底部发丝线；无发光无玻璃
 */

/* ===== 容器：防止宽表格/代码块溢出 ===== */
.markdown {
  overflow-x: auto;
  /* Editorial 章节编号：每个 markdown 实例独立计数 */
  counter-reset: md-section;
}

/* ===== 标题 ===== */
.markdown :deep(h2) {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-top: var(--space-16);
  margin-bottom: var(--space-5);
  padding-bottom: var(--space-3);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  border-bottom: 1px solid var(--color-border);
  counter-increment: md-section;
}

/* Editorial 章节编号：// 01 · 标题文字 */
.markdown :deep(h2::before) {
  content: '// ' counter(md-section, decimal-leading-zero) ' \00B7\00A0';
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-regular);
  color: var(--color-accent);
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
  line-height: var(--leading-prose);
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

/* 链接 — 下划线从左展开（无发光） */
.markdown :deep(a) {
  position: relative;
  color: var(--color-accent);
  text-decoration: none;
  transition: color var(--transition-fast);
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
  line-height: var(--leading-prose);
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

/* ===== 核心功能卡片网格
 * 自动识别 **加粗标题**：描述 格式的列表，升级为 2 列发丝卡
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
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--color-text-secondary);
  letter-spacing: var(--tracking-body);
  margin-bottom: 0;
  transition: border-color var(--transition-fast) var(--ease-in-out);
}

.markdown :deep(ul:has(> li > strong:first-child) > li:hover) {
  border-color: var(--color-border-strong);
}

/* strong 作为卡片标题 — 块级显示，primary 色（Amber 配额留给记号） */
.markdown :deep(ul:has(> li > strong:first-child) > li > strong:first-child) {
  display: block;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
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

/* ===== 图片 — 图版化（发丝框 + surface 底） ===== */
.markdown :deep(img) {
  display: block;
  max-width: 100%;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  margin: var(--space-5) 0;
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
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
  color: var(--color-text-muted);
  background-color: var(--color-surface);
  padding: var(--space-3);
  border-bottom: 1px solid var(--color-border-strong);
}

.markdown :deep(tbody td) {
  padding: var(--space-3);
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  letter-spacing: var(--tracking-body);
  line-height: var(--leading-normal);
}

.markdown :deep(tbody tr:last-child td) {
  border-bottom: none;
}

/* ===== 引用 — accent-mark 左边线 + surface（无发光） ===== */
.markdown :deep(blockquote) {
  margin: var(--space-5) 0;
  padding: var(--space-3) var(--space-5);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-accent-mark);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background-color: var(--color-surface);
}

.markdown :deep(blockquote p) {
  margin-bottom: 0;
  letter-spacing: var(--tracking-body);
}

@media (prefers-reduced-motion: reduce) {
  .markdown :deep(a::after) {
    transition: none;
  }
}
</style>
