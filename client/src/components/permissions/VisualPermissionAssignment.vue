<template>
  <div :class="styles['visual-permission-assignment']">
    <!-- 头部区域 -->
    <div :class="styles['header-section']">
      <div :class="styles['title-area']">
        <h2>可视化权限分配</h2>
        <p>直观配置用户和角色的权限分配</p>
      </div>
      <div :class="styles['action-buttons']">
        <el-button type="primary" :icon="Refresh" @click="refreshData">刷新</el-button>
        <el-button type="success" :icon="Check" @click="saveAllChanges" :loading="saving">保存更改</el-button>
        <el-button :icon="Download" @click="exportConfig">导出配置</el-button>
      </div>
    </div>

    <!-- 筛选和搜索区域 -->
    <div :class="styles['filter-section']">
      <div :class="styles['search-area']">
        <el-input
          v-model="searchQuery"
          placeholder="搜索用户、角色或权限..."
          :prefix-icon="Search"
          clearable
          @input="handleSearch"
        />
      </div>
      <div :class="styles['filter-controls']">
        <el-select v-model="selectedRole" placeholder="选择角色" clearable @change="handleRoleFilter">
          <el-option label="全部角色" value="" />
          <el-option
            v-for="role in roles"
            :key="role.id"
            :label="role.name"
            :value="role.id"
          />
        </el-select>
        <el-select v-model="selectedPermissionType" placeholder="权限类型" clearable @change="handleTypeFilter">
          <el-option label="全部类型" value="" />
          <el-option label="页面权限" value="page" />
          <el-option label="操作权限" value="action" />
          <el-option label="数据权限" value="data" />
          <el-option label="API权限" value="api" />
          <el-option label="菜单权限" value="menu" />
          <el-option label="按钮权限" value="button" />
        </el-select>
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div :class="styles['main-content']">
      <!-- 左侧：用户/角色列表 -->
      <div :class="styles['entity-panel']">
        <div :class="styles['panel-header']">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
            <el-tab-pane label="用户" name="users">
              <template #label>
                <span><el-icon><User /></el-icon> 用户 ({{ filteredUsers.length }})</span>
              </template>
            </el-tab-pane>
            <el-tab-pane label="角色" name="roles">
              <template #label>
                <span><el-icon><UserFilled /></el-icon> 角色 ({{ filteredRoles.length }})</span>
              </template>
            </el-tab-pane>
          </el-tabs>
        </div>
        
        <div :class="styles['entity-list']">
          <!-- 用户列表 -->
          <div v-if="activeTab === 'users'" :class="styles['user-list']">
            <div
              v-for="user in filteredUsers"
              :key="user.id"
              :class="[styles['entity-item'], { [styles.selected]: selectedEntity?.id === user.id && selectedEntity?.type === 'user' }]"
              @click="selectEntity(user, 'user')"
            >
              <div :class="styles['entity-avatar']">
                <el-avatar :size="40" :src="user.avatar">
                  <el-icon><User /></el-icon>
                </el-avatar>
              </div>
              <div :class="styles['entity-info']">
                <div :class="styles['entity-name']">{{ user.username }}</div>
                <div :class="styles['entity-meta']">{{ user.email }}</div>
                <div :class="styles['entity-status']">
                  <el-tag :type="user.is_active ? 'success' : 'danger'" size="small">
                    {{ user.is_active ? '激活' : '禁用' }}
                  </el-tag>
                  <span :class="styles['permission-count']">{{ getUserPermissionCount(user.id) }} 个权限</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 角色列表 -->
          <div v-if="activeTab === 'roles'" :class="styles['role-list']">
            <div
              v-for="role in filteredRoles"
              :key="role.id"
              :class="[styles['entity-item'], { [styles.selected]: selectedEntity?.id === role.id && selectedEntity?.type === 'role' }]"
              @click="selectEntity(role, 'role')"
            >
              <div :class="styles['entity-avatar']">
                <el-icon :size="40" :color="getRoleColor(role.name)">
                  <UserFilled />
                </el-icon>
              </div>
              <div :class="styles['entity-info']">
                <div :class="styles['entity-name']">{{ role.name }}</div>
                <div :class="styles['entity-meta']">{{ role.description }}</div>
                <div :class="styles['entity-status']">
                  <el-tag :type="role.is_active ? 'success' : 'danger'" size="small">
                    {{ role.is_active ? '激活' : '禁用' }}
                  </el-tag>
                  <span :class="styles['permission-count']">{{ getRolePermissionCount(role.id) }} 个权限</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：权限配置区域 -->
      <div :class="styles['permission-panel']">
        <div v-if="!selectedEntity" :class="styles['empty-state']">
          <el-empty description="请选择用户或角色以配置权限">
            <el-icon :size="64" color="#c0c4cc"><Setting /></el-icon>
          </el-empty>
        </div>

        <div v-else :class="styles['permission-config']">
          <!-- 选中实体信息 -->
          <div :class="styles['selected-entity-info']">
            <div :class="styles['entity-header']">
              <div :class="styles['entity-avatar']">
                <el-avatar v-if="selectedEntity.type === 'user'" :size="50" :src="selectedEntity.avatar">
                  <el-icon><User /></el-icon>
                </el-avatar>
                <el-icon v-else :size="50" :color="getRoleColor(selectedEntity.name)">
                  <UserFilled />
                </el-icon>
              </div>
              <div :class="styles['entity-details']">
                <h3>{{ selectedEntity.type === 'user' ? selectedEntity.username : selectedEntity.name }}</h3>
                <p>{{ selectedEntity.type === 'user' ? selectedEntity.email : selectedEntity.description }}</p>
                <div :class="styles['entity-tags']">
                  <el-tag :type="selectedEntity.is_active ? 'success' : 'danger'" size="small">
                    {{ selectedEntity.is_active ? '激活' : '禁用' }}
                  </el-tag>
                  <el-tag type="info" size="small">
                    {{ selectedEntity.type === 'user' ? '用户' : '角色' }}
                  </el-tag>
                </div>
              </div>
            </div>
            
            <!-- 快速操作 -->
            <div :class="styles['quick-actions']">
              <el-button size="small" @click="selectAllPermissions">全选</el-button>
              <el-button size="small" @click="clearAllPermissions">清空</el-button>
              <el-button size="small" @click="copyFromTemplate">从模板复制</el-button>
            </div>
          </div>

          <!-- 权限树形结构 -->
          <div :class="styles['permission-tree-container']">
            <div :class="styles['tree-header']">
              <h4>权限配置</h4>
              <div :class="styles['tree-stats']">
                <span>已选择: {{ selectedPermissions.length }} / {{ totalPermissions }}</span>
                <el-progress
                  :percentage="Math.round((selectedPermissions.length / totalPermissions) * 100)"
                  :stroke-width="6"
                  :show-text="false"
                />
              </div>
            </div>

            <!-- 权限分类展示 -->
            <div :class="styles['permission-categories']">
              <el-collapse v-model="activeCategories" accordion>
                <el-collapse-item
                  v-for="category in permissionCategories"
                  :key="category.type"
                  :name="category.type"
                >
                  <template #title>
                    <div :class="styles['category-title']">
                      <el-icon :color="category.color">
                        <component :is="category.icon" />
                      </el-icon>
                      <span>{{ category.name }}</span>
                      <el-tag size="small" type="info">{{ category.permissions.length }}</el-tag>
                      <div :class="styles['category-progress']">
                        <el-progress
                          :percentage="getCategoryProgress(category.type)"
                          :stroke-width="4"
                          :show-text="false"
                        />
                      </div>
                    </div>
                  </template>
                  
                  <div :class="styles['permission-records']">
                    <div
                      v-for="permission in category.permissions"
                      :key="permission.id"
                      :class="styles['permission-item']"
                    >
                      <el-checkbox
                        :model-value="isPermissionSelected(permission.id)"
                        @change="togglePermission(permission.id, $event)"
                      >
                        <div :class="styles['permission-content']">
                          <div :class="styles['permission-main']">
                            <span :class="styles['permission-name']">{{ permission.name }}</span>
                            <code :class="styles['permission-code']">{{ permission.code }}</code>
                          </div>
                          <div :class="styles['permission-meta']">
                            <span :class="styles['permission-description']">{{ permission.description }}</span>
                            <el-tag
                              v-if="permission.is_system"
                              type="warning"
                              size="small"
                              :class="styles['system-tag']"
                            >
                              系统
                            </el-tag>
                          </div>
                        </div>
                      </el-checkbox>
                    </div>
                  </div>
                </el-collapse-item>
              </el-collapse>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部操作区域 -->
    <div v-if="hasChanges" :class="styles['footer-actions']">
      <div :class="styles['changes-summary']">
        <el-icon color="#e6a23c"><Warning /></el-icon>
        <span>检测到 {{ changesCount }} 项更改</span>
      </div>
      <div :class="styles['action-buttons']">
        <el-button @click="discardChanges">放弃更改</el-button>
        <el-button type="primary" @click="saveAllChanges" :loading="saving">
          保存所有更改
        </el-button>
      </div>
    </div>

    <!-- 模板选择对话框 -->
    <el-dialog
      v-model="showTemplateDialog"
      title="选择权限模板"
      width="600px"
    >
      <div :class="styles['template-list']">
        <div
          v-for="template in permissionTemplates"
          :key="template.id"
          :class="[styles['template-item'], { [styles.selected]: selectedTemplate?.id === template.id }]"
          @click="selectedTemplate = template"
        >
          <div :class="styles['template-info']">
            <h4>{{ template.name }}</h4>
            <p>{{ template.description }}</p>
            <div :class="styles['template-stats']">
              <el-tag size="small">{{ template.permissions.length }} 个权限</el-tag>
              <el-tag type="success" size="small">{{ template.usage_count }} 次使用</el-tag>
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <div :class="styles['dialog-footer']">
          <el-button @click="showTemplateDialog = false">取消</el-button>
          <el-button
            type="primary"
            @click="applyTemplate"
            :disabled="!selectedTemplate"
          >
            应用模板
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  User,
  UserFilled,
  Search,
  Refresh,
  Check,
  Download,
  Setting,
  Warning,
  View,
  Edit,
  Delete,
  Lock,
  Unlock,
  Document,
  Menu,
  Operation,
  DataAnalysis,
  Connection,
  Tools
} from '@element-plus/icons-vue'
import { usePermission } from '@/hooks/usePermission'
import { useOptimizedRoleManagement } from '@/composables/useOptimizedRoleManagement'
import { usePermissionCache } from '@/composables/usePermissionCache'
import styles from '@/styles/permissions/VisualPermissionAssignment.module.scss'

// Props
const props = defineProps({
  initialEntity: {
    type: Object,
    default: null
  },
  initialEntityType: {
    type: String,
    default: 'user',
    validator: (value) => ['user', 'role'].includes(value)
  }
})

// Emits
const emit = defineEmits([
  'permission-changed',
  'entity-selected',
  'changes-saved'
])

// Composables
const { hasPermission } = usePermission()
const {
  users,
  roles,
  permissions,
  loading,
  fetchUsers,
  fetchRoles,
  fetchPermissions,
  updateUserPermissions,
  updateRolePermissions
} = useOptimizedRoleManagement()
const { getCachedPermissions, setCachedPermissions } = usePermissionCache()

// 响应式数据
const searchQuery = ref('')
const selectedRole = ref('')
const selectedPermissionType = ref('')
const activeTab = ref('users')
const selectedEntity = ref(null)
const selectedPermissions = ref([])
const originalPermissions = ref([])
const saving = ref(false)
const activeCategories = ref(['page'])
const showTemplateDialog = ref(false)
const selectedTemplate = ref(null)

// 权限模板数据
const permissionTemplates = ref([
  {
    id: 1,
    name: '管理员模板',
    description: '包含所有系统管理权限',
    permissions: [],
    usage_count: 15
  },
  {
    id: 2,
    name: '普通用户模板',
    description: '基础的查看和操作权限',
    permissions: [],
    usage_count: 45
  },
  {
    id: 3,
    name: '项目经理模板',
    description: '项目管理相关权限',
    permissions: [],
    usage_count: 8
  }
])

// 计算属性
const filteredUsers = computed(() => {
  let filtered = users.value
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(user => 
      user.username.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query)
    )
  }
  
  if (selectedRole.value) {
    filtered = filtered.filter(user => 
      user.roles?.some(role => role.id === selectedRole.value)
    )
  }
  
  return filtered
})

const filteredRoles = computed(() => {
  let filtered = roles.value
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(role => 
      role.name.toLowerCase().includes(query) ||
      role.description.toLowerCase().includes(query)
    )
  }
  
  return filtered
})

const permissionCategories = computed(() => {
  const categories = [
    { type: 'page', name: '页面权限', icon: 'View', color: '#409eff', permissions: [] },
    { type: 'action', name: '操作权限', icon: 'Operation', color: '#67c23a', permissions: [] },
    { type: 'data', name: '数据权限', icon: 'DataAnalysis', color: '#e6a23c', permissions: [] },
    { type: 'api', name: 'API权限', icon: 'Connection', color: '#f56c6c', permissions: [] },
    { type: 'menu', name: '菜单权限', icon: 'Menu', color: '#909399', permissions: [] },
    { type: 'button', name: '按钮权限', icon: 'Tools', color: '#606266', permissions: [] }
  ]
  
  let filteredPermissions = permissions.value
  
  if (selectedPermissionType.value) {
    filteredPermissions = filteredPermissions.filter(p => p.type === selectedPermissionType.value)
  }
  
  categories.forEach(category => {
    category.permissions = filteredPermissions.filter(p => p.type === category.type)
  })
  
  return categories.filter(category => category.permissions.length > 0)
})

const totalPermissions = computed(() => {
  return permissionCategories.value.reduce((total, category) => total + category.permissions.length, 0)
})

const hasChanges = computed(() => {
  return JSON.stringify(selectedPermissions.value.sort()) !== JSON.stringify(originalPermissions.value.sort())
})

const changesCount = computed(() => {
  const current = new Set(selectedPermissions.value)
  const original = new Set(originalPermissions.value)
  
  const added = [...current].filter(id => !original.has(id))
  const removed = [...original].filter(id => !current.has(id))
  
  return added.length + removed.length
})

// 方法
const refreshData = async () => {
  try {
    await Promise.all([
      fetchUsers(),
      fetchRoles(),
      fetchPermissions()
    ])
    ElMessage.success('数据刷新成功')
  } catch (error) {
    ElMessage.error('数据刷新失败')
  }
}

const handleSearch = () => {
  // 搜索逻辑已在计算属性中处理
}

const handleRoleFilter = () => {
  // 角色筛选逻辑已在计算属性中处理
}

const handleTypeFilter = () => {
  // 类型筛选逻辑已在计算属性中处理
}

const handleTabChange = (tabName) => {
  activeTab.value = tabName
  selectedEntity.value = null
  selectedPermissions.value = []
  originalPermissions.value = []
}

const selectEntity = async (entity, type) => {
  if (hasChanges.value) {
    try {
      await ElMessageBox.confirm(
        '当前有未保存的更改，是否保存？',
        '确认',
        {
          confirmButtonText: '保存',
          cancelButtonText: '放弃',
          type: 'warning'
        }
      )
      await saveAllChanges()
    } catch {
      // 用户选择放弃更改
    }
  }
  
  selectedEntity.value = { ...entity, type }
  await loadEntityPermissions(entity.id, type)
  
  emit('entity-selected', { entity, type })
}

const loadEntityPermissions = async (entityId, entityType) => {
  try {
    let entityPermissions = []
    
    if (entityType === 'user') {
      const user = users.value.find(u => u.id === entityId)
      entityPermissions = user?.permissions || []
    } else {
      const role = roles.value.find(r => r.id === entityId)
      entityPermissions = role?.permissions || []
    }
    
    selectedPermissions.value = entityPermissions.map(p => p.id)
    originalPermissions.value = [...selectedPermissions.value]
  } catch (error) {
    ElMessage.error('加载权限失败')
  }
}

const isPermissionSelected = (permissionId) => {
  return selectedPermissions.value.includes(permissionId)
}

const togglePermission = (permissionId, checked) => {
  if (checked) {
    if (!selectedPermissions.value.includes(permissionId)) {
      selectedPermissions.value.push(permissionId)
    }
  } else {
    const index = selectedPermissions.value.indexOf(permissionId)
    if (index > -1) {
      selectedPermissions.value.splice(index, 1)
    }
  }
  
  emit('permission-changed', {
    entity: selectedEntity.value,
    permissionId,
    checked
  })
}

const selectAllPermissions = () => {
  const allpermission_ids = permissionCategories.value
    .flatMap(category => category.permissions)
    .map(p => p.id)
  selectedPermissions.value = [...allpermission_ids]
}

const clearAllPermissions = () => {
  selectedPermissions.value = []
}

const copyFromTemplate = () => {
  showTemplateDialog.value = true
}

const applyTemplate = () => {
  if (selectedTemplate.value) {
    selectedPermissions.value = [...selectedTemplate.value.permissions]
    showTemplateDialog.value = false
    ElMessage.success(`已应用模板：${selectedTemplate.value.name}`)
  }
}

const getCategoryProgress = (categoryType) => {
  const category = permissionCategories.value.find(c => c.type === categoryType)
  if (!category || category.permissions.length === 0) return 0
  
  const selectedCount = category.permissions.filter(p => 
    selectedPermissions.value.includes(p.id)
  ).length
  
  return Math.round((selectedCount / category.permissions.length) * 100)
}

const getUserPermissionCount = (userId) => {
  const user = users.value.find(u => u.id === userId)
  return user?.permissions?.length || 0
}

const getRolePermissionCount = (roleId) => {
  const role = roles.value.find(r => r.id === roleId)
  return role?.permissions?.length || 0
}

const getRoleColor = (roleName) => {
  const colors = {
    '管理员': '#f56c6c',
    '项目经理': '#e6a23c',
    '开发者': '#67c23a',
    '测试员': '#409eff',
    '普通用户': '#909399'
  }
  return colors[roleName] || '#606266'
}

const saveAllChanges = async () => {
  if (!selectedEntity.value || !hasChanges.value) return
  
  saving.value = true
  
  try {
    const { id, type } = selectedEntity.value
    
    if (type === 'user') {
      await updateUserPermissions(id, selectedPermissions.value)
    } else {
      await updateRolePermissions(id, selectedPermissions.value)
    }
    
    originalPermissions.value = [...selectedPermissions.value]
    
    // 更新缓存
    setCachedPermissions(`${type}_${id}`, selectedPermissions.value)
    
    ElMessage.success('权限保存成功')
    emit('changes-saved', {
      entity: selectedEntity.value,
      permissions: selectedPermissions.value
    })
  } catch (error) {
    ElMessage.error('权限保存失败')
  } finally {
    saving.value = false
  }
}

const discardChanges = () => {
  selectedPermissions.value = [...originalPermissions.value]
  ElMessage.info('已放弃更改')
}

const exportConfig = () => {
  const config = {
    entity: selectedEntity.value,
    permissions: selectedPermissions.value,
    timestamp: new Date().toISOString()
  }
  
  const blob = new Blob([JSON.stringify(config, null, 2)], {
    type: 'application/json'
  })
  
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `permission-config-${selectedEntity.value?.type}-${selectedEntity.value?.id}.json`
  a.click()
  
  URL.revokeObjectURL(url)
  ElMessage.success('配置导出成功')
}

// 生命周期
onMounted(async () => {
  await refreshData()
  
  // 如果有初始实体，自动选择
  if (props.initialEntity) {
    await nextTick()
    selectEntity(props.initialEntity, props.initialEntityType)
  }
})

// 监听器
watch(() => props.initialEntity, (newEntity) => {
  if (newEntity) {
    selectEntity(newEntity, props.initialEntityType)
  }
})
</script>