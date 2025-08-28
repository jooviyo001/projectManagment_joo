<template>
  <div class="audit-log-list">
    <div class="log-filters">
      <el-form :model="filters" inline>
        <el-form-item label="操作类型">
          <el-select v-model="filters.action" placeholder="选择操作类型" clearable>
            <el-option label="创建" value="create" />
            <el-option label="更新" value="update" />
            <el-option label="删除" value="delete" />
            <el-option label="授权" value="grant" />
            <el-option label="撤销" value="revoke" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作人">
          <el-input v-model="filters.operator" placeholder="输入操作人" clearable />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="filters.dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table
      :data="auditLogs"
      v-loading="loading"
      stripe
      border
      style="width: 100%"
    >
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="action" label="操作类型" width="100">
        <template #default="{ row }">
          <el-tag :type="getActionType(row.action)">{{ getActionLabel(row.action) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="resource_type" label="资源类型" width="120" />
      <el-table-column prop="resource_name" label="资源名称" min-width="150" show-overflow-tooltip />
      <el-table-column prop="operator" label="操作人" width="120" />
      <el-table-column prop="ip_address" label="IP地址" width="130" />
      <el-table-column prop="user_agent" label="用户代理" min-width="200" show-overflow-tooltip />
      <el-table-column prop="created_at" label="操作时间" width="160">
        <template #default="{ row }">
          {{ formatDateTime(row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="100">
        <template #default="{ row }">
          <el-button size="small" @click="showDetails(row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination" v-if="total > 0">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      title="操作详情"
      width="60%"
      :before-close="handleCloseDetail"
    >
      <div v-if="selectedLog">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="操作ID">{{ selectedLog.id }}</el-descriptions-item>
          <el-descriptions-item label="操作类型">
            <el-tag :type="getActionType(selectedLog.action)">{{ getActionLabel(selectedLog.action) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="资源类型">{{ selectedLog.resource_type }}</el-descriptions-item>
          <el-descriptions-item label="资源名称">{{ selectedLog.resource_name }}</el-descriptions-item>
          <el-descriptions-item label="操作人">{{ selectedLog.operator }}</el-descriptions-item>
          <el-descriptions-item label="IP地址">{{ selectedLog.ip_address }}</el-descriptions-item>
          <el-descriptions-item label="操作时间" :span="2">
            {{ formatDateTime(selectedLog.created_at) }}
          </el-descriptions-item>
          <el-descriptions-item label="用户代理" :span="2">
            {{ selectedLog.user_agent }}
          </el-descriptions-item>
        </el-descriptions>
        
        <div v-if="selectedLog.details" class="log-details">
          <h4>操作详情</h4>
          <el-input
            v-model="selectedLog.details"
            type="textarea"
            :rows="6"
            readonly
          />
        </div>
        
        <div v-if="selectedLog.changes" class="log-changes">
          <h4>变更内容</h4>
          <pre>{{ JSON.stringify(selectedLog.changes, null, 2) }}</pre>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { formatDateTime } from '@/utils/date'

interface AuditLog {
  id: string
  action: string
  resource_type: string
  resource_name: string
  operator: string
  ip_address: string
  user_agent: string
  details?: string
  changes?: any
  created_at: string
}

interface Props {
  auditLogs: AuditLog[]
  loading?: boolean
  total?: number
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  total: 0
})

const emit = defineEmits<{
  search: [filters: any]
  pageChange: [page: number, size: number]
}>()

const filters = reactive({
  action: '',
  operator: '',
  dateRange: null as [string, string] | null
})

const currentPage = ref(1)
const pageSize = ref(20)
const detailVisible = ref(false)
const selectedLog = ref<AuditLog | null>(null)

const getActionType = (action: string) => {
  const typeMap: Record<string, string> = {
    create: 'success',
    update: 'warning',
    delete: 'danger',
    grant: 'primary',
    revoke: 'info'
  }
  return typeMap[action] || 'info'
}

const getActionLabel = (action: string) => {
  const labelMap: Record<string, string> = {
    create: '创建',
    update: '更新',
    delete: '删除',
    grant: '授权',
    revoke: '撤销'
  }
  return labelMap[action] || action
}

const handleSearch = () => {
  currentPage.value = 1
  emit('search', {
    ...filters,
    page: currentPage.value,
    size: pageSize.value
  })
}

const handleReset = () => {
  filters.action = ''
  filters.operator = ''
  filters.dateRange = null
  handleSearch()
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  emit('pageChange', currentPage.value, size)
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
  emit('pageChange', page, pageSize.value)
}

const showDetails = (log: AuditLog) => {
  selectedLog.value = log
  detailVisible.value = true
}

const handleCloseDetail = () => {
  detailVisible.value = false
  selectedLog.value = null
}

onMounted(() => {
  handleSearch()
})
</script>

<style scoped>
.audit-log-list {
  width: 100%;
}

.log-filters {
  margin-bottom: 16px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 4px;
}

.pagination {
  margin-top: 16px;
  text-align: right;
}

.log-details,
.log-changes {
  margin-top: 16px;
}

.log-details h4,
.log-changes h4 {
  margin: 0 0 8px 0;
  color: #333;
}

.log-changes pre {
  background: #f5f7fa;
  padding: 12px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.4;
  overflow-x: auto;
}
</style>