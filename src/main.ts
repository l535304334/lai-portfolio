import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { vCount, vReveal } from './composables/useScrollChoreography'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/global.css'
import './styles/code-theme.css'

const app = createApp(App).use(router)

// v6 全局滚动编排指令：视口错峰显现 + 真实指标计数（reduced-motion 下直接终态）。
app.directive('reveal', vReveal)
app.directive('count', vCount)

app.mount('#app')
