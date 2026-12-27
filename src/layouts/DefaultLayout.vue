<script setup lang="ts">
import NavBar from '@/components/common/NavBar.vue'
import Footer from '@/components/common/Footer.vue'
import BackToTop from '@/components/common/BackToTop.vue'
</script>

<template>
  <div class="layout">
    <a class="skip-link" href="#main">跳至正文内容</a>
    <NavBar />
    <main id="main" class="layout__main" tabindex="-1">
      <RouterView v-slot="{ Component }">
        <!-- 路由切换不套 Vue out-in 过渡：View Transitions 回调期间浏览器会挂起 rAF，
             out-in 会让旧页迟迟不卸载、新页目标元素无法在快照前挂载，共享元素变形会失效。 -->
        <component :is="Component" />
      </RouterView>
    </main>
    <Footer />
    <BackToTop />
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.layout__main {
  flex: 1 0 auto;
  width: 100%;
}
</style>
