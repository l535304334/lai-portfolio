<script setup lang="ts">
import { computed } from 'vue'
import { Github, Mail, ArrowUpRight } from 'lucide-vue-next'
import { useScrollReveal } from '@/composables/useScrollReveal'
import type { ContactInfo } from '@/types/contact'

const props = defineProps<{
  contact: ContactInfo
}>()

const githubHandle = computed(() =>
  props.contact.github.replace(/^https?:\/\/github\.com\//, ''),
)

// Phase 1: Scroll Reveal — contact main + methods
const { target: contactMain } = useScrollReveal()
const { target: contactMethods } = useScrollReveal()
</script>

<template>
  <section class="contact" aria-labelledby="contact-title">
    <div class="container">
      <div class="contact__grid">
        <div ref="contactMain" class="contact__main" data-reveal-direction="up">
          <p class="contact__eyebrow mono">// 03 · 联系方式</p>
          <h2 id="contact-title" class="contact__title">赖睿轩</h2>
          <p class="contact__lead">软件工程学生</p>
          <p class="contact__signature mono">后端 · 分布式 · 工程实践</p>
        </div>

        <dl ref="contactMethods" class="contact__methods" data-reveal-direction="up">
          <div class="contact__method">
            <dt class="contact__method-key mono">
              <Mail :size="14" :stroke-width="1.75" aria-hidden="true" />
              Email
            </dt>
            <dd class="contact__method-value">
              <a :href="`mailto:${contact.email}`" class="contact__link link-underline">
                {{ contact.email }}
              </a>
            </dd>
          </div>

          <div class="contact__method">
            <dt class="contact__method-key mono">
              <Github :size="14" :stroke-width="1.75" aria-hidden="true" />
              GitHub
            </dt>
            <dd class="contact__method-value">
              <a
                :href="contact.github"
                target="_blank"
                rel="noopener noreferrer"
                class="contact__link link-underline"
              >
                {{ githubHandle }}
                <ArrowUpRight :size="12" :stroke-width="2" aria-hidden="true" />
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* ContactSection — Editorial Engineering
 * 左：身份信息排版层级；右：联系方式静态卡。无玻璃 / 无辉光 */
.contact {
  padding: var(--space-20) 0;
}

.contact__grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-10);
  align-items: start;
}

.contact__eyebrow {
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  margin-bottom: var(--space-3);
  font-weight: var(--font-weight-medium);
}

.contact__title {
  font-size: var(--text-3xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-display);
  margin-bottom: var(--space-2);
  line-height: var(--leading-heading);
}

.contact__lead {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  max-width: 28rem;
  letter-spacing: var(--tracking-body);
}

/* 定位签名 — editorial 三关键词，与 Footer about-role 呼应但更精炼 */
.contact__signature {
  margin-top: var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-accent);
  letter-spacing: var(--tracking-mono);
}

/* Contact methods — 静态 surface 卡 */
.contact__methods {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.contact__method {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.contact__method-key {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
  font-weight: var(--font-weight-medium);
}

.contact__method-value {
  font-size: var(--text-base);
}

.contact__link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-family: var(--font-mono);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-medium);
  letter-spacing: var(--tracking-mono);
  transition: color var(--transition-fast) var(--ease-in-out);
}

.contact__link:hover {
  color: var(--color-accent);
}

@media (min-width: 768px) {
  .contact__grid {
    grid-template-columns: 1.2fr 1fr;
    gap: var(--space-16);
  }

  .contact__title {
    font-size: var(--text-4xl);
  }
}
</style>
