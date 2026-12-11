<template>
  <div class="bill-page">
    <!-- 页头 -->
    <div class="page-head">
      <div>
        <h2>账单管理</h2>
        <p>记录每一笔公共费用，按参与人数自动均摊，支持新增、修改、结算与删除</p>
      </div>
      <el-button type="primary" size="large" :icon="Plus" @click="onAdd">新增账单</el-button>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stat-row">
      <el-col v-for="card in summaryCards" :key="card.label" :span="6">
        <div class="stat-card">
          <div class="stat-label">{{ card.label }}</div>
          <div class="stat-value">{{ card.value }}</div>
          <div class="stat-sub">{{ card.sub }}</div>
        </div>
      </el-col>
    </el-row>

    <!-- 筛选条件 -->
    <el-card shadow="never" class="filter-card">
      <el-form :inline="true" class="filter-form">
        <el-form-item label="关键字">
          <el-input v-model="filter.keyword" placeholder="账单标题" clearable style="width: 170px" />
        </el-form-item>
        <el-form-item label="费用类型">
          <el-select v-model="filter.type" placeholder="全部类型" clearable style="width: 130px">
            <el-option v-for="t in TYPE_LIST" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="缴费月份">
          <el-date-picker v-model="filter.month" type="month" value-format="YYYY-MM" placeholder="全部月份"
                          clearable style="width: 150px" />
        </el-form-item>
        <el-form-item label="结算状态">
          <el-radio-group v-model="filter.settled">
            <el-radio-button value="">全部</el-radio-button>
            <el-radio-button value="0">未结清</el-radio-button>
            <el-radio-button value="1">已结清</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <el-button :icon="RefreshLeft" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 账单表格 -->
    <el-card shadow="never" class="table-card">
      <el-table v-loading="loading" :data="filteredList" stripe empty-text="暂无账单，点击右上角「新增账单」开始记账">
        <el-table-column type="index" label="序号" width="66" align="center" />
        <el-table-column prop="title" label="账单标题" min-width="150" show-overflow-tooltip />
        <el-table-column label="类型" width="96" align="center">
          <template #default="{ row }">
            <el-tag :type="typeTag(row.type)" effect="light" round>{{ typeLabel(row.type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="金额" width="106" align="right">
          <template #default="{ row }">
            <span class="money">¥ {{ money(row.amount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="付款人" width="96" align="center">
          <template #default="{ row }">{{ nameOf(row.payerId) }}</template>
        </el-table-column>
        <el-table-column label="参与人数" width="96" align="center">
          <template #default="{ row }">{{ row.memberIds.length }} 人</template>
        </el-table-column>
        <el-table-column label="人均分摊" width="106" align="right">
          <template #default="{ row }">¥ {{ perPerson(row) }}</template>
        </el-table-column>
        <el-table-column prop="payDate" label="缴费日期" width="116" align="center" />
        <el-table-column label="状态" width="94" align="center">
          <template #default="{ row }">
            <el-tag :type="row.settled === 1 ? 'success' : 'warning'" effect="plain" round>
              {{ row.settled === 1 ? '已结清' : '未结清' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="238" align="center" fixed="right">
          <template #default="{ row, $index }">
            <el-button link type="primary" @click="openDetail(row)">明细</el-button>
            <el-button link type="primary" @click="onEdit(row, $index)">修改</el-button>
            <el-button link :type="row.settled === 1 ? 'warning' : 'success'" @click="onSettle(row)">
              {{ row.settled === 1 ? '撤销结清' : '标记结清' }}
            </el-button>
            <el-button link type="danger" @click="onDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增 / 修改对话框 -->
    <el-dialog v-model="mymodel.dialog.show" :title="mymodel.dialog.title" width="640px"
               :close-on-click-modal="false" :close-on-press-escape="false" @closed="onDialogClosed">
      <el-form ref="myform" :model="mymodel.item" :rules="myrules" label-width="92px">
        <el-form-item label="账单标题" prop="title">
          <el-input v-model="mymodel.item.title" maxlength="20" show-word-limit placeholder="例如：12 月电费" />
        </el-form-item>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="费用类型" prop="type">
              <el-select v-model="mymodel.item.type" style="width: 100%">
                <el-option v-for="t in TYPE_LIST" :key="t.value" :label="t.label" :value="t.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="账单金额" prop="amount">
              <el-input-number v-model="mymodel.item.amount" :min="0.01" :max="99999" :precision="2" :step="10"
                               controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="付款人" prop="payerId">
              <el-select v-model="mymodel.item.payerId" placeholder="谁垫付的这笔钱" style="width: 100%">
                <el-option v-for="r in selectableRoommates" :key="r.id" :label="r.name" :value="r.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="缴费日期" prop="payDate">
              <el-date-picker v-model="mymodel.item.payDate" type="date" value-format="YYYY-MM-DD"
                              placeholder="选择日期" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="参与分摊" prop="memberIds">
          <el-checkbox-group v-model="mymodel.item.memberIds" class="member-group">
            <el-checkbox v-for="r in selectableRoommates" :key="r.id" :value="r.id" border>
              {{ r.name }}
              <span v-if="r.status === 1" class="left-tag">已搬离</span>
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="均摊预览">
          <div class="preview">
            <span>共 {{ mymodel.item.memberIds.length }} 人参与</span>
            <span>人均 <b>¥ {{ previewPer }}</b></span>
            <span v-if="previewRest > 0" class="preview-rest">尾差 ¥{{ previewRest }} 由最后一位成员承担</span>
            <span v-if="mymodel.item.memberIds.length === 0" class="preview-rest">请至少选择一位参与成员</span>
          </div>
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="mymodel.item.remark" type="textarea" :rows="2" maxlength="50" show-word-limit
                    placeholder="选填，例如：本月空调使用较多" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="onCancel">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- 分摊明细抽屉 -->
    <el-drawer v-model="mymodel.detail.show" title="分摊明细" size="400px">
      <template v-if="mymodel.detail.bill">
        <div class="detail-head">
          <div class="detail-title">{{ mymodel.detail.bill.title }}</div>
          <el-tag :type="typeTag(mymodel.detail.bill.type)" effect="light" round>
            {{ typeLabel(mymodel.detail.bill.type) }}
          </el-tag>
        </div>
        <div class="detail-meta">
          <div><span>账单金额</span><b>¥ {{ money(mymodel.detail.bill.amount) }}</b></div>
          <div><span>付款人</span><b>{{ nameOf(mymodel.detail.bill.payerId) }}</b></div>
          <div><span>缴费日期</span><b>{{ mymodel.detail.bill.payDate }}</b></div>
          <div><span>结算状态</span>
            <el-tag size="small" :type="mymodel.detail.bill.settled === 1 ? 'success' : 'warning'" effect="plain">
              {{ mymodel.detail.bill.settled === 1 ? '已结清' : '未结清' }}
            </el-tag>
          </div>
        </div>

        <div class="detail-label">各成员应承担</div>
        <div v-for="part in detailParts" :key="part.id" class="detail-row">
          <div class="detail-name">
            {{ nameOf(part.id) }}
            <el-tag v-if="part.id === mymodel.detail.bill.payerId" size="small" effect="plain" round>垫付人</el-tag>
          </div>
          <div class="detail-amount">¥ {{ (part.cents / 100).toFixed(2) }}</div>
        </div>

        <div class="detail-total">
          <span>合计</span>
          <b>¥ {{ money(mymodel.detail.bill.amount) }}</b>
        </div>

        <el-alert class="detail-tip" type="info" :closable="false" show-icon
                  :title="`除垫付人外，其余成员各需转给「${nameOf(mymodel.detail.bill.payerId)}」对应金额`" />
      </template>
    </el-drawer>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, RefreshLeft } from '@element-plus/icons-vue'
import http from '@/util/http.js'
import { TYPE_LIST, money, splitCents, typeLabel, typeTag } from '@/util/fee.js'

const myform = ref()
const loading = ref(false)
const saving = ref(false)

// 页面数据模型：所有状态集中在一个 reactive 中，便于维护
const mymodel = reactive({
  list: [],
  roommates: [],
  item: createEmptyItem(),
  dialog: { show: false, title: '', option: '' }, // option: add | edit
  detail: { show: false, bill: null },
  selectedIndex: -1,
})

// 筛选条件（与分页无关，仅前端过滤）
const filter = reactive({ keyword: '', type: '', month: '', settled: '' })

function createEmptyItem() {
  const now = new Date()
  const payDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`
  return { id: null, title: '', type: 'electric', amount: null, payerId: null, memberIds: [], payDate, remark: '' }
}

// 表单校验规则
const myrules = reactive({
  title: [{ required: true, message: '请输入账单标题', trigger: 'blur' }],
  type: [{ required: true, message: '请选择费用类型', trigger: 'change' }],
  amount: [
    {
      validator: (rule, value, callback) => {
        if (value === null || value === undefined || value === '') {
          callback(new Error('请输入账单金额'))
        } else if (Number(value) <= 0) {
          callback(new Error('金额必须大于 0'))
        } else {
          callback()
        }
      },
      trigger: 'change',
    },
  ],
  payerId: [{ required: true, message: '请选择付款人', trigger: 'change' }],
  payDate: [{ required: true, message: '请选择缴费日期', trigger: 'change' }],
  memberIds: [
    {
      validator: (rule, value, callback) => {
        if (!value || value.length === 0) callback(new Error('请至少选择一位参与分摊的成员'))
        else callback()
      },
      trigger: 'change',
    },
  ],
})

// 室友字典：id -> 姓名
const roommateMap = computed(() => {
  const map = {}
  mymodel.roommates.forEach((r) => {
    map[r.id] = r.name
  })
  return map
})
const nameOf = (id) => roommateMap.value[id] || '已删除成员'

// 可选成员：在住室友 + 当前账单已包含的成员（避免修改旧账单时丢失已搬离成员）
const selectableRoommates = computed(() => {
  const ids = new Set(mymodel.item.memberIds || [])
  return mymodel.roommates.filter((r) => r.status === 0 || ids.has(r.id) || r.id === mymodel.item.payerId)
})

// 筛选后的账单
const filteredList = computed(() =>
  mymodel.list.filter((bill) => {
    if (filter.keyword && !bill.title.includes(filter.keyword.trim())) return false
    if (filter.type && bill.type !== filter.type) return false
    if (filter.month && !String(bill.payDate || '').startsWith(filter.month)) return false
    if (filter.settled !== '' && Number(bill.settled) !== Number(filter.settled)) return false
    return true
  })
)

// 统计卡片
const summaryCards = computed(() => {
  const list = filteredList.value
  const total = list.reduce((sum, bill) => sum + Number(bill.amount || 0), 0)
  const unsettled = list.filter((bill) => bill.settled === 0)
  const unsettledTotal = unsettled.reduce((sum, bill) => sum + Number(bill.amount || 0), 0)
  const people = new Set()
  list.forEach((bill) => bill.memberIds.forEach((id) => people.add(id)))
  return [
    { label: '账单笔数', value: `${list.length} 笔`, sub: '按当前筛选条件统计' },
    { label: '金额合计', value: `¥ ${money(total)}`, sub: '筛选结果内的费用总额' },
    { label: '未结清金额', value: `¥ ${money(unsettledTotal)}`, sub: `${unsettled.length} 笔待结算` },
    { label: '参与人数', value: `${people.size} 人`, sub: '去重后的分摊成员数' },
  ]
})

// 人均展示
const perPerson = (row) => (row.memberIds.length ? money(row.amount / row.memberIds.length) : '0.00')

// 对话框内实时均摊预览
const previewPer = computed(() =>
  mymodel.item.memberIds.length ? money(mymodel.item.amount / mymodel.item.memberIds.length) : '0.00'
)
const previewRest = computed(() => {
  const count = mymodel.item.memberIds.length
  if (!count) return 0
  const cents = Math.round(Number(mymodel.item.amount || 0) * 100)
  return (cents - Math.floor(cents / count) * count) / 100
})

// 明细抽屉里的分摊结果
const detailParts = computed(() => {
  if (!mymodel.detail.bill) return []
  return splitCents(mymodel.detail.bill.amount, mymodel.detail.bill.memberIds)
})

// 修改付款人时，自动把付款人加入参与成员
watch(
  () => mymodel.item.payerId,
  (payerId) => {
    if (payerId && !mymodel.item.memberIds.includes(payerId)) {
      mymodel.item.memberIds.push(payerId)
    }
  }
)

// 一次性加载账单与室友数据
const loadAll = async () => {
  loading.value = true
  try {
    const [billRes, roommateRes] = await Promise.all([http.get('/bill'), http.get('/roommate')])
    mymodel.roommates = roommateRes.data
    mymodel.list = sortList(billRes.data)
  } finally {
    loading.value = false
  }
}

const sortList = (list) =>
  [...list].sort((a, b) => String(b.payDate).localeCompare(String(a.payDate)) || b.id - a.id)

onMounted(loadAll)

/* ============================ 核心：set 统一写入入口 ============================ */
/**
 * 所有写操作都从这里进入：
 * - add  新增：生成主键、补默认状态，交给 setAdd
 * - edit 修改：按主键定位、保留不可变字段，交给 setEdit
 * 新增与修改拆成两个独立函数，避免"新增时误改旧数据、修改时误造新行"
 */
const set = async (type, row) => {
  if (type === 'add') return setAdd(row)
  if (type === 'edit') return setEdit(row)
  ElMessage.error('非法的写入类型：' + type)
}

// 新增分支：只负责造新数据
const setAdd = async (row) => {
  const payload = {
    ...row,
    id: Date.now(),
    settled: 0,
    createTime: new Date().toISOString(),
  }
  const res = await http.post('/bill', payload)
  if (res.status === 201 || res.status === 200) {
    mymodel.list = sortList([res.data, ...mymodel.list])
    ElMessage.success('账单添加成功')
    return true
  }
  ElMessage.error('账单添加失败')
  return false
}

// 修改分支：只负责更新已有数据
const setEdit = async (row) => {
  const res = await http.put('/bill/' + row.id, { ...row })
  if (res.status === 200 || res.status === 201) {
    const index = mymodel.list.findIndex((bill) => bill.id === row.id)
    if (index > -1) mymodel.list.splice(index, 1, res.data)
    mymodel.list = sortList(mymodel.list)
    ElMessage.success('账单修改成功')
    return true
  }
  ElMessage.error('账单修改失败')
  return false
}
/* ============================================================================ */

// 打开新增对话框
const onAdd = () => {
  mymodel.item = createEmptyItem()
  mymodel.selectedIndex = -1
  mymodel.dialog = { show: true, title: '新增账单', option: 'add' }
}

// 打开修改对话框：深拷贝当前行，避免未保存就改动表格数据
const onEdit = (row, index) => {
  mymodel.item = { ...row, memberIds: [...row.memberIds] }
  mymodel.selectedIndex = index
  mymodel.dialog = { show: true, title: '修改账单', option: 'edit' }
}

// 保存按钮：先做表单校验，再交给 set 分流
const onSave = () => {
  myform.value.validate(async (valid) => {
    if (!valid) {
      ElMessage.warning('请完善表单信息')
      return
    }
    saving.value = true
    try {
      const option = mymodel.dialog.option
      const success = await set(option, mymodel.item)
      if (success) closeDialog()
    } finally {
      saving.value = false
    }
  })
}

const onCancel = () => closeDialog()

const closeDialog = () => {
  mymodel.dialog.show = false
  mymodel.selectedIndex = -1
}

const onDialogClosed = () => {
  myform.value?.clearValidate()
  mymodel.item = createEmptyItem()
}

// 标记结清 / 撤销结清
const onSettle = async (row) => {
  const next = { ...row, settled: row.settled === 1 ? 0 : 1 }
  const res = await http.put('/bill/' + row.id, next)
  if (res.status === 200 || res.status === 201) {
    const index = mymodel.list.findIndex((bill) => bill.id === row.id)
    if (index > -1) mymodel.list.splice(index, 1, res.data)
    ElMessage.success(next.settled === 1 ? '已标记为结清' : '已撤销结清')
  } else {
    ElMessage.error('操作失败')
  }
}

// 删除：二次确认后按主键删除
const onDelete = async (row) => {
  try {
    await ElMessageBox.confirm(`确认删除账单「${row.title}」？删除后不可恢复。`, '删除确认', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch (e) {
    return
  }
  const res = await http.delete('/bill/' + row.id)
  if (res.status === 200 || res.status === 201) {
    mymodel.list = mymodel.list.filter((bill) => bill.id !== row.id)
    ElMessage.success('账单已删除')
  } else {
    ElMessage.error('删除失败')
  }
}

// 打开明细抽屉
const openDetail = (row) => {
  mymodel.detail = { show: true, bill: row }
}

const resetFilter = () => {
  filter.keyword = ''
  filter.type = ''
  filter.month = ''
  filter.settled = ''
}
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
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 24px rgba(31, 42, 68, 0.08);
}
.stat-label {
  font-size: 12px;
  color: var(--muted);
}
.stat-value {
  margin: 8px 0 6px;
  font-size: 22px;
  font-weight: 700;
  color: var(--ink);
}
.stat-sub {
  font-size: 11px;
  color: #a3adc2;
}

.filter-card {
  margin-bottom: 14px;
}
.filter-form :deep(.el-form-item) {
  margin-bottom: 4px;
}

.table-card {
  min-height: 380px;
}
.money {
  font-weight: 600;
  color: #e0782a;
}

.member-group {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.member-group :deep(.el-checkbox) {
  margin-right: 0;
  border-radius: 8px;
}
.left-tag {
  margin-left: 4px;
  font-size: 11px;
  color: #b0b7c6;
}

.preview {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  font-size: 13px;
  color: #5b6780;
}
.preview b {
  color: #e0782a;
}
.preview-rest {
  color: #b4772f;
}

.detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 14px;
  border-bottom: 1px dashed var(--line);
}
.detail-title {
  font-size: 17px;
  font-weight: 600;
}
.detail-meta {
  margin: 16px 0 22px;
}
.detail-meta > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 13px;
  color: var(--muted);
}
.detail-meta b {
  color: var(--ink);
  font-weight: 600;
}
.detail-label {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}
.detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 14px;
  margin-bottom: 8px;
  border-radius: 9px;
  background: #f7f9fd;
  font-size: 14px;
}
.detail-name {
  display: flex;
  align-items: center;
  gap: 8px;
}
.detail-amount {
  font-weight: 600;
  color: #e0782a;
}
.detail-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
  font-size: 14px;
}
.detail-total b {
  font-size: 18px;
  color: var(--ink);
}
.detail-tip {
  margin-top: 22px;
  border-radius: 10px;
}
</style>
