<template>
  <div class="permission-demo">
    <el-card class="demo-card">
      <template #header>
        <div class="card-header">
          <span>权限数据展示</span>
          <el-button type="primary" @click="refreshData">刷新数据</el-button>
        </div>
      </template>

      <el-tabs v-model="activeTab" type="card">
        <!-- 完整权限列表 -->
        <el-tab-pane label="完整权限" name="full">
          <div class="demo-section">
            <h3>完整权限列表 ({{ fullPermissions.length }} 条)</h3>
            <el-table :data="fullPermissions" border stripe max-height="400">
              <el-table-column prop="id" label="ID" width="80" />
              <el-table-column prop="code" label="权限编码" width="150" />
              <el-table-column prop="name" label="权限名称" width="120" />
              <el-table-column prop="resource" label="资源" width="100" />
              <el-table-column prop="action" label="操作" width="100" />
              <el-table-column prop="module" label="模块" width="150" />
              <el-table-column prop="type" label="类型" width="80" />
              <el-table-column prop="is_system" label="系统权限" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.is_system ? 'danger' : 'success'">
                    {{ row.is_system ? '是' : '否' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="description" label="描述" show-overflow-tooltip />
            </el-table>
          </div>
        </el-tab-pane>

        <!-- 扁平化权限列表 -->
        <el-tab-pane label="扁平权限" name="flat">
          <div class="demo-section">
            <h3>扁平权限列表 ({{ flatPermissions.length }} 条)</h3>
            <el-table :data="flatPermissions" border stripe max-height="400">
              <el-table-column prop="id" label="ID" width="80" />
              <el-table-column prop="code" label="权限编码" width="150" />
              <el-table-column prop="name" label="权限名称" width="150" />
              <el-table-column prop="resource" label="资源" width="120" />
              <el-table-column prop="action" label="操作" width="120" />
              <el-table-column prop="is_system" label="系统权限" width="120">
                <template #default="{ row }">
                  <el-tag :type="row.is_system ? 'danger' : 'success'">
                    {{ row.is_system ? '是' : '否' }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-tab-pane>

        <!-- 权限树 -->
        <el-tab-pane label="权限树" name="tree">
          <div class="demo-section">
            <h3>权限树结构</h3>
            <el-tree
              :data="permissionTree"
              :props="treeProps"
              show-checkbox
              node-key="id"
              :default-expand-all="true"
              class="permission-tree"
            >
              <template #default="{ node, data }">
                <span class="tree-node">
                  <span class="node-label">{{ data.label }}</span>
                  <span v-if="data.code" class="node-code">({{ data.code }})</span>
                  <el-tag v-if="data.is_system" type="danger" size="small" class="node-tag">
                    系统
                  </el-tag>
                </span>
              </template>
            </el-tree>
          </div>
        </el-tab-pane>

        <!-- 按模块分组 -->
        <el-tab-pane label="模块分组" name="module">
          <div class="demo-section">
            <h3>按模块分组的权限</h3>
            <el-row :gutter="20">
              <el-col :span="8" v-for="(permissions, module) in groupedPermissions" :key="module">
                <el-card class="module-card">
                  <template #header>
                    <div class="module-header">
                      <span>{{ getModuleDisplayName(module) }}</span>
                      <el-badge :value="permissions.length" class="module-badge" />
                    </div>
                  </template>
                  <div class="permission-list">
                    <div v-for="permission in permissions" :key="permission.id" class="permission-item">
                      <div class="permission-name">{{ permission.name }}</div>
                      <div class="permission-code">{{ permission.code }}</div>
                      <el-tag :type="getActionTagType(permission.action)" size="small">
                        {{ permission.action }}
                      </el-tag>
                    </div>
                  </div>
                </el-card>
              </el-col>
            </el-row>
          </div>
        </el-tab-pane>

        <!-- 搜索演示 -->
        <el-tab-pane label="搜索演示" name="search">
          <div class="demo-section">
            <h3>权限搜索演示</h3>
            <div class="search-controls">
              <el-input
                v-model="searchKeyword"
                placeholder="输入关键字搜索权限"
                @input="handleSearch"
                clearable
                style="width: 300px; margin-right: 20px;"
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
              <el-select
                v-model="selectedResource"
                placeholder="选择资源类型"
                @change="handleResourceFilter"
                clearable
                style="width: 200px;"
              >
                <el-option
                  v-for="resource in resourceTypes"
                  :key="resource"
                  :label="resource"
                  :value="resource"
                />
              </el-select>
            </div>
            <div class="search-results">
              <h4>搜索结果 ({{ searchResults.length }} 条)</h4>
              <el-table :data="searchResults" border stripe max-height="300">
                <el-table-column prop="code" label="权限编码" width="150" />
                <el-table-column prop="name" label="权限名称" width="150" />
                <el-table-column prop="resource" label="资源" width="100" />
                <el-table-column prop="action" label="操作" width="100" />
                <el-table-column prop="description" label="描述" show-overflow-tooltip />
              </el-table>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import mockPermissionService from '@/services/mockPermissionService'
import { permissionDemoErrorHandler } from '@/utils/errorHandler'
import type { Permission, FlatPermission } from '@/types/permission'

// 响应式数据
const activeTab = ref('full')
const fullPermissions = ref<Permission[]>([])
const flatPermissions = ref<FlatPermission[]>([])
const permissionTree = ref<any[]>([])
const searchKeyword = ref('')
const selectedResource = ref('')
const searchResults = ref<Permission[]>([])

// 树组件配置
const treeProps = {
  children: 'children',
  label: 'label',
  disabled: 'disabled'
}

// 计算属性
const groupedPermissions = computed(() => {
  return fullPermissions.value.reduce((acc, permission) => {
    const module = permission.module
    if (!acc[module]) {
      acc[module] = []
    }
    acc[module].push(permission)
    return acc
  }, {} as Record<string, Permission[]>)
})

const resourceTypes = computed(() => {
  const types = new Set(fullPermissions.value.map(p => p.resource))
  return Array.from(types).sort()
})

// 方法
const refreshData = async () => {
  try {
    const [full, flat, tree] = await Promise.all([
      mockPermissionService.getPermissions(),
      mockPermissionService.getFlatPermissions(),
      mockPermissionService.getPermissionTree()
    ])
    
    fullPermissions.value = full
    flatPermissions.value = flat
    permissionTree.value = tree
    searchResults.value = full
    
    ElMessage.success('数据刷新成功')
  } catch (error) {
    console.error('刷新数据失败:', error)
    ElMessage.error(permissionDemoErrorHandler.refresh.getErrorMessage(error))
  }
}

const handleSearch = async () => {
  if (!searchKeyword.value.trim()) {
    searchResults.value = fullPermissions.value
    return
  }
  
  try {
    searchResults.value = await mockPermissionService.searchPermissions(searchKeyword.value)
  } catch (error) {
    console.error('搜索失败:', error)
    ElMessage.error(permissionDemoErrorHandler.search.getErrorMessage(error))
  }
}

const handleResourceFilter = async () => {
  if (!selectedResource.value) {
    searchResults.value = fullPermissions.value
    return
  }
  
  try {
    searchResults.value = await mockPermissionService.getPermissionsByResource(selectedResource.value)
  } catch (error) {
    console.error('筛选失败:', error)
    ElMessage.error(permissionDemoErrorHandler.filter.getErrorMessage(error))
  }
}

const getModuleDisplayName = (module: string): string => {
  const moduleNames: Record<string, string> = {
    'user_management': '用户管理',
    'role_management': '角色管理',
    'project_management': '项目管理',
    'task_management': '任务管理',
    'defect_management': '缺陷管理',
    'document_management': '文档管理',
    'organization_management': '组织管理',
    'system_management': '系统管理',
    'permission_management': '权限管理',
    'report_management': '报表管理'
  }
  
  return moduleNames[module] || module
}

const getActionTagType = (action: string): string => {
  const typeMap: Record<string, string> = {
    'read': 'info',
    'write': 'success',
    'delete': 'danger',
    'manage': 'warning',
    'assign': 'primary',
    'export': 'success'
  }
  
  return typeMap[action] || 'info'
}

// 生命周期
onMounted(() => {
  refreshData()
})
</script>

<style scoped>
.permission-demo {
  padding: 20px;
}

.demo-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.demo-section {
  margin-bottom: 20px;
}

.demo-section h3 {
  margin-bottom: 15px;
  color: #303133;
}

.demo-section h4 {
  margin: 15px 0 10px 0;
  color: #606266;
}

.permission-tree {
  margin-top: 10px;
}

.tree-node {
  display: flex;
  align-items: center;
  gap: 8px;
}

.node-label {
  font-weight: 500;
}

.node-code {
  color: #909399;
  font-size: 12px;
}

.node-tag {
  margin-left: 5px;
}

.module-card {
  margin-bottom: 20px;
  height: 400px;
}

.module-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.module-badge {
  margin-left: 10px;
}

.permission-list {
  max-height: 300px;
  overflow-y: auto;
}

.permission-item {
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.permission-item:last-child {
  border-bottom: none;
}

.permission-name {
  font-weight: 500;
  margin-bottom: 4px;
}

.permission-code {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.search-controls {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.search-results {
  margin-top: 20px;
}
</style>
