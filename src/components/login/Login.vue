<template>
  <div class="login">
    <div class="glow glow-1"></div>
    <div class="glow glow-2"></div>

    <div class="login-wrap">
      <section class="intro">
        <div class="badge">
          <el-icon><Wallet /></el-icon>
          寝室公共费用管理
        </div>
        <h1>水电费 AA 账本</h1>
        <p class="sub">一笔账单，一人垫付，全员均摊。<br />把账记清楚，寝室关系更轻松。</p>
        <ul class="feature-list">
          <li>
            <el-icon><CircleCheckFilled /></el-icon>
            账单新增与修改分离，职责清晰可追溯
          </li>
          <li>
            <el-icon><CircleCheckFilled /></el-icon>
            按参与人数自动均摊，尾差精确到分
          </li>
          <li>
            <el-icon><CircleCheckFilled /></el-icon>
            一键标记结清，自动生成对账清单
          </li>
        </ul>
      </section>

      <el-card class="login-card" shadow="always">
        <div class="card-head">
          <h2>账号登录</h2>
          <p>演示账号 admin，密码 123456</p>
        </div>

        <el-form ref="myform" :model="mymodel" :rules="myrule" size="large" @keyup.enter="login(myform)">
          <el-form-item prop="loginId">
            <el-input v-model="mymodel.loginId" placeholder="请输入登录账号" :prefix-icon="User" clearable />
          </el-form-item>
          <el-form-item prop="currentPassword">
            <el-input
              v-model="mymodel.currentPassword"
              type="password"
              placeholder="请输入登录密码"
              :prefix-icon="Lock"
              show-password
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" class="login-btn" :loading="loading" @click="login(myform)">
              登 录
            </el-button>
          </el-form-item>
        </el-form>

        <div class="card-footer">寝室费用透明化 · 期末结算不扯皮</div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import http from '@/util/http.js'
import router from '@/router/myRouter.js'

const myform = ref()
const loading = ref(false)

const mymodel = reactive({
  loginId: 'admin',
  currentPassword: '123456',
})

const myrule = reactive({
  loginId: [{ required: true, message: '账号不能为空', trigger: 'blur' }],
  currentPassword: [{ required: true, message: '密码不能为空', trigger: 'blur' }],
})

// 登录：从 mock 的 user 表中校验账号密码
const login = (form) => {
  form.validate(async (valid) => {
    if (!valid) {
      ElMessage.warning('请输入登录账号和密码')
      return
    }
    loading.value = true
    try {
      const res = await http.get('/user')
      if (res.status !== 200 && res.status !== 201) {
        ElMessage.error('获取用户信息失败')
        return
      }
      const target = res.data.find(
        (item) => item.loginId === mymodel.loginId && item.currentPassword === mymodel.currentPassword
      )
      if (!target) {
        ElMessage.error('账号或密码错误，请重新输入')
        return
      }
      sessionStorage.setItem(
        'userInfo',
        JSON.stringify({
          userId: target.id,
          loginId: target.loginId,
          userName: target.userName,
          roomNo: target.roomNo,
        })
      )
      ElMessage.success('登录成功')
      router.push('/app/index')
    } finally {
      loading.value = false
    }
  })
}
</script>

<style scoped>
.login {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: radial-gradient(circle at 15% 20%, #2b3a63 0%, #16203a 45%, #0e1526 100%);
}

.glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(90px);
  opacity: 0.55;
}
.glow-1 {
  width: 520px;
  height: 520px;
  left: -140px;
  top: -120px;
  background: #2f6fed;
}
.glow-2 {
  width: 460px;
  height: 460px;
  right: -120px;
  bottom: -140px;
  background: #24c6a0;
}

.login-wrap {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 90px;
  padding: 0 40px;
}

.intro {
  max-width: 430px;
  color: #eaf0ff;
}
.badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 13px;
  letter-spacing: 1px;
  color: #cfe0ff;
  background: rgba(255, 255, 255, 0.09);
  border: 1px solid rgba(255, 255, 255, 0.16);
}
.intro h1 {
  margin: 22px 0 14px;
  font-size: 44px;
  letter-spacing: 3px;
  background: linear-gradient(120deg, #ffffff 25%, #8fc0ff 70%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.sub {
  font-size: 15px;
  line-height: 1.9;
  color: #a9b8d6;
}
.feature-list {
  margin: 34px 0 0;
  padding: 0;
  list-style: none;
}
.feature-list li {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  font-size: 14px;
  color: #d5e0f5;
}
.feature-list .el-icon {
  color: #49d8b0;
  font-size: 17px;
}

.login-card {
  width: 380px;
  padding: 26px 26px 18px;
  border: none;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.97);
  box-shadow: 0 24px 60px rgba(6, 14, 32, 0.45);
}
.card-head h2 {
  font-size: 22px;
  letter-spacing: 2px;
}
.card-head p {
  margin: 8px 0 24px;
  font-size: 12px;
  color: var(--muted);
}
.login-btn {
  width: 100%;
  letter-spacing: 6px;
  background: linear-gradient(120deg, #2f6fed, #37a0f5);
  border: none;
}
.card-footer {
  margin-top: 6px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
  text-align: center;
  font-size: 12px;
  color: #a5aec2;
}

@media (max-width: 1080px) {
  .intro {
    display: none;
  }
}
</style>
