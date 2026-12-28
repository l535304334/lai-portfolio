<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onUnmounted, ref, watch } from 'vue'
import { Check, ChevronDown, Copy } from 'lucide-vue-next'
import { personal } from 'virtual:personal-content'
import LogoMark from '@/components/common/LogoMark.vue'
import { useSound } from '@/composables/useSound'
import {
  ABOUT_TIMELINE,
  ABOUT_TIMELINE_NOTE,
  ABOUT_VALUE_LINKS,
  ABOUT_VALUES_FALLBACK,
  type AboutCommit,
} from '@/data/about-timeline'
import { SELF_PROMO_TEXT } from '@/data/self-promo'

const { playSound } = useSound()

/* ---------- 联系卡：防抖复制 + Toast + copy 音 ---------- */
const EMAIL = '535304334@qq.com'
const COPIED_HOLD_MS = 2400
const COPY_DEBOUNCE_MS = 400

type CopyTarget = 'email' | 'promo'

const copied = ref<CopyTarget | null>(null)
const copyNotice = ref('')
const fallback = ref<{ label: string; text: string } | null>(null)
const fallbackField = ref<HTMLTextAreaElement | null>(null)
const fallbackDialogRef = ref<HTMLElement | null>(null)
let lastFocusedEl: HTMLElement | null = null
let previousBodyOverflow = ''
let copiedTimer: ReturnType<typeof setTimeout> | undefined
let noticeTimer: ReturnType<typeof setTimeout> | undefined
let lastCopyAt = 0

function clearCopiedTimer() {
  if (copiedTimer) {
    clearTimeout(copiedTimer)
    copiedTimer = undefined
  }
}

function clearNoticeTimer() {
  if (noticeTimer) {
    clearTimeout(noticeTimer)
    noticeTimer = undefined
  }
}

onBeforeUnmount(() => {
  clearCopiedTimer()
  clearNoticeTimer()
})

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* 权限或非安全上下文：降级到 execCommand */
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '-9999px'
    textarea.style.left = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

function scheduleReset() {
  clearCopiedTimer()
  clearNoticeTimer()
  copiedTimer = setTimeout(() => {
    copied.value = null
    copiedTimer = undefined
  }, COPIED_HOLD_MS)
  noticeTimer = setTimeout(() => {
    copyNotice.value = ''
    noticeTimer = undefined
  }, COPIED_HOLD_MS)
}

function openFallback(label: string, text: string) {
  if (!fallback.value) {
    lastFocusedEl =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
  }
  fallback.value = { label, text }
  copied.value = null
  copyNotice.value = '剪贴板不可用，已打开手动复制面板'
  clearCopiedTimer()
  clearNoticeTimer()
  noticeTimer = setTimeout(() => {
    copyNotice.value = ''
    noticeTimer = undefined
  }, COPIED_HOLD_MS)
  void nextTick(() => {
    fallbackField.value?.focus()
    fallbackField.value?.select()
  })
}

function closeFallback() {
  fallback.value = null
  fallbackField.value = null
}

function fallbackFocusables(): HTMLElement[] {
  const root = fallbackDialogRef.value
  if (!root) return []
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
}

function onFallbackKeydown(event: KeyboardEvent) {
  if (!fallback.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeFallback()
    return
  }
  if (event.key !== 'Tab') return
  const focusables = fallbackFocusables()
  if (!focusables.length) return
  event.preventDefault()
  const current =
    document.activeElement instanceof HTMLElement ? focusables.indexOf(document.activeElement) : -1
  const step = event.shiftKey ? -1 : 1
  const nextIndex = (current + step + focusables.length) % focusables.length
  focusables[nextIndex]?.focus()
}

watch(
  () => fallback.value !== null,
  async (open) => {
    if (open) {
      window.addEventListener('keydown', onFallbackKeydown, true)
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      await nextTick()
      fallbackField.value?.focus()
      fallbackField.value?.select()
    } else {
      window.removeEventListener('keydown', onFallbackKeydown, true)
      document.body.style.overflow = previousBodyOverflow
      previousBodyOverflow = ''
      await nextTick()
      const target = lastFocusedEl
      lastFocusedEl = null
      if (target?.isConnected) target.focus()
    }
  },
)

onUnmounted(() => {
  window.removeEventListener('keydown', onFallbackKeydown, true)
  if (fallback.value) {
    document.body.style.overflow = previousBodyOverflow
    previousBodyOverflow = ''
  }
  lastFocusedEl = null
})

function selectFallback() {
  fallbackField.value?.focus()
  fallbackField.value?.select()
}

async function copyText(target: CopyTarget, text: string, fallbackLabel: string, notice: string) {
  const now = Date.now()
  if (now - lastCopyAt < COPY_DEBOUNCE_MS) return
  lastCopyAt = now
  const ok = await writeClipboard(text)
  if (!ok) {
    openFallback(fallbackLabel, text)
    return
  }
  copied.value = target
  copyNotice.value = notice
  playSound('copy')
  scheduleReset()
}

function copyEmail() {
  return copyText('email', EMAIL, '邮箱', '邮箱已复制，可直接粘贴')
}

function copyPromo() {
  return copyText('promo', SELF_PROMO_TEXT, '60 字自荐', '60 字自荐已复制，可直接粘贴')
}

/* ---------- 时间轴：默认展开最新 1 条；单条手风琴 + 全部展开 / 仅看最新 + 键盘 ---------- */
const timelineRef = ref<HTMLOListElement | null>(null)
const initialHash = ABOUT_TIMELINE[0]?.hash ?? null
const openHashes = ref<string[]>(initialHash ? [initialHash] : [])

const allOpen = computed(() => ABOUT_TIMELINE.every((item) => openHashes.value.includes(item.hash)))

function toggleCommit(item: AboutCommit) {
  if (allOpen.value) {
    openHashes.value = [item.hash]
  } else {
    openHashes.value = openHashes.value.includes(item.hash)
      ? openHashes.value.filter((hash) => hash !== item.hash)
      : [item.hash]
  }
  playSound('tick')
}

function toggleAll() {
  openHashes.value = allOpen.value
    ? initialHash
      ? [initialHash]
      : []
    : ABOUT_TIMELINE.map((item) => item.hash)
  playSound('tick')
}

function focusNode(index: number) {
  const nodes = timelineRef.value?.querySelectorAll<HTMLButtonElement>('button.timeline__node')
  nodes?.[index]?.focus()
}

function onNodeKeydown(event: KeyboardEvent, index: number) {
  let next: number | null = null
  if (event.key === 'ArrowDown') next = (index + 1) % ABOUT_TIMELINE.length
  else if (event.key === 'ArrowUp') next = (index - 1 + ABOUT_TIMELINE.length) % ABOUT_TIMELINE.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = ABOUT_TIMELINE.length - 1
  if (next === null) return
  event.preventDefault()
  focusNode(next)
}

function isOpen(hash: string) {
  return openHashes.value.includes(hash)
}

/* ---------- 信条：about.md values 为主，schema 缺失时用兜底 ---------- */
const values = computed(() => {
  const fromMd = personal?.values
  return fromMd && fromMd.length > 0 ? fromMd : ABOUT_VALUES_FALLBACK
})

const valuesWithSource = computed(() =>
  values.value.map((value) => ({
    ...value,
    source: ABOUT_VALUE_LINKS[value.num] ?? null,
  })),
)
</script>

<template>
  <div v-if="personal" class="about container container--article" data-about>
    <!-- 顶部身份 + 眉标 / 标题 / 一行副标 / 4 枚胶囊（复读正文已删除） -->
    <div class="about__head">
      <div class="about__brand">
        <LogoMark />
        <span class="about__brand-name">赖睿轩</span>
      </div>
      <p class="about__eyebrow mono">EVOLUTION</p>
      <h1 class="about__title">工程演进与原则</h1>
      <p v-if="personal.subtitle" class="about__sub">{{ personal.subtitle }}</p>
      <ul v-if="personal.facts?.length" class="about__facts" data-about-pills aria-label="基本信息">
        <li v-for="fact in personal.facts" :key="fact.label" class="about__fact">
          {{ fact.value }}
        </li>
      </ul>
    </div>

    <!-- 01 · 单行 Git Diff 跃迁清单 -->
    <section class="about__section" aria-labelledby="timeline-title">
      <div class="about__sec-head">
        <div class="about__sec-row">
          <div class="about__sec-titles">
            <p class="about__eyebrow mono">01 / GIT LOG --GRAPH</p>
            <h2 id="timeline-title" class="about__sec-title">项目跃迁时间轴</h2>
          </div>
          <div class="timeline__controls">
            <button
              type="button"
              class="timeline__control"
              :class="{ 'is-active': allOpen }"
              :aria-expanded="allOpen"
              aria-controls="timeline-list"
              data-timeline-toggle
              @click="toggleAll"
            >
              {{ allOpen ? '仅看最新' : '全部展开' }}
            </button>
          </div>
        </div>
      </div>

      <ol
        id="timeline-list"
        ref="timelineRef"
        class="timeline"
        data-timeline
        aria-label="项目跃迁时间轴"
      >
        <li
          v-for="(item, index) in ABOUT_TIMELINE"
          :key="item.hash"
          class="timeline__item"
          :class="{ 'is-open': isOpen(item.hash) }"
          :data-commit="item.hash"
        >
          <button
            :id="`commit-toggle-${item.hash}`"
            type="button"
            class="timeline__node"
            :data-commit="item.hash"
            :aria-expanded="isOpen(item.hash)"
            :aria-controls="`commit-panel-${item.hash}`"
            @click="toggleCommit(item)"
            @keydown="onNodeKeydown($event, index)"
          >
            <span class="timeline__hash mono">commit {{ item.hash }}</span>
            <span class="timeline__date mono">{{ item.date }}</span>
            <span class="timeline__project">{{ item.project }}</span>
            <span class="timeline__period mono">{{ item.period }}</span>
            <ChevronDown :size="16" class="timeline__chev" aria-hidden="true" />
          </button>

          <div
            :id="`commit-panel-${item.hash}`"
            class="timeline__panel"
            :class="{ 'is-open': isOpen(item.hash) }"
            role="region"
            :aria-labelledby="`commit-toggle-${item.hash}`"
            :aria-hidden="isOpen(item.hash) ? undefined : 'true'"
          >
            <div class="timeline__panel-inner">
              <div class="timeline__content">
                <p class="commit__hunk mono" aria-hidden="true">@@ 瓶颈 → 关键跃迁 @@</p>
                <div class="commit__grid">
                  <div class="commit__block commit__block--bottleneck">
                    <span class="commit__mark mono" aria-hidden="true">-</span>
                    <h3 class="commit__label">瓶颈</h3>
                    <p class="commit__text">{{ item.bottleneck }}</p>
                  </div>
                  <div class="commit__block commit__block--leap">
                    <span class="commit__mark mono" aria-hidden="true">+</span>
                    <h3 class="commit__label">跃迁</h3>
                    <p class="commit__text">{{ item.leap }}</p>
                  </div>
                </div>

                <div class="commit__actions">
                  <RouterLink
                    :to="`/projects/${item.slug}`"
                    class="btn btn--primary commit__btn"
                    :tabindex="isOpen(item.hash) ? undefined : -1"
                  >
                    打开案卷 →
                  </RouterLink>
                  <a
                    :href="item.repo"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="btn btn--secondary commit__btn"
                    :tabindex="isOpen(item.hash) ? undefined : -1"
                  >
                    源码 ↗
                  </a>
                  <RouterLink
                    :to="{ path: '/', query: { demo: item.demo } }"
                    class="btn btn--secondary commit__btn"
                    :tabindex="isOpen(item.hash) ? undefined : -1"
                  >
                    去演练 ↻
                  </RouterLink>
                </div>
              </div>
            </div>
          </div>
        </li>
      </ol>

      <p class="about__note mono">{{ ABOUT_TIMELINE_NOTE }}</p>
    </section>

    <!-- 02 · 三条信条 -->
    <section class="about__section" aria-labelledby="values-title">
      <div class="about__sec-head">
        <p class="about__eyebrow mono">02 / PRINCIPLES</p>
        <h2 id="values-title" class="about__sec-title">三条工程信条</h2>
      </div>

      <div class="values" data-about-values>
        <article
          v-for="value in valuesWithSource"
          :key="`${value.num}-${value.title}`"
          class="value-card surface-card"
        >
          <div class="value-card__head">
            <span class="value-card__num mono" aria-hidden="true">{{ value.num }}</span>
            <h3 class="value-card__title">{{ value.title }}</h3>
          </div>
          <p class="value-card__desc">{{ value.description }}</p>
          <RouterLink v-if="value.source" :to="value.source.to" class="value-card__source">
            <span class="value-card__source-ctx">{{ value.source.label }}</span>
            <span class="value-card__source-label">真实出处 →</span>
          </RouterLink>
        </article>
      </div>
    </section>

    <!-- 03 · 联系卡：60 字自荐露出 + 单行 3 入口 -->
    <section
      id="contact"
      class="about__contact surface-card"
      data-contact-card
      aria-labelledby="contact-title"
    >
      <div class="contact__lead">
        <p class="about__eyebrow mono">03 / CONTACT</p>
        <h2 id="contact-title" class="contact__title">有合适的春招机会，或想聊聊项目？</h2>
      </div>

      <p class="contact__promo-text" data-contact-promo>{{ SELF_PROMO_TEXT }}</p>

      <div class="contact__actions">
        <button
          type="button"
          class="btn btn--primary contact__copy"
          :class="{ 'is-copied': copied === 'email' }"
          :aria-label="copied === 'email' ? '邮箱已复制' : '复制邮箱 535304334@qq.com'"
          @click="copyEmail"
        >
          <Check v-if="copied === 'email'" :size="15" :stroke-width="2.4" aria-hidden="true" />
          <Copy v-else :size="15" :stroke-width="2" aria-hidden="true" />
          {{ copied === 'email' ? '已复制' : '复制邮箱' }}
        </button>
        <button
          type="button"
          class="btn btn--secondary contact__promo"
          :class="{ 'is-copied': copied === 'promo' }"
          :aria-label="copied === 'promo' ? '自荐已复制' : '复制 60 字自荐'"
          @click="copyPromo"
        >
          <Check v-if="copied === 'promo'" :size="15" :stroke-width="2.4" aria-hidden="true" />
          <Copy v-else :size="15" :stroke-width="2" aria-hidden="true" />
          {{ copied === 'promo' ? '已复制' : '复制 60 字自荐' }}
        </button>
        <RouterLink to="/resume" class="btn btn--secondary contact__resume">
          在线简历 →
        </RouterLink>
      </div>

      <p class="contact__toast" :class="{ 'is-visible': copyNotice }" role="status" aria-live="polite">
        <template v-if="copyNotice">
          <Check :size="14" :stroke-width="2.4" aria-hidden="true" />
          <span>{{ copyNotice }}</span>
        </template>
      </p>
    </section>

    <!-- 剪贴板降级面板 -->
    <div
      v-if="fallback"
      ref="fallbackDialogRef"
      class="copy-fallback"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-fallback-title"
      @click.self="closeFallback"
      @keydown.esc="closeFallback"
    >
      <div class="copy-fallback__card">
        <p id="about-fallback-title" class="copy-fallback__title">手动复制{{ fallback.label }}</p>
        <p class="copy-fallback__hint">当前浏览器不允许直接写入剪贴板，请全选后按 Ctrl / Cmd + C。</p>
        <textarea
          ref="fallbackField"
          class="copy-fallback__text mono"
          readonly
          rows="5"
          :value="fallback.text"
          aria-label="待复制文本"
        />
        <div class="copy-fallback__actions">
          <button type="button" class="btn btn--primary" @click="selectFallback">全选文本</button>
          <button type="button" class="btn btn--secondary" @click="closeFallback">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.about {
  padding-bottom: var(--space-12);
}

/* ---------- 顶部身份 + 胶囊 ---------- */
.about__head {
  padding: var(--space-4) 0 0;
}

.about__brand {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  margin-bottom: var(--space-4);
}

.about__brand-name {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: 0.01em;
}

.about__eyebrow {
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-accent);
  margin: 0 0 var(--space-2);
}

.about__title {
  margin: 0 0 var(--space-2);
  font-size: clamp(28px, 4vw, 38px);
  font-weight: var(--font-weight-semibold);
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--color-text-primary);
}

.about__sub {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  line-height: 1.6;
  color: var(--color-text-secondary);
}

.about__facts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.about__fact {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background-color: var(--color-card);
  font-size: 12.5px;
  line-height: 1.4;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

/* ---------- 章节头 ---------- */
.about__section {
  margin-top: var(--space-8);
}

.about__sec-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.about__sec-titles {
  min-width: 0;
}

.about__sec-title {
  margin: 0;
  font-size: clamp(20px, 2.4vw, 24px);
  font-weight: var(--font-weight-semibold);
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--color-text-primary);
}

/* ---------- 时间轴：单行 Diff ---------- */
.timeline__controls {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.timeline__control {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  font-size: 12px;
  font-weight: var(--font-weight-medium);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-fast) var(--ease-in-out),
    border-color var(--transition-fast) var(--ease-in-out),
    color var(--transition-fast) var(--ease-in-out);
}

.timeline__control:hover {
  border-color: var(--color-ink);
  color: var(--color-text-primary);
}

.timeline__control.is-active {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
}

.timeline__control:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.timeline {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: var(--space-3) 0 0;
  padding: 0;
}

.timeline__item {
  min-width: 0;
}

.timeline__node {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 12px;
  width: 100%;
  padding: 10px 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-card);
  color: var(--color-text-primary);
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    background-color var(--transition-fast) var(--ease-in-out);
}

.timeline__node:hover {
  border-color: var(--color-border-strong);
  background-color: var(--color-surface);
}

.timeline__node:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.timeline__node[aria-expanded='true'] {
  border-color: var(--color-border-strong);
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  background-color: var(--color-card);
}

.timeline__hash {
  font-size: 12px;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.timeline__date {
  font-size: 12px;
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  white-space: nowrap;
}

.timeline__project {
  flex: 1 1 auto;
  min-width: 0;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.timeline__period {
  font-size: 11px;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.timeline__chev {
  flex-shrink: 0;
  margin-left: auto;
  color: var(--color-text-muted);
  transition: transform var(--transition-fast) var(--ease-in-out);
}

.timeline__node[aria-expanded='true'] .timeline__chev {
  transform: rotate(180deg);
}

.timeline__panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--transition-base, 240ms) var(--ease-in-out);
}

.timeline__panel.is-open {
  grid-template-rows: 1fr;
}

.timeline__panel-inner {
  min-height: 0;
  overflow: hidden;
}

.timeline__content {
  padding: 10px 14px 12px;
  border: 1px solid var(--color-border-strong);
  border-top: none;
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  background-color: var(--color-bg);
}

.commit__hunk {
  margin: 0 0 8px;
  font-size: 11px;
  letter-spacing: 0.02em;
  color: var(--color-text-muted);
}

.commit__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
}

.commit__block {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
}

.commit__block--bottleneck {
  background-color: var(--color-danger-bg);
  border-color: var(--color-danger-border);
}

.commit__block--leap {
  background-color: var(--color-accent-subtle);
  border-color: var(--color-accent-border);
}

.commit__mark {
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.5;
}

.commit__block--bottleneck .commit__mark {
  color: var(--color-danger);
}

.commit__block--leap .commit__mark {
  color: var(--color-accent);
}

.commit__label {
  flex-shrink: 0;
  margin: 0;
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
}

.commit__text {
  min-width: 0;
  margin: 0;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.commit__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.commit__btn {
  height: 30px;
  padding: 0 10px;
  font-size: 12px;
}

.about__note {
  margin: var(--space-3) 0 0;
  font-size: 11px;
  line-height: 1.6;
  color: var(--color-text-muted);
}

/* ---------- 三条信条 ---------- */
.values {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: var(--space-3);
}

.value-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 14px 16px;
}

.value-card__head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.value-card__num {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--color-accent);
  letter-spacing: 0.04em;
}

.value-card__title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  line-height: 1.35;
  color: var(--color-text-primary);
}

.value-card__desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.value-card__source {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.5;
  text-decoration: none;
  color: var(--color-accent);
}

.value-card__source-ctx {
  color: var(--color-text-muted);
}

.value-card__source-label {
  border-bottom: 1px dashed var(--color-accent-border);
  transition: border-color var(--transition-fast) var(--ease-in-out);
}

.value-card__source:hover .value-card__source-label {
  border-bottom-style: solid;
  border-bottom-color: var(--color-accent);
}

.value-card__source:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
  border-radius: 2px;
}

/* ---------- 联系卡 ---------- */
.about__contact {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: var(--space-8);
  padding: 20px 22px;
}

.contact__title {
  margin: 0;
  font-size: clamp(20px, 2.6vw, 25px);
  font-weight: var(--font-weight-semibold);
  line-height: 1.3;
  letter-spacing: -0.01em;
  color: var(--color-text-primary);
}

.contact__promo-text {
  margin: 0;
  padding: 8px 12px;
  border-left: 2px solid var(--color-accent);
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
  background-color: var(--color-bg);
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.contact__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.contact__copy.is-copied {
  background-color: var(--color-accent);
  border-color: var(--color-accent);
  color: var(--color-accent-contrast);
}

.contact__promo.is-copied {
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
}

.contact__resume:focus-visible,
.contact__copy:focus-visible,
.contact__promo:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.contact__toast {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 18px;
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--color-accent);
}

/* ---------- 剪贴板降级面板 ---------- */
.copy-fallback {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  background-color: rgba(19, 19, 17, 0.52);
}

.copy-fallback__card {
  width: min(100%, 520px);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background-color: var(--color-card);
  box-shadow: 0 18px 48px rgba(19, 19, 17, 0.28);
}

.copy-fallback__title {
  margin: 0;
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.copy-fallback__hint {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.7;
  color: var(--color-text-secondary);
}

.copy-fallback__text {
  width: 100%;
  box-sizing: border-box;
  resize: vertical;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-bg);
  color: var(--color-text-primary);
  font-size: var(--text-xs);
  line-height: 1.7;
}

.copy-fallback__actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: var(--space-2);
}

/* ---------- 响应式 ---------- */
@media (max-width: 860px) {
  .values {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 700px) {
  .commit__grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .about__head {
    padding-top: var(--space-2);
  }

  .about__section {
    margin-top: var(--space-8);
  }

  .about__contact {
    padding: 18px 16px;
  }

  .timeline__node {
    padding: 10px 12px;
    gap: 3px 10px;
  }

  .timeline__content {
    padding: 10px 12px 12px;
  }

  .contact__actions .btn {
    flex: 1 1 auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .timeline__panel,
  .timeline__chev,
  .timeline__node,
  .timeline__control,
  .value-card__source-label {
    transition: none;
  }
}

@media print {
  .about {
    padding-bottom: 0 !important;
  }

  .about__contact,
  .value-card,
  .timeline__item {
    break-inside: avoid;
  }

  .about__contact {
    padding: 0 !important;
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    box-shadow: none !important;
  }

  .timeline__controls,
  .contact__actions,
  .contact__toast,
  .copy-fallback,
  .value-card__source,
  .timeline__chev {
    display: none !important;
  }

  .timeline__panel {
    grid-template-rows: 1fr !important;
  }

  .timeline__panel-inner {
    overflow: visible !important;
  }

  .timeline__node,
  .timeline__content,
  .commit__block,
  .value-card {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    color: #222222 !important;
    box-shadow: none !important;
  }

  .timeline__node[aria-expanded='true'] {
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }

  .commit__label,
  .commit__text,
  .commit__hunk,
  .commit__mark,
  .commit__block--bottleneck .commit__mark,
  .commit__block--leap .commit__mark,
  .value-card__title,
  .value-card__num,
  .value-card__desc,
  .about__sub,
  .about__fact,
  .contact__title,
  .contact__promo-text {
    color: #222222 !important;
  }
}
</style>
