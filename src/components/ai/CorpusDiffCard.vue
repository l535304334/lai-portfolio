<script setup lang="ts">
import { CORPUS_PROPOSITION_EXAMPLE } from '@/data/ai-governance'

const example = CORPUS_PROPOSITION_EXAMPLE
</script>

<template>
  <div
    class="corpus surface-card"
    data-demo="fictional"
    :aria-label="`${example.title}：${example.skill}（虚构示例）`"
  >
    <div class="corpus__head">
      <p class="corpus__eyebrow mono">DEMO // FICTIONAL EXAMPLE</p>
      <p class="corpus__flow mono">旧命题 → 新反例 → 留痕修订</p>
      <p class="corpus__intro">{{ example.intro }}</p>
      <p class="corpus__disclaimer" role="note">
        <span class="corpus__disclaimer-tag mono">虚构示例</span>
        <span>{{ example.disclaimer }}</span>
      </p>
    </div>

    <ol
      class="corpus__steps"
      :aria-label="`${example.skill} 的语料命题修订三步示例（虚构）`"
    >
      <li class="corpus__step corpus__step--old" data-step="proposition">
        <div class="corpus__step-head">
          <span class="corpus__order mono">{{ example.oldClaim.order }}</span>
          <span class="corpus__step-title">{{ example.oldClaim.title }}</span>
          <span class="corpus__kicker mono">{{ example.oldClaim.kicker }}</span>
          <span class="corpus__sign corpus__sign--old mono" aria-hidden="true">−</span>
        </div>
        <p class="corpus__quote">{{ example.oldClaim.quote }}</p>
        <p class="corpus__note">{{ example.oldClaim.note }}</p>
      </li>

      <li class="corpus__step corpus__step--counter" data-step="counterexample">
        <div class="corpus__step-head">
          <span class="corpus__order mono">{{ example.counterexample.order }}</span>
          <span class="corpus__step-title">{{ example.counterexample.title }}</span>
          <span class="corpus__kicker mono">{{ example.counterexample.kicker }}</span>
          <span class="corpus__sign corpus__sign--counter mono" aria-hidden="true">!</span>
        </div>
        <p class="corpus__quote">{{ example.counterexample.quote }}</p>
        <p class="corpus__note">{{ example.counterexample.note }}</p>
      </li>

      <li class="corpus__step corpus__step--revision" data-step="revision">
        <div class="corpus__step-head">
          <span class="corpus__order mono">{{ example.revision.order }}</span>
          <span class="corpus__step-title">{{ example.revision.title }}</span>
          <span class="corpus__kicker mono">{{ example.revision.kicker }}</span>
          <span class="corpus__sign corpus__sign--revision mono" aria-hidden="true">±</span>
        </div>
        <p class="corpus__diff corpus__diff--removed">
          <span class="corpus__diff-mark mono" aria-hidden="true">−</span>
          <span>{{ example.revision.removed }}</span>
        </p>
        <p class="corpus__diff corpus__diff--added">
          <span class="corpus__diff-mark mono" aria-hidden="true">+</span>
          <span>{{ example.revision.added }}</span>
        </p>
        <p class="corpus__note">{{ example.revision.kept }}</p>
        <p class="corpus__record">{{ example.revision.record }}</p>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.corpus {
  margin-top: var(--space-5);
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.corpus__eyebrow {
  margin: 0 0 4px;
  font-size: 10px;
  letter-spacing: 0.12em;
  font-weight: var(--font-weight-medium);
  color: var(--color-brass);
}

.corpus__flow {
  margin: 0 0 6px;
  font-size: 11px;
  letter-spacing: 0.05em;
  color: var(--color-text-primary);
  line-height: 1.5;
}

.corpus__intro {
  margin: 0;
  max-width: 70ch;
  font-size: var(--text-sm);
  line-height: 1.7;
  color: var(--color-text-secondary);
}

.corpus__disclaimer {
  margin: var(--space-3) 0 0;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 11px;
  border: 1px dashed var(--color-brass-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-brass-subtle);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  line-height: 1.65;
}

.corpus__disclaimer-tag {
  flex-shrink: 0;
  margin-top: 1px;
  padding: 1px 5px;
  border: 1px solid var(--color-brass-border);
  border-radius: var(--radius-xs);
  background-color: var(--color-card);
  color: var(--color-brass);
  font-size: 10px;
  letter-spacing: 0.06em;
  white-space: nowrap;
}

.corpus__steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 30px;
}

.corpus__step {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-top: 2px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background-color: var(--color-bg);
}

/* 步骤间的流向指示：桌面右箭头，堆叠后为下箭头 */
.corpus__step::after {
  content: '→';
  position: absolute;
  top: 50%;
  right: -23px;
  transform: translateY(-50%);
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1;
  color: var(--color-text-muted);
  pointer-events: none;
}

.corpus__step:last-child::after {
  content: none;
}

.corpus__step--old {
  border-top-color: var(--color-danger);
}

.corpus__step--counter {
  border-top-color: var(--color-brass);
}

.corpus__step--revision {
  border-top-color: var(--color-accent);
}

.corpus__step-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
}

.corpus__order {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--color-text-muted);
}

.corpus__step-title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.4;
}

.corpus__kicker {
  font-size: 9px;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
}

.corpus__sign {
  margin-left: auto;
  font-size: 18px;
  font-weight: 600;
  line-height: 1;
}

.corpus__sign--old {
  color: var(--color-danger);
}

.corpus__sign--counter {
  color: var(--color-brass);
}

.corpus__sign--revision {
  color: var(--color-accent);
}

.corpus__quote {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  line-height: 1.7;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.corpus__note {
  margin: 0;
  padding-top: 8px;
  border-top: 1px dashed var(--color-border);
  font-size: var(--text-xs);
  line-height: 1.65;
  color: var(--color-text-secondary);
}

.corpus__diff {
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 8px 10px;
  border-radius: var(--radius-xs);
  font-size: var(--text-xs);
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.corpus__diff--removed {
  color: var(--color-danger);
  background-color: var(--color-danger-bg);
  border-left: 2px solid var(--color-danger);
}

.corpus__diff--added {
  color: var(--color-accent);
  background-color: var(--color-accent-subtle);
  border-left: 2px solid var(--color-accent);
}

.corpus__diff-mark {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.65;
}

.corpus__record {
  margin: 0;
  padding-top: 8px;
  border-top: 1px dashed var(--color-border);
  font-size: 11px;
  line-height: 1.65;
  color: var(--color-text-muted);
}

@media (max-width: 860px) {
  .corpus__steps {
    grid-template-columns: 1fr;
    gap: 28px;
  }

  .corpus__step::after {
    content: '↓';
    top: auto;
    right: auto;
    left: 50%;
    bottom: -21px;
    transform: translateX(-50%);
  }
}

@media (max-width: 640px) {
  .corpus {
    padding: var(--space-5) var(--space-4);
  }

  .corpus__step {
    padding: var(--space-4) var(--space-3);
  }
}

@media (prefers-reduced-motion: reduce) {
  .corpus {
    transition: none;
  }
}

@media print {
  .corpus {
    padding: 0 !important;
    border-color: #d4d4d4 !important;
    background-color: #ffffff !important;
    box-shadow: none !important;
  }

  .corpus__step {
    background-color: #ffffff !important;
    border-color: #bbbbbb !important;
    break-inside: avoid;
  }

  .corpus__step--old {
    border-top-color: #7a2d20 !important;
  }

  .corpus__step--counter {
    border-top-color: #6b4a12 !important;
  }

  .corpus__step--revision {
    border-top-color: #1e4e3d !important;
  }

  .corpus__title,
  .corpus__quote,
  .corpus__step-title {
    color: #111111 !important;
  }

  .corpus__intro,
  .corpus__note,
  .corpus__record,
  .corpus__flow,
  .corpus__kicker,
  .corpus__order {
    color: #333333 !important;
  }

  .corpus__disclaimer {
    border-color: #999999 !important;
    background-color: #ffffff !important;
    color: #222222 !important;
  }

  .corpus__disclaimer-tag {
    color: #333333 !important;
    border-color: #999999 !important;
    background-color: #ffffff !important;
  }

  .corpus__diff--removed {
    color: #7a2d20 !important;
    background-color: #ffffff !important;
    border-left-color: #7a2d20 !important;
  }

  .corpus__diff--added {
    color: #1e4e3d !important;
    background-color: #ffffff !important;
    border-left-color: #1e4e3d !important;
  }

  .corpus__sign--old {
    color: #7a2d20 !important;
  }

  .corpus__sign--counter {
    color: #6b4a12 !important;
  }

  .corpus__sign--revision {
    color: #1e4e3d !important;
  }
}
</style>
