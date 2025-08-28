<template>
  <el-dialog
    v-model="visible"
    title="鐢ㄦ埛瑙掕壊绠＄悊"
    width="800px"
    :before-close="handleClose"
  >
    <div class="user-role-dialog">
      <div class="user-info" v-if="user">
        <el-card>
          <div class="user-header">
            <el-avatar :size="50" :src="user.avatar" />
            <div class="user-details">
              <h3>{{ user.username }}</h3>
              <p>{{ user.email }}</p>
              <el-tag v-if="user.status" :type="user.status === 'active' ? 'success' : 'danger'">
                {{ user.status === 'active' ? '娲昏穬' : '绂佺敤' }}
              </el-tag>
            </div>
          </div>
        </el-card>
      </div>

      <div class="role-management">
        <div class="section-header">
          <h4>瑙掕壊鍒嗛厤</h4>
          <el-button type="primary" size="small" @click="showAddRole = true">
            娣诲姞瑙掕壊
          </el-button>
        </div>

        <div class="current-roles">
          <h5>褰撳墠瑙掕壊</h5>
          <div v-if="currentRoles.length > 0" class="role-list">
            <el-tag
              v-for="role in currentRoles"
              :key="role.id"
              :type="getRoleTagType(role.type)"
              closable
              :disable-transitions="false"
              @close="handleRemoveRole(role)"
              class="role-tag"
            >
              {{ role.name }}
              <el-tooltip v-if="role.description" :content="role.description" placement="top">
                <el-icon class="role-info"><InfoFilled /></el-icon>
              </el-tooltip>
            </el-tag>
          </div>
          <el-empty v-else description="璇ョ敤鎴锋殏鏃犺鑹? :image-size="80" />
        </div>

        <div class="role-permissions" v-if="rolePermissions.length > 0">
          <h5>瑙掕壊鏉冮檺棰勮</h5>
          <el-collapse v-model="activeCollapse">
            <el-collapse-item
              v-for="role in currentRoles"
              :key="role.id"
              :title="`${role.name} (${getRolePermissionCount(role.id)} 涓潈闄?`"
              :name="role.id"
            >
              <div class="permission-grid">
                <el-tag
                  v-for="permission in getRolePermissions(role.id)"
                  :key="permission.id"
                  size="small"
                  class="permission-tag"
                >
                  {{ permission.name }}
                </el-tag>
              </div>
            </el-collapse-item>
          </el-collapse>
        </div>
      </div>
    </div>

    <!-- 娣诲姞瑙掕壊瀵硅瘽妗?-->
    <el-dialog
      v-model="showAddRole"
      title="娣诲姞瑙掕壊"
      width="500px"
      append-to-body
    >
      <div class="add-role-content">
        <el-input
          v-model="roleSearchText"
          placeholder="鎼滅储瑙掕壊"
          prefix-icon="Search"
          clearable
          @input="handleRoleSearch"
        />
        
        <div class="available-roles">
          <el-checkbox-group v-model="selectedRoleIds">
            <div
              v-for="role in filteredAvailableRoles"
              :key="role.id"
              class="role-item"
            >
              <el-checkbox :label="role.id">
                <div class="role-content">
                  <div class="role-main">
                    <span class="role-name">{{ role.name }}</span>
                    <el-tag :type="getRoleTagType(role.type)" size="small">
                      {{ getRoleTypeLabel(role.type) }}
                    </el-tag>
                  </div>
                  <div class="role-description" v-if="role.description">
                    {{ role.description }}
                  </div>
                </div>
              </el-checkbox>
            </div>
          </el-checkbox-group>
        </div>
      </div>
      
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showAddRole = false">鍙栨秷</el-button>
          <el-button 
            type="primary" 
            :loading="loading" 
            :disabled="selectedRoleIds.length === 0"
            @click="handleAddRoles"
          >
            娣诲姞瑙掕壊 ({{ selectedRoleIds.length }})
          </el-button>
        </div>
      </template>
    </el-dialog>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">鍏抽棴</el-button>
        <el-button type="primary" :loading="loading" @click="handleSave">
          淇濆瓨鏇存敼
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { InfoFilled, Search } from '@element-plus/icons-vue'
import type { User } from '@/types/user'
import type { Role } from '@/types/role'
import type { Permission } from '@/types/permission'

interface Props {
  visible: boolean
  user?: User
  currentRoles: Role[]
  availableRoles: Role[]
  rolePermissions: Array<{ roleId: string; permissions: Permission[] }>
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  loading: false
})

const emit = defineEmits<{
  'update:visible': [visible: boolean]
  addRoles: [userId: string, roleIds: string[]]
  removeRole: [userId: string, roleId: string]
  save: [userId: string, roleIds: string[]]
  close: []
}>()

const showAddRole = ref(false)
const roleSearchText = ref('')
const selectedRoleIds = ref<string[]>([])
const activeCollapse = ref<string[]>([])

const filteredAvailableRoles = computed(() => {
  const currentRoleIds = props.currentRoles.map(r => r.id)
  let available = props.availableRoles.filter(role => !currentRoleIds.includes(role.id))
  
  if (roleSearchText.value) {
    const searchText = roleSearchText.value.toLowerCase()
    available = available.filter(role => 
      role.name.toLowerCase().includes(searchText) ||
      (role.description && role.description.toLowerCase().includes(searchText))
    )
  }
  
  return available
})

const getRoleTagType = (type: string) => {
  const typeMap: Record<string, string> = {
    super_admin: 'danger',
    admin: 'danger',
    manager: 'warning',
    member: 'success',
    user: 'info',
    guest: 'info'
  }
  return typeMap[type] || 'info'
}

const getRoleTypeLabel = (type: string) => {
  const labelMap: Record<string, string> = {
    super_admin: '瓒呯骇绠＄悊鍛?,
    admin: '绯荤粺绠＄悊鍛?,
    manager: '绠＄悊鑰?,
    member: '鏅€氭垚鍛?,
    user: '鏅€氱敤鎴?,
    guest: '璁垮'
  }
  return labelMap[type] || type
}

const getRolePermissions = (roleId: string) => {
  const rolePermission = props.rolePermissions.find(rp => rp.roleId === roleId)
  return rolePermission?.permissions || []
}

const getRolePermissionCount = (roleId: string) => {
  return getRolePermissions(roleId).length
}

const handleRoleSearch = () => {
  // 鎼滅储閫昏緫宸插湪璁＄畻灞炴€т腑澶勭悊
}

const handleAddRoles = async () => {
  if (!props.user || selectedRoleIds.value.length === 0) return
  
  try {
    emit('addRoles', props.user.id, selectedRoleIds.value)
    showAddRole.value = false
    selectedRoleIds.value = []
    roleSearchText.value = ''
  } catch (error) {
    ElMessage.error('娣诲姞瑙掕壊澶辫触')
  }
}

const handleRemoveRole = async (role: Role) => {
  if (!props.user) return
  
  try {
    await ElMessageBox.confirm(
      `纭畾瑕佺Щ闄よ鑹?"${role.name}" 鍚楋紵`,
      '纭绉婚櫎',
      {
        confirmButtonText: '纭畾',
        cancelButtonText: '鍙栨秷',
        type: 'warning'
      }
    )
    
    emit('removeRole', props.user.id, role.id)
  } catch {
    // 鐢ㄦ埛鍙栨秷鎿嶄綔
  }
}

const handleSave = () => {
  if (!props.user) return
  
  const roleIds = props.currentRoles.map(role => role.id)
  emit('save', props.user.id, roleIds)
}

const handleClose = () => {
  emit('update:visible', false)
  emit('close')
}

// 閲嶇疆鐘舵€?
watch(() => props.visible, (visible) => {
  if (!visible) {
    showAddRole.value = false
    selectedRoleIds.value = []
    roleSearchText.value = ''
    activeCollapse.value = []
  }
})
</script>

<style scoped>
.user-role-dialog {
  max-height: 600px;
  overflow-y: auto;
}

.user-info {
  margin-bottom: 20px;
}

.user-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-details h3 {
  margin: 0 0 4px 0;
  font-size: 18px;
}

.user-details p {
  margin: 0 0 8px 0;
  color: #666;
  font-size: 14px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header h4 {
  margin: 0;
  color: #333;
}

.current-roles {
  margin-bottom: 20px;
}

.current-roles h5 {
  margin: 0 0 12px 0;
  color: #666;
  font-size: 14px;
}

.role-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.role-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
}

.role-info {
  font-size: 12px;
  opacity: 0.7;
}

.role-permissions h5 {
  margin: 0 0 12px 0;
  color: #666;
  font-size: 14px;
}

.permission-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.permission-tag {
  margin: 2px;
}

.add-role-content {
  max-height: 400px;
}

.available-roles {
  margin-top: 16px;
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 8px;
}

.role-item {
  padding: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.role-item:last-child {
  border-bottom: none;
}

.role-content {
  margin-left: 8px;
}

.role-main {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.role-name {
  font-weight: 500;
  color: #333;
}

.role-description {
  font-size: 12px;
  color: #666;
  line-height: 1.4;
}

.dialog-footer {
  text-align: right;
}

:deep(.el-collapse-item__header) {
  font-size: 14px;
}

:deep(.el-checkbox__label) {
  width: 100%;
}
</style>
</style>
