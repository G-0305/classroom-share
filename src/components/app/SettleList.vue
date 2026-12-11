<template>
  <div class="settle-page">
    <div class="page-head">
      <div>
        <h2>费用对账</h2>
        <p>按「未结清账单」自动汇总每位成员的应收应付，一键看清谁该收钱、谁该付钱</p>
      </div>
      <el-date-picker v-model="month" type="month" value-format="YYYY-MM" placeholder="全部月份"
                      clearable style="width: 160px" />
    </div>

    <el-row :gutter="16" class="stat-row">
      <el-col v-for="card in summaryCards" :key="card.label" :span="6">
        <div class="stat-card">
          <div class="stat-label">{{ card.label }}</div>
          <div class="stat-value">{{ card.value }}</div>
          <div class="stat-sub">{{ card.sub }}</div>
        </div>
      </el-col>
    </el-row>

    <el-card shadow="never" class="block">
      <template #header>
        <div class="card-head">
          <span>成员对账明细</span>
          <span class="head-tip">净额为正表示待收款，为负表示待付款</span>
        </div>
      </template>

      <el-table v-loading="loading" :data="rows" stripe empty-text="暂无对账数据">
        <el-table-column label="成员" min-width="150">
          <template #default="{ row }">
            <div class="person">
              <el-avatar :size="28" class="person-avatar">{{ row.name.slice(0, 1) }}</el-avatar>
              <span>{{ row.name }}</span>
              <el-tag v-if="row.status === 1" size="small" type="info" effect="plain" round>已搬离</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="应承担" width="130" align="right">
          <template #default="{ row }">¥ {{ money(row.shouldCents / 100) }}</template>
        </el-table-column>
        <el-table-column label="已垫付" width="130" align="right">
          <template #default="{ row }">¥ {{ money(row.paidCents / 100) }}</template>
        </el-table-column>
        <el-table-column label="待收款" width="130" align="right">
          <template #default="{ row }">
            <span v-if="row.netCents > 0" class="income">¥ {{ money(row.netCents / 100) }}</span>
            <span v-else class="dash">—</span>
          </template>
        </el-table-column>
        <el-table-column label="待付款" width="130" align="right">
          <template #default="{ row }">
            <span v-if="row.netCents < 0" class="expense">¥ {{ money(-row.netCents / 100) }}</span>
            <span v-else class="dash">—</span>
          </template>
        </el-table-column>
        <el-table-column label="对账结论" width="130" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.netCents === 0" type="success" effect="plain" round>已平</el-tag>
            <el-tag v-else-if="row.netCents > 0" type="primary" effect="light" round>待收</el-tag>
            <el-tag v-else type="warning" effect="light" round>待付</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never" class="block">
      <template #header>
        <div class="card-head">
          <span>未结清账单清单</span>
          <span class="head-tip">共 {{ unsettledBills.length }} 笔，结算后自动从对账中移除</span>
        </div>
      </template>

      <el-table :data="unsettledBills" stripe empty-text="太好了，当前没有未结清账单">
        <el-table-column type="index" label="序号" width="66" align="center" />
        <el-table-column prop="title" label="账单标题" min-width="150" />
        <el-table-column label="类型" width="96" align="center">
          <template #default="{ row }">
            <el-tag :type="typeTag(row.type)" effect="light" round>{{ typeLabel(row.type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="金额" width="110" align="right">
          <template #default="{ row }"><span class="money">¥ {{ money(row.amount) }}</span></template>
        </el-table-column>
        <el-table-column label="付款人" width="100" align="center">
          <template #default="{ row }">{{ nameOf(row.payerId) }}</template>
        </el-table-column>
        <el-table-column label="分摊人数" width="100" align="center">
          <template #default="{ row }">{{ row.memberIds.length }} 人</template>
        </el-table-column>
        <el-table-column label="人均" width="110" align="right">
          <template #default="{ row }">¥ {{ money(row.amount / row.memberIds.length) }}</template>
        </el-table-column>
        <el-table-column prop="payDate" label="缴费日期" width="120" align="center" />
      </el-table>
    </el-card>

    <el-alert class="tip" type="info" :closable="false" show-icon
              title="对账规则：只统计未结清账单；每位成员应承担额按其参与的分摊明细累加，付款人垫付全额，二者差额即为应收或应付。" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import http from '@/util/http.js'
import { money, monthOf, splitCents, toCents, typeLabel, typeTag } from '@/util/fee.js'

const loading = ref(false)
const month = ref('')

const mymodel = reactive({ bills: [], roommates: [] })

onMounted(async () => {
  loading.value = true
  try {
    const [billRes, roommateRes] = await Promise.all([http.get('/bill'), http.get('/roommate')])
    mymodel.bills = billRes.data
    mymodel.roommates = roommateRes.data
  } finally {
    loading.value = false
  }
})

const nameOf = (id) => mymodel.roommates.find((r) => r.id === id)?.name || '已删除成员'

// 按月份筛选账单
const monthBills = computed(() =>
  month.value ? mymodel.bills.filter((bill) => monthOf(bill.payDate) === month.value) : mymodel.bills
)
const unsettledBills = computed(() => monthBills.value.filter((bill) => bill.settled === 0))

// 核心对账计算：应承担、已垫付、净额
const rows = computed(() => {
  const list = unsettledBills.value
  return mymodel.roommates
    .filter(
      (r) =>
        r.status === 0 || list.some((bill) => bill.payerId === r.id || bill.memberIds.includes(r.id))
    )
    .map((r) => {
      let shouldCents = 0
      let paidCents = 0
      list.forEach((bill) => {
        if (bill.memberIds.includes(r.id)) {
          const part = splitCents(bill.amount, bill.memberIds).find((p) => p.id === r.id)
          shouldCents += part ? part.cents : 0
        }
        if (bill.payerId === r.id) paidCents += toCents(bill.amount)
      })
      return { ...r, shouldCents, paidCents, netCents: paidCents - shouldCents }
    })
    .sort((a, b) => b.netCents - a.netCents)
})

const summaryCards = computed(() => {
  const totalCents = monthBills.value.reduce((sum, bill) => sum + toCents(bill.amount), 0)
  const unsettledCents = unsettledBills.value.reduce((sum, bill) => sum + toCents(bill.amount), 0)
  const settledCount = monthBills.value.length - unsettledBills.value.length
  return [
    { label: '账单总额', value: `¥ ${money(totalCents / 100)}`, sub: `共 ${monthBills.value.length} 笔` },
    { label: '未结清金额', value: `¥ ${money(unsettledCents / 100)}`, sub: `共 ${unsettledBills.value.length} 笔待结算` },
    { label: '已结清笔数', value: `${settledCount} 笔`, sub: '已完成结算' },
    { label: '参与对账人数', value: `${rows.value.length} 人`, sub: '含已搬离但有历史账单的成员' },
  ]
})
</script>

<style scoped>
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}
.page-head h2 {
  font-size: 21px;
  letter-spacing: 1px;
}
.page-head p {
  margin-top: 7px;
  font-size: 13px;
  color: var(--muted);
}

.stat-row {
  margin-bottom: 14px;
}
.stat-card {
  padding: 16px 18px;
  border-radius: var(--radius);
  background: #fff;
  border: 1px solid var(--line);
}
.stat-label {
  font-size: 12px;
  color: var(--muted);
}
.stat-value {
  margin: 8px 0 6px;
  font-size: 22px;
  font-weight: 700;
}
.stat-sub {
  font-size: 11px;
  color: #a3adc2;
}

.block {
  margin-bottom: 14px;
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

.person {
  display: flex;
  align-items: center;
  gap: 9px;
}
.person-avatar {
  background: linear-gradient(135deg, #2f6fed, #35c4b5);
  font-size: 12px;
}
.income {
  color: #1a9e6f;
  font-weight: 600;
}
.expense {
  color: #e0782a;
  font-weight: 600;
}
.dash {
  color: #c3c9d6;
}
.money {
  font-weight: 600;
  color: #e0782a;
}
.tip {
  border-radius: 10px;
}
</style>
