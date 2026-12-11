<template>
  <div class="roommate-page">
    <div class="page-head">
      <div>
        <h2>室友管理</h2>
        <p>维护寝室成员名单，账单分摊时只能从在住成员中选择</p>
      </div>
      <el-button type="primary" size="large" :icon="Plus" @click="onAdd">新增室友</el-button>
    </div>

    <el-row :gutter="16" class="stat-row">
      <el-col :span="8">
        <div class="stat-card">
          <div class="stat-label">在住成员</div>
          <div class="stat-value">{{ living.length }} 人</div>
          <div class="stat-sub">参与日常费用分摊</div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card">
          <div class="stat-label">已搬离成员</div>
          <div class="stat-value">{{ left.length }} 人</div>
          <div class="stat-sub">保留历史账单归属</div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card">
          <div class="stat-label">寝室号</div>
          <div class="stat-value">{{ roomNo }}</div>
          <div class="stat-sub">同寝室成员共享同一账本</div>
        </div>
      </el-col>
    </el-row>

    <el-card shadow="never">
      <el-table v-loading="loading" :data="mymodel.list" stripe empty-text="暂无室友，请先新增成员">
        <el-table-column type="index" label="序号" width="66" align="center" />
        <el-table-column label="姓名" min-width="140">
          <template #default="{ row }">
            <div class="person">
              <el-avatar :size="30" class="person-avatar">{{ row.name.slice(0, 1) }}</el-avatar>
              <span>{{ row.name }}</span>
              <el-tag v-if="row.role === 1" size="small" type="warning" effect="plain" round>寝室长</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="roomNo" label="寝室号" width="120" align="center" />
        <el-table-column prop="phone" label="联系电话" width="150" align="center" />
        <el-table-column prop="joinDate" label="入住日期" width="130" align="center" />
        <el-table-column label="参与账单" width="110" align="center">
          <template #default="{ row }">{{ billCount(row.id) }} 笔</template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 0 ? 'success' : 'info'" effect="plain" round>
              {{ row.status === 0 ? '在住' : '已搬离' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="onEdit(row)">修改</el-button>
            <el-button link :type="row.status === 0 ? 'warning' : 'success'" @click="onToggleStatus(row)">
              {{ row.status === 0 ? '办理搬离' : '恢复在住' }}
            </el-button>
            <el-button link type="danger" @click="onDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="mymodel.dialog.show" :title="mymodel.dialog.title" width="520px"
               :close-on-click-modal="false" @closed="onDialogClosed">
      <el-form ref="myform" :model="mymodel.item" :rules="myrules" label-width="88px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="mymodel.item.name" maxlength="10" placeholder="请输入室友姓名" />
        </el-form-item>
        <el-form-item label="寝室号" prop="roomNo">
          <el-input v-model="mymodel.item.roomNo" maxlength="10" placeholder="例如：6-302" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="mymodel.item.phone" maxlength="11" placeholder="11 位手机号" />
        </el-form-item>
        <el-form-item label="入住日期" prop="joinDate">
          <el-date-picker v-model="mymodel.item.joinDate" type="date" value-format="YYYY-MM-DD"
                          placeholder="选择日期" style="width: 100%" />
        </el-form-item>
        <el-form-item label="寝室角色" prop="role">
          <el-radio-group v-model="mymodel.item.role">
            <el-radio :value="0">普通成员</el-radio>
            <el-radio :value="1">寝室长</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="mymodel.dialog.show = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import http from '@/util/http.js'

const myform = ref()
const loading = ref(false)
const saving = ref(false)

const mymodel = reactive({
  list: [],
  bills: [],
  item: createEmptyItem(),
  dialog: { show: false, title: '', option: '' },
})

const roomNo = computed(() => mymodel.list[0]?.roomNo || '6-302')
const living = computed(() => mymodel.list.filter((r) => r.status === 0))
const left = computed(() => mymodel.list.filter((r) => r.status === 1))

function createEmptyItem() {
  return {
    id: null,
    name: '',
    roomNo: '6-302',
    phone: '',
    joinDate: new Date().toISOString().slice(0, 10),
    role: 0,
    status: 0,
  }
}

const myrules = reactive({
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  roomNo: [{ required: true, message: '请输入寝室号', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '请输入 11 位有效手机号', trigger: 'blur' },
  ],
  joinDate: [{ required: true, message: '请选择入住日期', trigger: 'change' }],
})

const loadAll = async () => {
  loading.value = true
  try {
    const [roommateRes, billRes] = await Promise.all([http.get('/roommate'), http.get('/bill')])
    mymodel.list = roommateRes.data
    mymodel.bills = billRes.data
  } finally {
    loading.value = false
  }
}

// 统计该成员参与的账单数量（付款人或分摊成员）
const billCount = (id) =>
  mymodel.bills.filter((bill) => bill.payerId === id || bill.memberIds.includes(id)).length

onMounted(loadAll)

/* ==================== 核心：set 统一写入入口（与账单模块同一套写法） ==================== */
const set = async (type, row) => {
  if (type === 'add') return setAdd(row)
  if (type === 'edit') return setEdit(row)
  ElMessage.error('非法的写入类型：' + type)
}

// 新增：只造新数据，校验姓名是否重复
const setAdd = async (row) => {
  if (mymodel.list.some((r) => r.name === row.name.trim())) {
    ElMessage.warning('该姓名已存在，请勿重复添加')
    return false
  }
  const payload = { ...row, id: Date.now(), status: 0 }
  const res = await http.post('/roommate', payload)
  if (res.status === 201 || res.status === 200) {
    mymodel.list.push(res.data)
    ElMessage.success('室友添加成功')
    return true
  }
  ElMessage.error('添加失败')
  return false
}

// 修改：只更新已有数据，保留状态与主键
const setEdit = async (row) => {
  const res = await http.put('/roommate/' + row.id, { ...row })
  if (res.status === 200 || res.status === 201) {
    const index = mymodel.list.findIndex((r) => r.id === row.id)
    if (index > -1) mymodel.list.splice(index, 1, res.data)
    ElMessage.success('室友信息已更新')
    return true
  }
  ElMessage.error('修改失败')
  return false
}
/* ================================================================================== */

const onAdd = () => {
  mymodel.item = createEmptyItem()
  mymodel.dialog = { show: true, title: '新增室友', option: 'add' }
}

const onEdit = (row) => {
  mymodel.item = { ...row }
  mymodel.dialog = { show: true, title: '修改室友信息', option: 'edit' }
}

const onSave = () => {
  myform.value.validate(async (valid) => {
    if (!valid) return
    saving.value = true
    try {
      const success = await set(mymodel.dialog.option, mymodel.item)
      if (success) mymodel.dialog.show = false
    } finally {
      saving.value = false
    }
  })
}

const onDialogClosed = () => {
  myform.value?.clearValidate()
  mymodel.item = createEmptyItem()
}

// 在住 / 已搬离切换
const onToggleStatus = async (row) => {
  const next = { ...row, status: row.status === 0 ? 1 : 0 }
  const res = await http.put('/roommate/' + row.id, next)
  if (res.status === 200 || res.status === 201) {
    const index = mymodel.list.findIndex((r) => r.id === row.id)
    if (index > -1) mymodel.list.splice(index, 1, res.data)
    ElMessage.success(next.status === 1 ? '已标记为搬离' : '已恢复在住')
  } else {
    ElMessage.error('操作失败')
  }
}

// 删除前校验是否被账单引用，保护历史账目
const onDelete = async (row) => {
  const used = billCount(row.id)
  if (used > 0) {
    ElMessage.warning(`「${row.name}」已被 ${used} 笔账单引用，不能删除。如需停用请点击「办理搬离」。`)
    return
  }
  try {
    await ElMessageBox.confirm(`确认删除室友「${row.name}」？`, '删除确认', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch (e) {
    return
  }
  const res = await http.delete('/roommate/' + row.id)
  if (res.status === 200 || res.status === 201) {
    mymodel.list = mymodel.list.filter((r) => r.id !== row.id)
    ElMessage.success('已删除')
  } else {
    ElMessage.error('删除失败')
  }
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

.person {
  display: flex;
  align-items: center;
  gap: 10px;
}
.person-avatar {
  background: linear-gradient(135deg, #2f6fed, #35c4b5);
  font-size: 13px;
}
</style>
