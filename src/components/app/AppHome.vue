<template>
  <div class="home-page">
    <!-- 顶部横幅 -->
    <div class="hero">
      <div class="hero-left">
        <div class="hero-tag">{{ roomNo }} · 寝室公共费用</div>
        <h1>你好，{{ userInfo.userName || '寝室长' }}</h1>
        <p>
          本月已记录 <b>{{ monthBills.length }}</b> 笔账单，合计
          <b>¥ {{ money(monthTotal) }}</b>，还有
          <b>{{ monthUnsettled.length }}</b> 笔待结清。
        </p>
        <div class="hero-actions">
          <el-button type="primary" :icon="Plus" @click="go('/app/billList')">去记账</el-button>
          <el-button :icon="Money" plain @click="go('/app/settleList')">查看对账</el-button>
        </div>
      </div>
      <div class="hero-right">
        <div class="hero-ring">
          <span class="ring-label">本月人均</span>
          <span class="ring-value">¥{{ money(monthAverage) }}</span>
          <span class="ring-sub">{{ livingCount }} 人共享</span>
        </div>
      </div>
    </div>

    <!-- 数据卡片 -->
    <el-row :gutter="16" class="stat-row">
      <el-col v-for="card in stats" :key="card.label" :span="6">
        <div class="stat-card">
          <div class="stat-icon" :style="{ background: card.bg, color: card.color }">
            <el-icon><component :is="card.icon" /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-label">{{ card.label }}</div>
            <div class="stat-value">{{ card.value }}</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <!-- 最近账单 -->
      <el-col :span="16">
        <el-card shadow="never" class="block">
          <template #header>
            <div class="card-head">
              <span>最近账单</span>
              <el-button link type="primary" @click="go('/app/billList')">查看全部</el-button>
            </div>
          </template>
          <el-table :data="recentBills" stripe empty-text="暂无账单记录">
            <el-table-column prop="title" label="账单标题" min-width="140" />
            <el-table-column label="类型" width="92" align="center">
              <template #default="{ row }">
                <el-tag :type="typeTag(row.type)" effect="light" round>{{ typeLabel(row.type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="金额" width="104" align="right">
              <template #default="{ row }"><span class="money">¥ {{ money(row.amount) }}</span></template>
            </el-table-column>
            <el-table-column label="付款人" width="92" align="center">
              <template #default="{ row }">{{ nameOf(row.payerId) }}</template>
            </el-table-column>
            <el-table-column prop="payDate" label="缴费日期" width="112" align="center" />
            <el-table-column label="状态" width="94" align="center">
              <template #default="{ row }">
                <el-tag :type="row.settled === 1 ? 'success' : 'warning'" effect="plain" round>
                  {{ row.settled === 1 ? '已结清' : '未结清' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <!-- 费用构成 -->
      <el-col :span="8">
        <el-card shadow="never" class="block">
          <template #header>
            <div class="card-head">
              <span>本月费用构成</span>
              <span class="head-tip">{{ currentMonthLabel }}</span>
            </div>
          </template>
          <div v-if="typeStats.length === 0" class="empty-text">本月还没有账单</div>
          <div v-for="item in typeStats" :key="item.type" class="type-item">
            <div class="type-row">
              <span class="type-name">
                <i class="dot" :style="{ background: item.color }"></i>
                {{ item.label }}
              </span>
              <span class="type-amount">¥ {{ money(item.amount) }}</span>
            </div>
            <el-progress :percentage="item.percent" :color="item.color" :show-text="false" :stroke-width="7" />
            <div class="type-percent">{{ item.percent }}%</div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { Plus, Money } from '@element-plus/icons-vue'
import http from '@/util/http.js'
import { TYPE_LIST, currentMonth, money, monthOf, typeLabel, typeTag } from '@/util/fee.js'

const router = useRouter()
const userInfo = JSON.parse(sessionStorage.getItem('userInfo') || '{}')

const mymodel = reactive({ bills: [], roommates: [] })

onMounted(async () => {
  const [billRes, roommateRes] = await Promise.all([http.get('/bill'), http.get('/roommate')])
  mymodel.bills = billRes.data
  mymodel.roommates = roommateRes.data
})

const roomNo = computed(() => userInfo.roomNo || mymodel.roommates[0]?.roomNo || '6-302')
const livingCount = computed(() => mymodel.roommates.filter((r) => r.status === 0).length)
const currentMonthLabel = currentMonth()

const monthBills = computed(() => mymodel.bills.filter((bill) => monthOf(bill.payDate) === currentMonthLabel))
const monthTotal = computed(() => monthBills.value.reduce((sum, bill) => sum + Number(bill.amount || 0), 0))
const monthUnsettled = computed(() => monthBills.value.filter((bill) => bill.settled === 0))
const monthAverage = computed(() => (livingCount.value ? monthTotal.value / livingCount.value : 0))

const nameOf = (id) => mymodel.roommates.find((r) => r.id === id)?.name || '已删除成员'

const recentBills = computed(() =>
  [...mymodel.bills].sort((a, b) => String(b.payDate).localeCompare(String(a.payDate)) || b.id - a.id).slice(0, 5)
)

const stats = computed(() => [
  {
    label: '本月支出',
    value: `¥ ${money(monthTotal.value)}`,
    icon: 'Tickets',
    color: '#2f6fed',
    bg: 'rgba(47, 111, 237, 0.12)',
  },
  {
    label: '本月人均',
    value: `¥ ${money(monthAverage.value)}`,
    icon: 'PieChart',
    color: '#1a9e6f',
    bg: 'rgba(26, 158, 111, 0.12)',
  },
  {
    label: '未结清账单',
    value: `${monthUnsettled.value.length} 笔`,
    icon: 'Warning',
    color: '#e0782a',
    bg: 'rgba(224, 120, 42, 0.12)',
  },
  {
    label: '在住室友',
    value: `${livingCount.value} 人`,
    icon: 'User',
    color: '#7c5cf0',
    bg: 'rgba(124, 92, 240, 0.12)',
  },
])

const TYPE_COLOR = {
  electric: '#e6a23c',
  water: '#409eff',
  net: '#1a9e6f',
  gas: '#f56c6c',
  other: '#909399',
}

// 本月各类型费用占比
const typeStats = computed(() => {
  const total = monthTotal.value
  if (!total) return []
  return TYPE_LIST.map((t) => {
    const amount = monthBills.value
      .filter((bill) => bill.type === t.value)
      .reduce((sum, bill) => sum + Number(bill.amount || 0), 0)
    return {
      type: t.value,
      label: t.label,
      amount,
      color: TYPE_COLOR[t.value],
      percent: Math.round((amount / total) * 100),
    }
  }).filter((item) => item.amount > 0)
})

const go = (path) => router.push(path)
</script>

<style scoped>
.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 26px 30px;
  margin-bottom: 16px;
  border-radius: 16px;
  color: #fff;
  background: linear-gradient(120deg, #1f3a8a 0%, #2f6fed 55%, #2fb7ad 100%);
  box-shadow: 0 16px 34px rgba(47, 111, 237, 0.26);
}
.hero-tag {
  display: inline-block;
  padding: 4px 12px;
  margin-bottom: 14px;
  border-radius: 999px;
  font-size: 12px;
  color: #dce8ff;
  background: rgba(255, 255, 255, 0.16);
}
.hero h1 {
  font-size: 26px;
  letter-spacing: 2px;
}
.hero p {
  margin: 10px 0 20px;
  font-size: 13px;
  color: #dbe7ff;
}
.hero p b {
  color: #fff;
}
.hero-actions :deep(.el-button) {
  border: none;
}
.hero-actions :deep(.el-button--primary) {
  background: #fff;
  color: #1f3a8a;
}
.hero-actions :deep(.el-button.is-plain) {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}

.hero-ring {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 150px;
  height: 150px;
  border-radius: 50%;
  border: 6px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(4px);
}
.ring-label {
  font-size: 12px;
  color: #d8e5ff;
}
.ring-value {
  margin: 6px 0 4px;
  font-size: 24px;
  font-weight: 700;
}
.ring-sub {
  font-size: 11px;
  color: #c3d5f7;
}

.stat-row {
  margin-bottom: 16px;
}
.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  border-radius: var(--radius);
  background: #fff;
  border: 1px solid var(--line);
}
.stat-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  font-size: 20px;
}
.stat-label {
  font-size: 12px;
  color: var(--muted);
}
.stat-value {
  margin-top: 4px;
  font-size: 20px;
  font-weight: 700;
}

.block {
  min-height: 320px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.card-head > span:first-child {
  font-size: 15px;
  font-weight: 600;
}
.head-tip {
  font-size: 12px;
  color: var(--muted);
}
.money {
  font-weight: 600;
  color: #e0782a;
}

.type-item {
  margin-bottom: 18px;
}
.type-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 7px;
  font-size: 13px;
}
.type-name {
  display: flex;
  align-items: center;
  color: #4a566f;
}
.dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 7px;
  border-radius: 50%;
}
.type-amount {
  font-weight: 600;
}
.type-percent {
  margin-top: 4px;
  text-align: right;
  font-size: 11px;
  color: #a3adc2;
}
.empty-text {
  padding: 40px 0;
  text-align: center;
  font-size: 13px;
  color: #a3adc2;
}
</style>
