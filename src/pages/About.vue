<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { ArrowUpRight, Check, ChevronDown, Copy } from 'lucide-vue-next'
import { personal } from 'virtual:personal-content'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
import { useSound } from '@/composables/useSound'
import {
  ABOUT_TIMELINE,
  ABOUT_TIMELINE_NOTE,
  ABOUT_VALUES_FALLBACK,
  type AboutCommit,
} from '@/data/about-timeline'

const { playSound } = useSound()

/* ---------- 联系卡：防抖复制 + Toast + copy 音 ---------- */
const EMAIL = '535304334@qq.com'
const GITHUB = 'https://github.com/l535304334'
const COPIED_HOLD_MS = 2400
const COPY_DEBOUNCE_MS = 400

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined
let lastCopyAt = 0

function clearCopiedTimer() {
  if (copiedTimer) {
    clearTimeout(copiedTimer)
    copiedTimer = undefined
  }
}

onBeforeUnmount(clearCopiedTimer)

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

async function copyEmail() {
  const now = Date.now()
  if (now - lastCopyAt < COPY_DEBOUNCE_MS) return
  lastCopyAt = now
  const ok = await writeClipboard(EMAIL)
  if (!ok) return
  copied.value = true
  playSound('copy')
  clearCopiedTimer()
  copiedTimer = setTimeout(() => {
    copied.value = false
    copiedTimer = undefined
  }, COPIED_HOLD_MS)
}

/* ---------- 时间轴：单项展开手风琴 + 键盘 ---------- */
const timelineRef = ref<HTMLOListElement | null>(null)
const openHash = ref<string | null>(ABOUT_TIMELINE[0]?.hash ?? null)

function toggleCommit(item: AboutCommit) {
  const next = openHash.value === item.hash ? null : item.hash
  if (next !== openHash.value) {
    openHash.value = next
    playSound('tick')
  }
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
  return openHash.value === hash
}

/* ---------- 信条：about.md values 为主，schema 缺失时用兜底 ---------- */
const values = computed(() => {
  const fromMd = personal?.values
  return fromMd && fromMd.length > 0 ? fromMd : ABOUT_VALUES_FALLBACK
})
</script>

<template>
  <div v-if="personal" class="about container container--article">
    <!-- 顶部自述 -->
    <header class="about__head">
      <p class="about__eyebrow mono">ABOUT / EVIDENCE OVER ADJECTIVES</p>
      <h1 class="about__title">{{ personal.title }}</h1>
      <p v-if="personal.subtitle" class="about__sub">{{ personal.subtitle }}</p>

      <ul v-if="personal.facts?.length" class="about__facts" aria-label="基本信息">
        <li v-for="fact in personal.facts" :key="fact.label" class="about__fact">
          <span class="about__fact-label mono">{{ fact.label }}</span>
          <span class="about__fact-value">{{ fact.value }}</span>
        </li>
      </ul>

      <div v-if="personal.html" class="about__intro">
        <MarkdownContent :html="personal.html" />
      </div>
    </header>

    <!-- 01 · git log --graph 风格时间轴 -->
    <section class="about__section" aria-labelledby="timeline-title">
      <div class="about__sec-head">
        <p class="about__eyebrow mono">01 / GIT LOG --GRAPH</p>
        <h2 id="timeline-title" class="about__sec-title">项目跃迁时间轴</h2>
        <p class="about__sec-sub">
          倒序回看四个项目：每个节点记下当时卡住的地方（瓶颈）与真正起作用的机制（关键跃迁）。
          点击 commit 展开详情；↑ ↓ Home End 移动，Enter / Space 展开或收起。
        </p>
      </div>

      <ol ref="timelineRef" class="timeline" aria-label="项目跃迁时间轴">
        <li
          v-for="(item, index) in ABOUT_TIMELINE"
          :key="item.hash"
          class="timeline__item"
          :class="{ 'is-open': isOpen(item.hash) }"
          :data-commit="item.hash"
        >
          <span class="timeline__rail" aria-hidden="true">
            <span class="timeline__dot"></span>
          </span>

          <div class="timeline__body">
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
              <span class="timeline__line">
                <span class="timeline__hash mono">commit {{ item.hash }}</span>
                <span class="timeline__sep" aria-hidden="true">·</span>
                <span class="timeline__date mono">{{ item.date }}</span>
                <span class="timeline__sep" aria-hidden="true">·</span>
                <span class="timeline__project">{{ item.project }}</span>
              </span>
              <span class="timeline__meta">
                <span class="timeline__period mono">{{ item.period }}</span>
                <ChevronDown
                  class="timeline__chev"
                  :class="{ 'is-open': isOpen(item.hash) }"
                  :size="15"
                  :stroke-width="2"
                  aria-hidden="true"
                />
              </span>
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
                  <div class="commit__grid">
                    <div class="commit__block">
                      <h3 class="commit__label">
                        <span class="commit__mark mono" aria-hidden="true">!?</span>
                        瓶颈
                      </h3>
                      <p class="commit__text">{{ item.bottleneck }}</p>
                    </div>
                    <div class="commit__block commit__block--leap">
                      <h3 class="commit__label">
                        <span class="commit__mark mono" aria-hidden="true">++</span>
                        关键跃迁
                      </h3>
                      <p class="commit__text">{{ item.leap }}</p>
                    </div>
                  </div>

                  <div class="commit__actions">
                    <RouterLink
                      :to="`/projects/${item.slug}`"
                      class="btn btn--primary commit__btn"
                      :tabindex="isOpen(item.hash) ? undefined : -1"
                    >
                      查看项目详情
                      <span aria-hidden="true">→</span>
                    </RouterLink>
                    <a
                      :href="item.repo"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn btn--secondary commit__btn"
                      :tabindex="isOpen(item.hash) ? undefined : -1"
                    >
                      仓库
                      <ArrowUpRight :size="14" :stroke-width="2" aria-hidden="true" />
                    </a>
                  </div>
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
        <p class="about__sec-sub">它们决定了上面每个项目的取舍顺序：先划边界，再算清楚，最后拿证据说话。</p>
      </div>

      <div class="values">
        <article v-for="value in values" :key="`${value.num}-${value.title}`" class="value-card surface-card">
          <span class="value-card__num mono" aria-hidden="true">{{ value.num }}</span>
          <h3 class="value-card__title">{{ value.title }}</h3>
          <p class="value-card__desc">{{ value.description }}</p>
        </article>
      </div>
    </section>

    <!-- 03 · 联系卡 -->
    <section id="contact" class="about__contact surface-card" aria-labelledby="contact-title">
      <div class="contact__lead">
        <p class="about__eyebrow mono">03 / CONTACT</p>
        <h2 id="contact-title" class="contact__title">有合适的春招机会，或想聊聊项目？</h2>
        <p class="contact__text">
          邮箱点击即可复制，也可以用邮件客户端直接写信；更多提交记录与源码在 GitHub，简历支持
          Java 后端 / 全栈 · AI 两种视角与打印导出。
        </p>

        <div class="contact__actions">
          <button
            type="button"
            class="btn btn--primary contact__copy"
            :class="{ 'is-copied': copied }"
            :aria-label="copied ? '邮箱已复制' : '复制邮箱 535304334@qq.com'"
            @click="copyEmail"
          >
            <Check v-if="copied" :size="15" :stroke-width="2.4" aria-hidden="true" />
            <Copy v-else :size="15" :stroke-width="2" aria-hidden="true" />
            {{ copied ? '已复制邮箱' : '复制邮箱' }}
          </button>
          <a :href="`mailto:${EMAIL}`" class="contact__mail mono plain-link">{{ EMAIL }}</a>
          <a
            :href="GITHUB"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--secondary contact__btn"
          >
            GitHub
            <ArrowUpRight :size="14" :stroke-width="2" aria-hidden="true" />
          </a>
          <RouterLink to="/resume" class="btn btn--secondary contact__btn">查看简历</RouterLink>
        </div>

        <p class="contact__toast" :class="{ 'is-visible': copied }" role="status" aria-live="polite">
          <template v-if="copied">
            <Check :size="14" :stroke-width="2.4" aria-hidden="true" />
            <span>已复制邮箱 · {{ EMAIL }}</span>
          </template>
        </p>
      </div>

      <dl class="contact__list">
        <div class="contact__row">
          <dt class="mono">邮箱</dt>
          <dd><a :href="`mailto:${EMAIL}`" class="contact__link plain-link">{{ EMAIL }}</a></dd>
        </div>
        <div class="contact__row">
          <dt class="mono">GitHub</dt>
          <dd>
            <a :href="GITHUB" target="_blank" rel="noopener noreferrer" class="contact__link plain-link">
              github.com/l535304334
            </a>
          </dd>
        </div>
        <div class="contact__row">
          <dt class="mono">简历</dt>
          <dd><RouterLink to="/resume" class="contact__link plain-link">/resume · 在线简历 / 打印 PDF</RouterLink></dd>
        </div>
        <div class="contact__row">
          <dt class="mono">状态</dt>
          <dd>2027 届春招 · 意向 Java 后端 / 全栈 / AI 应用</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.about {
  padding-bottom: var(--space-12);
}

/* ---------- 顶部自述 ---------- */
.about__head {
  padding: var(--space-4) 0 0;
}

.about__eyebrow {
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-accent);
  margin: 0 0 var(--space-3);
}

.about__title {
  margin: 0 0 var(--space-3);
  font-size: clamp(2rem, 4.4vw, var(--text-2xl));
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.02em;
  line-height: 1.15;
  color: var(--color-text-primary);
}

.about__sub {
  margin: 0 0 var(--space-5);
  max-width: 64ch;
  font-size: var(--text-base);
  line-height: var(--leading-prose);
  color: var(--color-text-secondary);
}

.about__facts {
  list-style: none;
  margin: 0 0 var(--space-6);
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.about__fact {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  padding: 5px 10px;
  border-radius: 9999px;
  border: 1px solid var(--color-border);
  background-color: var(--color-card);
  font-size: var(--text-xs);
  line-height: 1.45;
  color: var(--color-text-secondary);
}

.about__fact-label {
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--color-accent);
}

.about__fact-value {
  overflow-wrap: anywhere;
}

.about__intro {
  padding: var(--space-5) var(--space-6);
  border: 1px solid var(--color-border);
  border-left: 2px solid var(--color-accent);
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
  background-color: var(--color-card);
  max-width: 72ch;
}

.about__intro :deep(p) {
  margin: 0 0 var(--space-3);
  font-size: var(--text-sm);
  line-height: var(--leading-prose);
  color: var(--color-text-secondary);
}

.about__intro :deep(p:last-child) {
  margin-bottom: 0;
}

.about__intro :deep(strong) {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.about__intro :deep(a) {
  color: var(--color-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--color-accent-border);
}

.about__intro :deep(a:hover) {
  color: var(--color-accent-hover);
}

/* ---------- 区块标题 ---------- */
.about__section {
  margin-top: var(--space-10);
}

.about__sec-head {
  margin-bottom: var(--space-5);
}

.about__sec-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.01em;
  line-height: 1.3;
  color: var(--color-text-primary);
}

.about__sec-sub {
  margin: 0;
  max-width: 72ch;
  font-size: var(--text-sm);
  line-height: var(--leading-prose);
  color: var(--color-text-secondary);
}

/* ---------- 时间轴 ---------- */
.timeline {
  list-style: none;
  margin: 0;
  padding: 0;
}

.timeline__item {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  column-gap: var(--space-4);
  position: relative;
  padding-bottom: var(--space-4);
}

.timeline__item:last-child {
  padding-bottom: 0;
}

.timeline__rail {
  position: relative;
  display: block;
}

.timeline__rail::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 18px;
  bottom: -18px;
  width: 1px;
  transform: translateX(-50%);
  background-color: var(--color-border-strong);
}

.timeline__item:last-child .timeline__rail::before {
  display: none;
}

.timeline__dot {
  position: absolute;
  left: 50%;
  top: 17px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  transform: translateX(-50%);
  background-color: var(--color-bg);
  border: 2px solid var(--color-accent);
  box-sizing: content-box;
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}

.timeline__item.is-open .timeline__dot {
  background-color: var(--color-accent);
  box-shadow: 0 0 0 4px var(--color-accent-subtle);
}

.timeline__body {
  min-width: 0;
}

.timeline__node {
  appearance: none;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px var(--space-3);
  padding: 9px 12px;
  text-align: left;
  cursor: pointer;
  color: var(--color-text-primary);
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  border-left: 2px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease;
}

.timeline__node:hover {
  background-color: var(--color-surface-hover);
  border-left-color: var(--color-accent);
}

.timeline__node:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.timeline__node[aria-expanded='true'] {
  background-color: var(--color-card);
  border-color: var(--color-accent-border);
  border-left-color: var(--color-accent);
}

.timeline__line {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
}

.timeline__hash {
  font-size: 12px;
  letter-spacing: 0.02em;
  color: var(--color-accent);
  white-space: nowrap;
}

.timeline__sep {
  color: var(--color-text-muted);
  font-size: 11px;
}

.timeline__date {
  font-size: 12px;
  letter-spacing: 0.03em;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.timeline__project {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.4;
}

.timeline__meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.timeline__period {
  font-size: 10px;
  letter-spacing: 0.03em;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.timeline__chev {
  color: var(--color-text-muted);
  transition: transform 0.22s ease;
}

.timeline__chev.is-open {
  transform: rotate(180deg);
  color: var(--color-accent);
}

.timeline__panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.28s ease;
}

.timeline__panel.is-open {
  grid-template-rows: 1fr;
}

.timeline__panel-inner {
  overflow: hidden;
  min-height: 0;
}

.timeline__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4) 2px 4px;
}

.commit__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}

.commit__block {
  min-width: 0;
  padding: var(--space-4);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  background-color: var(--color-card);
}

.commit__block--leap {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
}

.commit__label {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0 0 6px;
  font-size: 11px;
  letter-spacing: 0.08em;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.commit__block--leap .commit__label {
  color: var(--color-accent);
}

.commit__mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  padding: 1px 5px;
  border-radius: var(--radius-xs);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  letter-spacing: 0;
}

.commit__block--leap .commit__mark {
  border-color: var(--color-accent-border);
  color: var(--color-accent);
  background-color: var(--color-card);
}

.commit__text {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.75;
  color: var(--color-text-secondary);
  overflow-wrap: break-word;
}

.commit__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.commit__btn {
  font-size: var(--text-xs);
  padding: 7px 12px;
  gap: 5px;
}

.about__note {
  margin: var(--space-4) 0 0;
  font-size: 10px;
  line-height: 1.6;
  letter-spacing: 0.01em;
  color: var(--color-text-muted);
}

/* ---------- 三条信条 ---------- */
.values {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}

.value-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-5);
  overflow: hidden;
}

.value-card__num {
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--color-accent);
}

.value-card__title {
  margin: 0;
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.4;
  letter-spacing: -0.01em;
}

.value-card__desc {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.75;
  color: var(--color-text-secondary);
  overflow-wrap: break-word;
}

/* ---------- 联系卡 ---------- */
.about__contact {
  margin-top: var(--space-10);
  padding: var(--space-6);
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
  gap: var(--space-6);
  scroll-margin-top: var(--space-16);
}

.contact__lead {
  min-width: 0;
}

.contact__title {
  margin: 0 0 var(--space-3);
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  line-height: 1.35;
  letter-spacing: -0.01em;
  color: var(--color-text-primary);
}

.contact__text {
  margin: 0 0 var(--space-4);
  max-width: 52ch;
  font-size: var(--text-sm);
  line-height: var(--leading-prose);
  color: var(--color-text-secondary);
}

.contact__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.contact__copy {
  gap: 6px;
}

.contact__copy.is-copied {
  background-color: var(--color-accent);
  color: var(--color-accent-contrast);
}

.contact__mail {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  padding: 0 4px;
  overflow-wrap: anywhere;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--color-border-strong);
}

.contact__mail:hover {
  color: var(--color-accent);
}

.contact__btn {
  gap: 5px;
  font-size: var(--text-xs);
  padding: 8px 13px;
}

.contact__toast {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 22px;
  margin: var(--space-3) 0 0;
  font-size: var(--text-xs);
  color: var(--color-accent);
  opacity: 0;
  transform: translateY(3px);
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.contact__toast.is-visible {
  opacity: 1;
  transform: none;
}

.contact__list {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
  border-left: 1px dashed var(--color-border);
  padding-left: var(--space-5);
  min-width: 0;
}

.contact__row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 9px 0;
  border-bottom: 1px dashed var(--color-border);
}

.contact__row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.contact__row:first-child {
  padding-top: 0;
}

.contact__row dt {
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-accent);
}

.contact__row dd {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.65;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.contact__link {
  color: var(--color-text-primary);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--color-border-strong);
}

.contact__link:hover {
  color: var(--color-accent);
  text-decoration-color: var(--color-accent-border);
}

/* ---------- 响应式 ---------- */
@media (max-width: 860px) {
  .about__contact {
    grid-template-columns: 1fr;
  }

  .contact__list {
    border-left: 0;
    border-top: 1px dashed var(--color-border);
    padding-left: 0;
    padding-top: var(--space-4);
  }

  .contact__row:first-child {
    padding-top: 9px;
  }
}

@media (max-width: 700px) {
  .values {
    grid-template-columns: 1fr;
  }

  .commit__grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .about__head {
    padding-top: var(--space-2);
  }

  .about__intro {
    padding: var(--space-4);
  }

  .about__section {
    margin-top: var(--space-8);
  }

  .about__contact {
    padding: var(--space-5) var(--space-4);
  }

  .contact__title {
    font-size: var(--text-lg);
  }

  .timeline__item {
    column-gap: var(--space-3);
  }

  .timeline__node {
    padding: 9px 10px;
  }

  .timeline__period {
    white-space: normal;
  }

  .about__note {
    margin-top: var(--space-3);
  }
}

@media (prefers-reduced-motion: reduce) {
  .timeline__panel,
  .timeline__chev,
  .timeline__dot,
  .timeline__node,
  .contact__toast {
    transition: none;
  }
}

@media print {
  .about {
    padding-bottom: 0 !important;
  }

  .about__contact {
    break-inside: avoid;
    padding: 0 !important;
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    box-shadow: none !important;
  }

  .contact__copy,
  .contact__toast {
    display: none !important;
  }

  .timeline__panel {
    grid-template-rows: 1fr !important;
  }

  .timeline__chev {
    display: none;
  }

  .timeline__node,
  .commit__block,
  .value-card {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    color: #222222 !important;
    box-shadow: none !important;
  }

  .timeline__item {
    break-inside: avoid;
  }

  .timeline__rail::before {
    background-color: #999999 !important;
  }

  .commit__label,
  .commit__text,
  .value-card__desc,
  .about__sub,
  .about__intro :deep(p),
  .contact__row dd {
    color: #222222 !important;
  }

  .about__intro {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
  }
}
</style>
