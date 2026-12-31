import {createApp} from 'vue'
import App from './App.vue'
import router from './router'
import './styles/global.css'

const app=createApp(App).use(router)
router.isReady().then(()=>{
  app.mount('#app')
  const hash=router.currentRoute.value.hash
  // An initial hash must wait for the app to exist, unlike an in-app navigation.
  if(hash==='#projects'||hash==='#capabilities'){
    document.querySelector(hash)?.scrollIntoView({block:'start'})
  }
})
