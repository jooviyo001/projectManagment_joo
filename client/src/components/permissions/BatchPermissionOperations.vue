<template>
  <div :class="styles['batch-permission-operations']">
    <!-- 批量操作工具栏 -->
    <div :class="[styles['batch-toolbar'], { [styles.active]: selectedItems.length > 0 }]">
      <div :class="styles['selection-info']">
        <el-checkbox
          v-model="selectAll"
          :indeterminate="isIndeterminate"
          @change="handleSelectAll"
        >
          全选
        </el-checkbox>
        <span :class="styles['selection-count']" v-if="selectedItems.length > 0">
          已选择 {{ selectedItems.length }} 项
        </span>
      </div>
      
      <div :class="styles['batch-actions']" v-if="selectedItems.length > 0">
        <el-button-group>
          <el-button
            type="success"
            size="small"
            :icon="Check"
            @click="batchEnable"
            :loading="batchLoading.enable"
            v-permission="'permission:update'"
          >
            批量启用
          </el-button>
          
          <el-button
            type="warning"
            size="small"
            :icon="Close"
            @click="batchDisable"
            :loading="batchLoading.disable"
            v-permission="'permission:update'"
          >
            批量禁用
          </el-button>
          
          <el-button
            type="info"
            size="small"
            :icon="CopyDocument"
            @click="batchCopy"
            :loading="batchLoading.copy"
            v-permission="'permission:create'"
          >
            批量复制
          </el-button>
          
          <el-button
            type="primary"
            size="small"
            :icon="Edit"
            @click="batchEdit"
            :loading="batchLoading.edit"
            v-permission="'permission:update'"
          >
            批量编辑
          </el-button>
          
          <el-button
            type="danger"
            size="small"
            :icon="Delete"
            @click="batchDelete"
            :loading="batchLoading.delete"
            v-permission="'permission:delete'"
          >
            批量删除
          </el-button>
        </el-button-group>
        
        <el-divider direction="vertical" />
        
        <el-dropdown @command="handleBatchCommand">
          <el-button size="small">
            更多操作
            <el-icon class="el-icon--right"><arrow-down /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="export">
                <el-icon><Download /></el-icon>
                导出选中项
              </el-dropdown-item>
              <el-dropdown-item command="move">
                <el-icon><Rank /></el-icon>
                批量移动
              </el-dropdown-item>
              <el-dropdown-item command="assign">
                <el-icon><User /></el-icon>
                批量分配角色
              </el-dropdown-item>
              <el-dropdown-item command="tag">
                <el-icon><PriceTag /></el-icon>
                批量标签管理
              </el-dropdown-item>
              <el-dropdown-item command="clear" divided>
                <el-icon><RefreshLeft /></el-icon>
                清空选择
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <!-- 权限列表 -->
    <div :class="styles['permission-list']">
      <el-table
        ref="tableRef"
        :data="paginatedPermissions"
        @selection-change="handleSelectionChange"
        @select-all="handleSelectAll"
        row-key="id"
        stripe
        border
        height="600"
      >
        <!-- 选择列 -->
        <el-table-column
          type="selection"
          width="55"
          :reserve-selection="true"
        />
        
        <!-- 权限名称 -->
        <el-table-column
          prop="name"
          label="权限名称"
          min-width="150"
          sortable
        >
          <template #default="{ row }">
            <div :class="styles['permission-name']">
              <el-icon :class="styles['permission-icon']">
                <component :is="getPermissionIcon(row.type)" />
              </el-icon>
              <span>{{ row.name }}</span>
              <el-tag
                v-if="row.isSystem"
                type="info"
                size="small"
:class="styles['system-tag']"
              >
                系统
              </el-tag>
            </div>
          </template>
        </el-table-column>
        
        <!-- 权限代码 -->
        <el-table-column
          prop="code"
          label="权限代码"
          width="180"
          sortable
        >
          <template #default="{ row }">
            <code :class="styles['permission-code']">{{ row.code }}</code>
          </template>
        </el-table-column>
        
        <!-- 权限类型 -->
        <el-table-column
          prop="type"
          label="类型"
          width="100"
          sortable
        >
          <template #default="{ row }">
            <el-tag
              :type="getPermissionTypeTag(row.type)"
              size="small"
            >
              {{ getPermissionTypeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <!-- 权限分类 -->
        <el-table-column
          prop="category"
          label="分类"
          width="120"
          sortable
        >
          <template #default="{ row }">
            <el-tag
              :color="getCategoryColor(row.category)"
              size="small"
              effect="light"
            >
              {{ getCategoryLabel(row.category) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <!-- 状态 -->
        <el-table-column
          prop="enabled"
          label="状态"
          width="80"
          sortable
        >
          <template #default="{ row }">
            <el-switch
              :model-value="row.status === 'active'"
              size="small"
              @change="handleStatusChange(row)"
              :disabled="row.isSystem && !hasPermission('permission:system')"
            />
          </template>
        </el-table-column>
        
        <!-- 描述 -->
        <el-table-column
          prop="description"
          label="描述"
          min-width="200"
          show-overflow-tooltip
        />
        
        <!-- 创建时间 -->
        <el-table-column
          prop="created_at"
          label="创建时间"
          width="160"
          sortable
        >
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        
        <!-- 操作列 -->
        <el-table-column
          label="操作"
          width="120"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button-group>
              <el-button
                type="primary"
                size="small"
                :icon="View"
                @click="viewPermission(row)"
                v-permission="'permission:read'"
              />
              <el-button
                type="warning"
                size="small"
                :icon="Edit"
                @click="editPermission(row)"
                v-permission="'permission:update'"
                :disabled="row.isSystem && !hasPermission('permission:system')"
              />
              <el-button
                type="danger"
                size="small"
                :icon="Delete"
                @click="deletePermission(row)"
                v-permission="'permission:delete'"
                :disabled="row.isSystem && !hasPermission('permission:system')"
              />
            </el-button-group>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <div :class="styles['pagination-wrapper']">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredPermissions.length"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <!-- 批量编辑对话框 -->
    <el-dialog
      v-model="showBatchEditDialog"
      title="批量编辑权限"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="batchEditFormRef"
        :model="batchEditForm"
        label-width="100px"
      >
        <el-form-item label="权限类型">
          <el-select
            v-model="batchEditForm.type"
            placeholder="选择权限类型"
            clearable
          >
            <el-option label="页面权限" value="page" />
            <el-option label="操作权限" value="action" />
            <el-option label="数据权限" value="data" />
            <el-option label="系统权限" value="system" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="权限分类">
          <el-select
            v-model="batchEditForm.category"
            placeholder="选择权限分类"
            clearable
          >
            <el-option label="用户管理" value="user" />
            <el-option label="角色管理" value="role" />
            <el-option label="权限管理" value="permission" />
            <el-option label="项目管理" value="project" />
            <el-option label="任务管理" value="task" />
            <el-option label="文档管理" value="document" />
            <el-option label="系统设置" value="system" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="状态">
          <el-radio-group v-model="batchEditForm.enabled">
            <el-radio :value="true">启用</el-radio>
            <el-radio :value="false">禁用</el-radio>
            <el-radio :value="null">不修改</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="标签">
          <el-select
            v-model="batchEditForm.tags"
            placeholder="选择标签"
            multiple
            filterable
            allow-create
            clearable
          >
            <el-option
              v-for="tag in availableTags"
              :key="tag"
              :label="tag"
              :value="tag"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="备注">
          <el-input
            v-model="batchEditForm.remark"
            type="textarea"
            :rows="3"
            placeholder="批量操作备注"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span :class="styles['dialog-footer']">
          <el-button @click="showBatchEditDialog = false">取消</el-button>
          <el-button
            type="primary"
            @click="confirmBatchEdit"
            :loading="batchLoading.edit"
          >
            确认修改
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 批量复制对话框 -->
    <el-dialog
      v-model="showBatchCopyDialog"
      title="批量复制权限"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="batchCopyFormRef"
        :model="batchCopyForm"
        :rules="batchCopyRules"
        label-width="100px"
      >
        <el-form-item label="命名规则" prop="namingRule">
          <el-select v-model="batchCopyForm.namingRule">
            <el-option label="添加前缀" value="prefix" />
            <el-option label="添加后缀" value="suffix" />
            <el-option label="替换文本" value="replace" />
            <el-option label="自定义" value="custom" />
          </el-select>
        </el-form-item>
        
        <el-form-item
          v-if="batchCopyForm.namingRule === 'prefix'"
          label="前缀"
          prop="prefix"
        >
          <el-input
            v-model="batchCopyForm.prefix"
            placeholder="输入前缀"
          />
        </el-form-item>
        
        <el-form-item
          v-if="batchCopyForm.namingRule === 'suffix'"
          label="后缀"
          prop="suffix"
        >
          <el-input
            v-model="batchCopyForm.suffix"
            placeholder="输入后缀"
          />
        </el-form-item>
        
        <el-form-item
          v-if="batchCopyForm.namingRule === 'replace'"
          label="查找文本"
          prop="searchText"
        >
          <el-input
            v-model="batchCopyForm.searchText"
            placeholder="要替换的文本"
          />
        </el-form-item>
        
        <el-form-item
          v-if="batchCopyForm.namingRule === 'replace'"
          label="替换文本"
          prop="replaceText"
        >
          <el-input
            v-model="batchCopyForm.replaceText"
            placeholder="替换为的文本"
          />
        </el-form-item>
        
        <el-form-item label="复制选项">
          <el-checkbox-group v-model="batchCopyForm.copyOptions">
            <el-checkbox label="copyCode">同时复制权限代码</el-checkbox>
            <el-checkbox label="copyDescription">同时复制描述</el-checkbox>
            <el-checkbox label="copyTags">同时复制标签</el-checkbox>
            <el-checkbox label="status">复制后启用</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span :class="styles['dialog-footer']">
          <el-button @click="showBatchCopyDialog = false">取消</el-button>
          <el-button
            type="primary"
            @click="confirmBatchCopy"
            :loading="batchLoading.copy"
          >
            确认复制
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 批量移动对话框 -->
    <el-dialog
      v-model="showBatchMoveDialog"
      title="批量移动权限"
      width="400px"
      :close-on-click-modal="false"
    >
      <el-form label-width="100px">
        <el-form-item label="目标分类">
          <el-select
            v-model="batchMoveForm.targetCategory"
            placeholder="选择目标分类"
          >
            <el-option label="用户管理" value="user" />
            <el-option label="角色管理" value="role" />
            <el-option label="权限管理" value="permission" />
            <el-option label="项目管理" value="project" />
            <el-option label="任务管理" value="task" />
            <el-option label="文档管理" value="document" />
            <el-option label="系统设置" value="system" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="移动位置">
          <el-radio-group v-model="batchMoveForm.position">
            <el-radio label="top">移动到顶部</el-radio>
            <el-radio label="bottom">移动到底部</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span :class="styles['dialog-footer']">
          <el-button @click="showBatchMoveDialog = false">取消</el-button>
          <el-button
            type="primary"
            @click="confirmBatchMove"
            :loading="batchLoading.move"
          >
            确认移动
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Check,
  Close,
  CopyDocument,
  Edit,
  Delete,
  Download,
  Rank,
  User,
  PriceTag,
  RefreshLeft,
  ArrowDown,
  View,
  Lock,
  Setting,
  Document,
  DataAnalysis
} from '@element-plus/icons-vue'
import { usePermission } from '@/hooks/usePermission'
import { useOptimizedRoleManagement } from '@/composables/useOptimizedRoleManagement'
import styles from '@/styles/permissions/BatchPermissionOperations.module.scss'

// Props
const props = defineProps({
  permissions: {
    type: Array,
    default: () => []
  },
  searchKeyword: {
    type: String,
    default: ''
  },
  filterCategory: {
    type: String,
    default: ''
  },
  filterType: {
    type: String,
    default: ''
  },
  filterStatus: {
    type: String,
    default: ''
  }
})

// Emits
const emit = defineEmits([
  'permission-updated',
  'permission-deleted',
  'permissions-updated',
  'view-permission',
  'edit-permission'
])

// Composables
const { hasPermission } = usePermission()
const {
  updatePermission,
  deletePermission: deletePermissionApi,
  batchUpdatePermissions,
  batchDeletePermissions,
  copyPermission
} = useOptimizedRoleManagement()

// 响应式数据
const tableRef = ref()
const selectedItems = ref([])
const selectAll = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)

// 批量操作加载状态
const batchLoading = ref({
  enable: false,
  disable: false,
  copy: false,
  edit: false,
  delete: false,
  move: false
})

// 对话框显示状态
const showBatchEditDialog = ref(false)
const showBatchCopyDialog = ref(false)
const showBatchMoveDialog = ref(false)

// 批量编辑表单
const batchEditFormRef = ref()
const batchEditForm = ref({
  type: null,
  category: null,
  enabled: null,
  tags: [],
  remark: ''
})

// 批量复制表单
const batchCopyFormRef = ref()
const batchCopyForm = ref({
  namingRule: 'suffix',
  prefix: '',
  suffix: '_copy',
  searchText: '',
  replaceText: '',
  copyOptions: ['copyDescription', 'status']
})

const batchCopyRules = {
  prefix: [{ required: true, message: '请输入前缀', trigger: 'blur' }],
  suffix: [{ required: true, message: '请输入后缀', trigger: 'blur' }],
  searchText: [{ required: true, message: '请输入查找文本', trigger: 'blur' }],
  replaceText: [{ required: true, message: '请输入替换文本', trigger: 'blur' }]
}

// 批量移动表单
const batchMoveForm = ref({
  targetCategory: '',
  position: 'bottom'
})

// 可用标签
const availableTags = ref([
  '重要', '常用', '系统', '用户', '管理', '查看', '编辑', '删除', '审核', '导出'
])

// 计算属性
const isIndeterminate = computed(() => {
  const selectedCount = selectedItems.value.length
  const totalCount = filteredPermissions.value.length
  return selectedCount > 0 && selectedCount < totalCount
})

const filteredPermissions = computed(() => {
  let filtered = [...props.permissions]
  
  // 搜索过滤
  if (props.searchKeyword) {
    const keyword = props.searchKeyword.toLowerCase()
    filtered = filtered.filter(permission => 
      permission.name.toLowerCase().includes(keyword) ||
      permission.code.toLowerCase().includes(keyword) ||
      permission.description?.toLowerCase().includes(keyword)
    )
  }
  
  // 分类过滤
  if (props.filterCategory) {
    filtered = filtered.filter(permission => permission.category === props.filterCategory)
  }
  
  // 类型过滤
  if (props.filterType) {
    filtered = filtered.filter(permission => permission.type === props.filterType)
  }
  
  // 状态过滤
  if (props.filterStatus) {
    const status = props.filterStatus === 'enabled' ? 'active' : 'inactive'
    filtered = filtered.filter(permission => permission.status === status)
  }
  
  return filtered
})

const paginatedPermissions = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredPermissions.value.slice(start, end)
})

// 方法
const handleSelectionChange = (selection) => {
  selectedItems.value = selection
  updateSelectAllState()
}

const handleSelectAll = (value) => {
  if (value) {
    tableRef.value.toggleAllSelection()
  } else {
    tableRef.value.clearSelection()
  }
}

const updateSelectAllState = () => {
  const selectedCount = selectedItems.value.length
  const totalCount = paginatedPermissions.value.length
  selectAll.value = selectedCount === totalCount && totalCount > 0
}

const handleStatusChange = async (permission) => {
  try {
    const newStatus = permission.status === 'active' ? 'inactive' : 'active'
    await updatePermission(permission.id, { status: newStatus })
    permission.status = newStatus
    ElMessage.success(`权限"${permission.name}"状态已更新`)
    emit('permission-updated', permission)
  } catch (error) {
    ElMessage.error('更新权限状态失败')
  }
}

const batchEnable = async () => {
  if (selectedItems.value.length === 0) {
    ElMessage.warning('请先选择要启用的权限')
    return
  }
  
  try {
    batchLoading.value.enable = true
    const ids = selectedItems.value.map(item => item.id)
    await batchUpdatePermissions(ids, { status: 'active' })
    
    // 更新本地状态
    selectedItems.value.forEach(item => {
      item.status = 'active'
    })
    
    ElMessage.success(`已启用 ${selectedItems.value.length} 个权限`)
    emit('permissions-updated', selectedItems.value)
    
  } catch (error) {
    ElMessage.error('批量启用失败')
  } finally {
    batchLoading.value.enable = false
  }
}

const batchDisable = async () => {
  if (selectedItems.value.length === 0) {
    ElMessage.warning('请先选择要禁用的权限')
    return
  }
  
  try {
    batchLoading.value.disable = true
    const ids = selectedItems.value.map(item => item.id)
    await batchUpdatePermissions(ids, { status: 'inactive' })
    
    // 更新本地状态
    selectedItems.value.forEach(item => {
      item.status = 'inactive'
    })
    
    ElMessage.success(`已禁用 ${selectedItems.value.length} 个权限`)
    emit('permissions-updated', selectedItems.value)
    
  } catch (error) {
    ElMessage.error('批量禁用失败')
  } finally {
    batchLoading.value.disable = false
  }
}

const batchCopy = () => {
  if (selectedItems.value.length === 0) {
    ElMessage.warning('请先选择要复制的权限')
    return
  }
  
  showBatchCopyDialog.value = true
}

const confirmBatchCopy = async () => {
  try {
    await batchCopyFormRef.value.validate()
    
    batchLoading.value.copy = true
    const copyPromises = selectedItems.value.map(async (permission) => {
      const newName = generateCopyName(permission.name)
      const newCode = batchCopyForm.value.copyOptions.includes('copyCode') 
        ? generateCopyName(permission.code) 
        : `${permission.code}_copy`
      
      const copyData = {
        name: newName,
        code: newCode,
        type: permission.type,
        category: permission.category,
        description: batchCopyForm.value.copyOptions.includes('copyDescription') 
          ? permission.description 
          : `${permission.description} (复制)`,
        status: batchCopyForm.value.copyOptions.includes('status') ? 'active' : 'inactive',
        tags: batchCopyForm.value.copyOptions.includes('copyTags') 
          ? [...(permission.tags || [])] 
          : []
      }
      
      return await copyPermission(permission.id, copyData)
    })
    
    const newPermissions = await Promise.all(copyPromises)
    
    ElMessage.success(`已复制 ${selectedItems.value.length} 个权限`)
    emit('permissions-updated', newPermissions)
    showBatchCopyDialog.value = false
    
  } catch (error) {
    if (error.message) {
      ElMessage.error('批量复制失败')
    }
  } finally {
    batchLoading.value.copy = false
  }
}

const generateCopyName = (originalName) => {
  const { namingRule, prefix, suffix, searchText, replaceText } = batchCopyForm.value
  
  switch (namingRule) {
    case 'prefix':
      return `${prefix}${originalName}`
    case 'suffix':
      return `${originalName}${suffix}`
    case 'replace':
      return originalName.replace(new RegExp(searchText, 'g'), replaceText)
    default:
      return `${originalName}_copy`
  }
}

const batchEdit = () => {
  if (selectedItems.value.length === 0) {
    ElMessage.warning('请先选择要编辑的权限')
    return
  }
  
  showBatchEditDialog.value = true
}

const confirmBatchEdit = async () => {
  try {
    batchLoading.value.edit = true
    
    const updated_ata = {}
    if (batchEditForm.value.type) updated_ata.type = batchEditForm.value.type
    if (batchEditForm.value.category) updated_ata.category = batchEditForm.value.category
    if (batchEditForm.value.enabled !== null) {
      updated_ata.status = batchEditForm.value.enabled ? 'active' : 'inactive'
    }
    if (batchEditForm.value.tags.length > 0) updated_ata.tags = batchEditForm.value.tags
    
    const ids = selectedItems.value.map(item => item.id)
    await batchUpdatePermissions(ids, updated_ata)
    
    // 更新本地状态
    selectedItems.value.forEach(item => {
      if (updated_ata.type) item.type = updated_ata.type
      if (updated_ata.category) item.category = updated_ata.category
      if (updated_ata.status) item.status = updated_ata.status
      if (updated_ata.tags) item.tags = updated_ata.tags
    })
    
    ElMessage.success(`已更新 ${selectedItems.value.length} 个权限`)
    emit('permissions-updated', selectedItems.value)
    showBatchEditDialog.value = false
    
    // 重置表单
    batchEditForm.value = {
      type: null,
      category: null,
      enabled: null,
      tags: [],
      remark: ''
    }
    
  } catch (error) {
    ElMessage.error('批量编辑失败')
  } finally {
    batchLoading.value.edit = false
  }
}

const batchDelete = async () => {
  if (selectedItems.value.length === 0) {
    ElMessage.warning('请先选择要删除的权限')
    return
  }
  
  // 检查是否包含系统权限
  const systemPermissions = selectedItems.value.filter(item => item.isSystem)
  if (systemPermissions.length > 0 && !hasPermission('permission:system')) {
    ElMessage.error('选中的权限包含系统权限，无法删除')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedItems.value.length} 个权限吗？此操作不可撤销。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    batchLoading.value.delete = true
    const ids = selectedItems.value.map(item => item.id)
    await batchDeletePermissions(ids)
    
    ElMessage.success(`已删除 ${selectedItems.value.length} 个权限`)
    emit('permissions-updated', selectedItems.value)
    
    // 清空选择
    selectedItems.value = []
    tableRef.value.clearSelection()
    
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败')
    }
  } finally {
    batchLoading.value.delete = false
  }
}

const handleBatchCommand = (command) => {
  switch (command) {
    case 'export':
      exportSelected()
      break
    case 'move':
      showBatchMoveDialog.value = true
      break
    case 'assign':
      batchAssignRoles()
      break
    case 'tag':
      batchManageTags()
      break
    case 'clear':
      clearSelection()
      break
  }
}

const exportSelected = () => {
  if (selectedItems.value.length === 0) {
    ElMessage.warning('请先选择要导出的权限')
    return
  }
  
  const data = selectedItems.value.map(item => ({
    名称: item.name,
    代码: item.code,
    类型: getPermissionTypeLabel(item.type),
    分类: getCategoryLabel(item.category),
    状态: item.status === 'active' ? '启用' : '禁用',
    描述: item.description,
    创建时间: formatDate(item.created_at)
  }))
  
  const csv = convertToCSV(data)
  downloadCSV(csv, `权限数据_${new Date().toISOString().slice(0, 10)}.csv`)
  
  ElMessage.success('权限数据已导出')
}

const convertToCSV = (data) => {
  if (data.length === 0) return ''
  
  const headers = Object.keys(data[0])
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
  ].join('\n')
  
  return csvContent
}

const downloadCSV = (csv, filename) => {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const confirmBatchMove = async () => {
  if (!batchMoveForm.value.targetCategory) {
    ElMessage.warning('请选择目标分类')
    return
  }
  
  try {
    batchLoading.value.move = true
    
    const updateData = {
      category: batchMoveForm.value.targetCategory
    }
    
    const ids = selectedItems.value.map(item => item.id)
    await batchUpdatePermissions(ids, updateData)
    
    // 更新本地状态
    selectedItems.value.forEach(item => {
      item.category = batchMoveForm.value.targetCategory
    })
    
    ElMessage.success(`已移动 ${selectedItems.value.length} 个权限到 ${getCategoryLabel(batchMoveForm.value.targetCategory)}`)
    emit('permissions-updated', selectedItems.value)
    showBatchMoveDialog.value = false
    
  } catch (error) {
    ElMessage.error('批量移动失败')
  } finally {
    batchLoading.value.move = false
  }
}

const batchAssignRoles = () => {
  ElMessage.info('批量分配角色功能开发中...')
}

const batchManageTags = () => {
  ElMessage.info('批量标签管理功能开发中...')
}

const clearSelection = () => {
  selectedItems.value = []
  tableRef.value.clearSelection()
  ElMessage.success('已清空选择')
}

const viewPermission = (permission) => {
  emit('view-permission', permission)
}

const editPermission = (permission) => {
  emit('edit-permission', permission)
}

const deletePermission = async (permission) => {
  if (permission.isSystem && !hasPermission('permission:system')) {
    ElMessage.error('系统权限无法删除')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要删除权限"${permission.name}"吗？此操作不可撤销。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await deletePermissionApi(permission.id)
    ElMessage.success('权限删除成功')
    emit('permission-deleted', permission)
    
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除权限失败')
    }
  }
}

// 工具方法
const getPermissionIcon = (type) => {
  const icons = {
    page: View,
    action: Edit,
    data: DataAnalysis,
    system: Setting,
    user: User,
    document: Document
  }
  return icons[type] || Lock
}

const getPermissionTypeLabel = (type) => {
  const labels = {
    page: '页面',
    action: '操作',
    data: '数据',
    system: '系统',
    user: '用户',
    document: '文档'
  }
  return labels[type] || '未知'
}

const getPermissionTypeTag = (type) => {
  const tags = {
    page: 'primary',
    action: 'success',
    data: 'warning',
    system: 'danger',
    user: 'info',
    document: ''
  }
  return tags[type] || ''
}

const getCategoryLabel = (category) => {
  const labels = {
    user: '用户管理',
    role: '角色管理',
    permission: '权限管理',
    project: '项目管理',
    task: '任务管理',
    document: '文档管理',
    system: '系统设置'
  }
  return labels[category] || '其他'
}

const getCategoryColor = (category) => {
  const colors = {
    user: '#409EFF',
    role: '#67C23A',
    permission: '#E6A23C',
    project: '#F56C6C',
    task: '#909399',
    document: '#606266',
    system: '#F56C6C'
  }
  return colors[category] || '#909399'
}

const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleString('zh-CN')
}

const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
}

const handleCurrentChange = (page) => {
  currentPage.value = page
}

// 监听选择变化
watch(selectedItems, () => {
  updateSelectAllState()
}, { deep: true })

// 监听分页数据变化，更新选择状态
watch(paginatedPermissions, () => {
  nextTick(() => {
    updateSelectAllState()
  })
})
</script>

<style scoped>
/* 样式已分离到 BatchPermissionOperations.module.scss */
</style>