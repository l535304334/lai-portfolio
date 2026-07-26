<script setup lang="ts">
import NavBar from '@/components/common/NavBar.vue'
import Footer from '@/components/common/Footer.vue'
import BackToTop from '@/components/common/BackToTop.vue'
</script>

<template>
  <div class="layout">
    <a class="skip-link" href="#main">跳到主内容</a>
    <NavBar />
    <main id="main" class="layout__main" tabindex="-1">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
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

/* 页面过渡样式统一定义在 global.css（.page-enter-* / .page-leave-*），此处不重复 */
</style>
