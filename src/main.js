import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'

// 引入 Element-Plus、图标与中文语言包
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElIcons from '@element-plus/icons-vue'
import locale from 'element-plus/es/locale/lang/zh-cn'
import 'dayjs/locale/zh-cn'

import router from './router/myRouter.js'

const app = createApp(App)

app.use(ElementPlus, { locale })
// 全局注册 Element-Plus 图标组件
Object.keys(ElIcons).forEach((key) => {
  app.component(key, ElIcons[key])
})
app.use(router)

app.mount('#app')
