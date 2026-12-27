/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>
  export default component
}

declare module 'virtual:content' {
  import type { ProjectSummary } from '@/types/project'
  export const projectSummaries: ProjectSummary[]
}

declare module 'virtual:project-detail' {
  import type { ProjectContent } from '@/types/project'
  export const projectDetails: ProjectContent[]
}

declare module 'virtual:ai-engineering-content' {
  import type { AiEngineeringContent } from '@/types/ai-engineering'
  export const aiEngineering: AiEngineeringContent | null
}

declare module 'virtual:skills-content' {
  import type { SkillsContent } from '@/types/skills'
  export const skills: SkillsContent | null
}

declare module 'virtual:personal-content' {
  import type { PersonalContent } from '@/types/personal'
  export const personal: PersonalContent | null
}

declare module 'virtual:resume-content' {
  import type { ResumeContent } from '@/types/resume'
  export const resume: ResumeContent | null
}

declare const __LAST_UPDATED__: string
declare const __GIT_COMMIT__: string
