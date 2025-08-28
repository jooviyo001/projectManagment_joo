<template>
  <div class="defect-management">
    <!-- 页面标题 -->
    <div class="page-header">
      <h1>缺陷管理</h1>
      <p class="page-description">管理项目中的缺陷和问题</p>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-cards">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-number">{{ stats.total }}</div>
              <div class="stat-label">全部缺陷</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card pending">
            <div class="stat-content">
              <div class="stat-number">{{ stats.pending }}</div>
              <div class="stat-label">待处理</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card resolved">
            <div class="stat-content">
              <div class="stat-number">{{ stats.resolved }}</div>
              <div class="stat-label">已解决</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card overdue">
            <div class="stat-content">
              <div class="stat-number">{{ stats.overdue }}</div>
              <div class="stat-label">逾期</div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-filters">
      <el-card>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-input
              v-model="searchQuery"
              placeholder="搜索缺陷标题或描述"
              prefix-icon="el-icon-search"
              clearable
              @input="handleSearch"
            />
          </el-col>
          <el-col :span="4">
            <el-select v-model="filters.status" placeholder="状态" clearable @change="handleFilter">
              <el-option label="全部" value="" />
              <el-option label="新建" value="新建" />
              <el-option label="已分配" value="已分配" />
              <el-option label="处理中" value="处理中" />
              <el-option label="已解决" value="已解决" />
              <el-option label="已验证" value="已验证" />
              <el-option label="已关闭" value="已关闭" />
              <el-option label="重新打开" value="重新打开" />
            </el-select>
          </el-col>
          <el-col :span="4">
            <el-select v-model="filters.priority" placeholder="优先级" clearable @change="handleFilter">
              <el-option label="全部" value="" />
              <el-option label="最低" value="最低" />
              <el-option label="低" value="低" />
              <el-option label="中" value="中" />
              <el-option label="高" value="高" />
              <el-option label="紧急" value="紧急" />
              <el-option label="严重" value="严重" />
            </el-select>
          </el-col>
          <el-col :span="4">
            <el-select v-model="filters.project" placeholder="项目" clearable @change="handleFilter">
              <el-option label="全部" value="" />
              <el-option
                v-for="project in projects"
                :key="project.id"
                :label="project.name"
                :value="project.id"
              />
            </el-select>
          </el-col>
          <el-col :span="4">
            <el-button type="primary" @click="showAddDialog = true">
              <el-icon><Plus /></el-icon>
              新增缺陷
            </el-button>
          </el-col>
        </el-row>
      </el-card>
    </div>

    <!-- 缺陷列表 -->
    <div class="defect-list">
      <el-card>
        <div v-if="loading" class="loading-container">
          <el-skeleton :rows="5" animated />
        </div>
        <div v-else>
          <div v-if="filteredDefects.length === 0" class="empty-state">
            <el-empty description="暂无缺陷数据" />
          </div>
          <div v-else>
            <div v-for="defect in paginatedDefects" :key="defect.id" class="defect-item">
              <el-card class="defect-card" shadow="hover">
                <div class="defect-header">
                  <div class="defect-title">
                    <h3 @click="showDefectDetail(defect)">{{ defect.title }}</h3>
                    <div class="defect-tags">
                      <el-tag :type="getStatusType(defect.status)" size="small">
                        {{ defect.status }}
                      </el-tag>
                      <el-tag :type="getPriorityType(defect.priority)" size="small">
                        {{ defect.priority }}
                      </el-tag>
                      <el-tag v-if="defect.severity" type="warning" size="small">
                        {{ defect.severity }}
                      </el-tag>
                    </div>
                  </div>
                  <div class="defect-actions">
                    <el-dropdown @command="handleAction">
                      <el-button type="text">
                        <el-icon><MoreFilled /></el-icon>
                      </el-button>
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item :command="{ action: 'edit', defect }">
                            编辑
                          </el-dropdown-item>
                          <el-dropdown-item :command="{ action: 'assign', defect }">
                            分配
                          </el-dropdown-item>
                          <el-dropdown-item :command="{ action: 'resolve', defect }">
                            解决
                          </el-dropdown-item>
                          <el-dropdown-item :command="{ action: 'delete', defect }" divided>
                            删除
                          </el-dropdown-item>
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
                  </div>
                </div>
                
                <div class="defect-content">
                  <div class="defect-description">
                    {{ defect.description || '暂无描述' }}
                  </div>
                </div>
                
                <div class="defect-footer">
                  <div class="defect-info">
                    <div class="info-item">
                      <span class="label">项目:</span>
                      <span class="value">{{ getProjectName(defect.project_id) }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">创建时间:</span>
                      <span class="value">{{ formatDate(defect.created_at) }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">经办人:</span>
                      <span class="value">{{ getUserName(defect.assignee_id) || '未分配' }}</span>
                    </div>
                    <div v-if="defect.due_date" class="info-item">
                      <span class="label">截止日期:</span>
                      <span class="value" :class="{ 'overdue': isOverdue(defect.due_date) }">
                        {{ formatDate(defect.due_date) }}
                      </span>
                    </div>
                  </div>
                </div>
              </el-card>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 分页 -->
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="filteredDefects.length"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 新增/编辑缺陷对话框 -->
    <el-dialog
      v-model="showAddDialog"
      :title="editingDefect ? '编辑缺陷' : '新增缺陷'"
      width="800px"
      @close="resetForm"
    >
      <el-form
        ref="defectFormRef"
        :model="defectForm"
        :rules="defectRules"
        label-width="100px"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="缺陷标题" prop="title">
              <el-input v-model="defectForm.title" placeholder="请输入缺陷标题" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属项目" prop="project_id">
              <el-select v-model="defectForm.project_id" placeholder="请选择项目" style="width: 100%">
                <el-option
                  v-for="project in projects"
                  :key="project.id"
                  :label="project.name"
                  :value="project.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="优先级" prop="priority">
              <el-select v-model="defectForm.priority" placeholder="请选择优先级" style="width: 100%">
                <el-option label="最低" value="最低" />
                <el-option label="低" value="低" />
                <el-option label="中" value="中" />
                <el-option label="高" value="高" />
                <el-option label="紧急" value="紧急" />
                <el-option label="严重" value="严重" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="严重程度" prop="severity">
              <el-select v-model="defectForm.severity" placeholder="请选择严重程度" style="width: 100%">
                <el-option label="轻微" value="轻微" />
                <el-option label="次要" value="次要" />
                <el-option label="主要" value="主要" />
                <el-option label="重要" value="重要" />
                <el-option label="严重" value="严重" />
                <el-option label="紧急" value="紧急" />
                <el-option label="阻塞" value="阻塞" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="缺陷类型" prop="defect_type">
              <el-select v-model="defectForm.defect_type" placeholder="请选择缺陷类型" style="width: 100%">
                <el-option label="功能缺陷" value="功能缺陷" />
                <el-option label="界面缺陷" value="界面缺陷" />
                <el-option label="性能问题" value="性能问题" />
                <el-option label="安全问题" value="安全问题" />
                <el-option label="兼容性问题" value="兼容性问题" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="经办人">
              <el-select v-model="defectForm.assignee_id" placeholder="请选择经办人" style="width: 100%" clearable>
                <el-option
                  v-for="user in users"
                  :key="user.id"
                  :label="user.username"
                  :value="user.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="截止日期">
              <el-date-picker
                v-model="defectForm.due_date"
                type="date"
                placeholder="请选择截止日期"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="缺陷描述" prop="description">
          <el-input
            v-model="defectForm.description"
            type="textarea"
            :rows="4"
            placeholder="请详细描述缺陷现象、复现步骤等"
          />
        </el-form-item>
        
        <el-form-item label="环境信息">
          <el-input
            v-model="defectForm.environment"
            type="textarea"
            :rows="2"
            placeholder="请输入测试环境信息（如：浏览器版本、操作系统等）"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showAddDialog = false">取消</el-button>
          <el-button type="primary" @click="submitDefect" :loading="submitting">
            {{ editingDefect ? '更新' : '创建' }}
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 缺陷详情对话框 -->
    <el-dialog v-model="showDetailDialog" title="缺陷详情" width="900px">
      <div v-if="selectedDefect" class="defect-detail">
        <div class="detail-header">
          <h2>{{ selectedDefect.title }}</h2>
          <div class="detail-tags">
            <el-tag :type="getStatusType(selectedDefect.status)">
              {{ selectedDefect.status }}
            </el-tag>
            <el-tag :type="getPriorityType(selectedDefect.priority)">
              {{ selectedDefect.priority }}
            </el-tag>
            <el-tag v-if="selectedDefect.severity" type="warning">
              {{ selectedDefect.severity }}
            </el-tag>
          </div>
        </div>
        
        <div class="detail-content">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="缺陷ID">{{ selectedDefect.id }}</el-descriptions-item>
            <el-descriptions-item label="所属项目">{{ getProjectName(selectedDefect.project_id) }}</el-descriptions-item>
            <el-descriptions-item label="缺陷类型">{{ selectedDefect.defect_type || '未指定' }}</el-descriptions-item>
            <el-descriptions-item label="创建人">{{ getUserName(selectedDefect.reporter_id) }}</el-descriptions-item>
            <el-descriptions-item label="经办人">{{ getUserName(selectedDefect.assignee_id) || '未分配' }}</el-descriptions-item>
            <el-descriptions-item label="验证人">{{ getUserName(selectedDefect.verifier_id) || '未指定' }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ formatDate(selectedDefect.created_at) }}</el-descriptions-item>
            <el-descriptions-item label="更新时间">{{ formatDate(selectedDefect.updated_at) }}</el-descriptions-item>
            <el-descriptions-item v-if="selectedDefect.due_date" label="截止日期">
              <span :class="{ 'overdue': isOverdue(selectedDefect.due_date) }">
                {{ formatDate(selectedDefect.due_date) }}
              </span>
            </el-descriptions-item>
            <el-descriptions-item label="缺陷描述" :span="2">
              <div class="description-content">
                {{ selectedDefect.description || '暂无描述' }}
              </div>
            </el-descriptions-item>
            <el-descriptions-item v-if="selectedDefect.environment" label="环境信息" :span="2">
              <div class="environment-content">
                {{ selectedDefect.environment }}
              </div>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, MoreFilled } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'
import { defectErrorHandler } from '@/utils/errorHandler'

// 接口定义
interface Defect {
  id: number
  title: string
  description?: string
  status: string
  priority: string
  severity?: string
  defect_type?: string
  project_id: number
  reporter_id: number
  assignee_id?: number
  verifier_id?: number
  due_date?: string
  environment?: string
  created_at: string
  updated_at: string
}

interface Project {
  id: number
  name: string
}

interface User {
  id: number
  username: string
}

// 响应式数据
const loading = ref(false)
const submitting = ref(false)
const showAddDialog = ref(false)
const showDetailDialog = ref(false)
const editingDefect = ref<Defect | null>(null)
const selectedDefect = ref<Defect | null>(null)
const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = ref(20)

// 表单引用
const defectFormRef = ref<FormInstance>()

// 数据
const defects = ref<Defect[]>([])
const projects = ref<Project[]>([])
const users = ref<User[]>([])

// 筛选条件
const filters = reactive({
  status: '',
  priority: '',
  project: ''
})

// 统计数据
const stats = computed(() => {
  const total = defects.value.length
  const pending = defects.value.filter(d => ['新建', '已分配', '处理中'].includes(d.status)).length
  const resolved = defects.value.filter(d => ['已解决', '已验证', '已关闭'].includes(d.status)).length
  const overdue = defects.value.filter(d => d.due_date && isOverdue(d.due_date)).length
  
  return { total, pending, resolved, overdue }
})

// 表单数据
const defectForm = reactive({
  title: '',
  description: '',
  status: '新建',
  priority: '中',
  severity: '',
  defect_type: '',
  project_id: null as number | null,
  assignee_id: null as number | null,
  due_date: null as Date | null,
  environment: ''
})

// 表单验证规则
const defectRules: FormRules = {
  title: [
    { required: true, message: '请输入缺陷标题', trigger: 'blur' },
    { min: 2, max: 200, message: '标题长度在 2 到 200 个字符', trigger: 'blur' }
  ],
  project_id: [
    { required: true, message: '请选择所属项目', trigger: 'change' }
  ],
  priority: [
    { required: true, message: '请选择优先级', trigger: 'change' }
  ],
  description: [
    { required: true, message: '请输入缺陷描述', trigger: 'blur' },
    { min: 10, message: '描述至少10个字符', trigger: 'blur' }
  ]
}

// 计算属性
const filteredDefects = computed(() => {
  let result = defects.value
  
  // 搜索过滤
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(defect => 
      defect.title.toLowerCase().includes(query) ||
      (defect.description && defect.description.toLowerCase().includes(query))
    )
  }
  
  // 状态过滤
  if (filters.status) {
    result = result.filter(defect => defect.status === filters.status)
  }
  
  // 优先级过滤
  if (filters.priority) {
    result = result.filter(defect => defect.priority === filters.priority)
  }
  
  // 项目过滤
  if (filters.project) {
    result = result.filter(defect => defect.project_id === Number(filters.project))
  }
  
  return result
})

const paginatedDefects = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredDefects.value.slice(start, end)
})

// 方法
const loadDefects = async () => {
  loading.value = true
  try {
    // 模拟API调用
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // 模拟数据
    defects.value = [
      {
        id: 1,
        title: '登录页面验证码显示异常',
        description: '在Chrome浏览器下，验证码图片无法正常显示，影响用户登录',
        status: '新建',
        priority: '高',
        severity: '主要',
        defect_type: '功能缺陷',
        project_id: 1,
        reporter_id: 1,
        assignee_id: 2,
        due_date: '2024-01-20',
        environment: 'Chrome 120.0, Windows 11',
        created_at: '2024-01-15T10:30:00Z',
        updated_at: '2024-01-15T10:30:00Z'
      },
      {
        id: 2,
        title: '用户列表分页功能异常',
        description: '点击下一页按钮时，页面数据未正确加载',
        status: '处理中',
        priority: '中',
        severity: '次要',
        defect_type: '功能缺陷',
        project_id: 1,
        reporter_id: 1,
        assignee_id: 3,
        due_date: '2024-01-25',
        environment: 'Firefox 121.0, macOS 14',
        created_at: '2024-01-14T14:20:00Z',
        updated_at: '2024-01-16T09:15:00Z'
      }
    ]
  } catch (error) {
    ElMessage.error(defectErrorHandler.list.getErrorMessage(error))
  } finally {
    loading.value = false
  }
}

const loadProjects = async () => {
  try {
    // 模拟API调用
    projects.value = [
      { id: 1, name: '项目管理系统' },
      { id: 2, name: '电商平台' },
      { id: 3, name: '移动应用' }
    ]
  } catch (error) {
    ElMessage.error('加载项目列表失败')
  }
}

const loadUsers = async () => {
  try {
    // 模拟API调用
    users.value = [
      { id: 1, username: '张三' },
      { id: 2, username: '李四' },
      { id: 3, username: '王五' }
    ]
  } catch (error) {
    ElMessage.error('加载用户列表失败')
  }
}

const handleSearch = () => {
  currentPage.value = 1
}

const handleFilter = () => {
  currentPage.value = 1
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
}

const showDefectDetail = (defect: Defect) => {
  selectedDefect.value = defect
  showDetailDialog.value = true
}

const handleAction = async (command: { action: string; defect: Defect }) => {
  const { action, defect } = command
  
  switch (action) {
    case 'edit':
      editDefect(defect)
      break
    case 'assign':
      // 实现分配逻辑
      ElMessage.info('分配功能开发中')
      break
    case 'resolve':
      await resolveDefect(defect)
      break
    case 'delete':
      await deleteDefect(defect)
      break
  }
}

const editDefect = (defect: Defect) => {
  editingDefect.value = defect
  Object.assign(defectForm, {
    title: defect.title,
    description: defect.description || '',
    status: defect.status,
    priority: defect.priority,
    severity: defect.severity || '',
    defect_type: defect.defect_type || '',
    project_id: defect.project_id,
    assignee_id: defect.assignee_id || null,
    due_date: defect.due_date ? new Date(defect.due_date) : null,
    environment: defect.environment || ''
  })
  showAddDialog.value = true
}

const resolveDefect = async (defect: Defect) => {
  try {
    await ElMessageBox.confirm('确认将此缺陷标记为已解决？', '确认操作', {
      type: 'warning'
    })
    
    // 模拟API调用
    defect.status = '已解决'
    defect.updated_at = new Date().toISOString()
    
    ElMessage.success('缺陷已标记为已解决')
  } catch {
    // 用户取消操作
  }
}

const deleteDefect = async (defect: Defect) => {
  try {
    await ElMessageBox.confirm('确认删除此缺陷？删除后无法恢复。', '确认删除', {
      type: 'warning'
    })
    
    // 模拟API调用
    const index = defects.value.findIndex(d => d.id === defect.id)
    if (index > -1) {
      defects.value.splice(index, 1)
    }
    
    ElMessage.success('缺陷已删除')
  } catch {
    // 用户取消操作
  }
}

const submitDefect = async () => {
  if (!defectFormRef.value) return
  
  try {
    await defectFormRef.value.validate()
    submitting.value = true
    
    // 模拟API调用
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (editingDefect.value) {
      // 更新缺陷
      Object.assign(editingDefect.value, {
        ...defectForm,
        due_date: defectForm.due_date ? defectForm.due_date.toISOString().split('T')[0] : null,
        updated_at: new Date().toISOString()
      })
      ElMessage.success('缺陷更新成功')
    } else {
      // 创建新缺陷
      const newDefect: Defect = {
        id: Date.now(),
        ...defectForm,
        due_date: defectForm.due_date ? defectForm.due_date.toISOString().split('T')[0] : undefined,
        reporter_id: 1, // 当前用户ID
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as Defect
      
      defects.value.unshift(newDefect)
      ElMessage.success('缺陷创建成功')
    }
    
    showAddDialog.value = false
    resetForm()
  } catch (error) {
    ElMessage.error(editingDefect.value ? defectErrorHandler.update.getErrorMessage(error) : defectErrorHandler.create.getErrorMessage(error))
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  editingDefect.value = null
  Object.assign(defectForm, {
    title: '',
    description: '',
    status: '新建',
    priority: '中',
    severity: '',
    defect_type: '',
    project_id: null,
    assignee_id: null,
    due_date: null,
    environment: ''
  })
  defectFormRef.value?.resetFields()
}

// 工具方法
const getStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    '新建': 'info',
    '已分配': 'warning',
    '处理中': 'primary',
    '已解决': 'success',
    '已验证': 'success',
    '已关闭': 'info',
    '重新打开': 'danger'
  }
  return statusMap[status] || 'info'
}

const getPriorityType = (priority: string) => {
  const priorityMap: Record<string, string> = {
    '最低': 'info',
    '低': 'info',
    '中': 'warning',
    '高': 'danger',
    '紧急': 'danger',
    '严重': 'danger'
  }
  return priorityMap[priority] || 'info'
}

const getProjectName = (projectId: number) => {
  const project = projects.value.find(p => p.id === projectId)
  return project?.name || '未知项目'
}

const getUserName = (userId?: number) => {
  if (!userId) return ''
  const user = users.value.find(u => u.id === userId)
  return user?.username || '未知用户'
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('zh-CN')
}

const isOverdue = (dueDateString: string) => {
  const dueDate = new Date(dueDateString)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return dueDate < today
}

// 生命周期
onMounted(() => {
  loadDefects()
  loadProjects()
  loadUsers()
})
</script>

<style scoped lang="scss">
@import '@/styles/defects/defect.scss';
</style>