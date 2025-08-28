<template>
  <PermissionGuard :requiredPermissions="['role:read']">
    <div class="optimized-role-management">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title">
          <el-icon><UserFilled /></el-icon>
          <span>角色管理</span>
        </h2>
        <p class="page-description">管理系统角色和权限分配</p>
      </div>
      <div class="header-right">
        <el-button-group>
          <el-button 
            type="primary" 
            :icon="Plus" 
            @click="handleCreateRole"
            v-permission="'role:create'"
          >
            新建角色
          </el-button>
          <el-button 
            :icon="Refresh" 
            @click="refresh"
            :loading="loading"
          >
            刷新
          </el-button>
          <el-button 
            :icon="Download" 
            @click="handleExport"
            v-permission="'role:export'"
          >
            导出
          </el-button>
        </el-button-group>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="statistics-cards">
      <el-row :gutter="16">
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon total">
                <el-icon><Collection /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ roleStatistics.total }}</div>
                <div class="stat-label">总角色数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon active">
                <el-icon><CircleCheckFilled /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ roleStatistics.active }}</div>
                <div class="stat-label">启用角色</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon system">
                <el-icon><Lock /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ roleStatistics.system }}</div>
                <div class="stat-label">系统角色</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon custom">
                <el-icon><EditPen /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ roleStatistics.custom }}</div>
                <div class="stat-label">自定义角色</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 搜索和过滤 -->
    <el-card class="filter-card">
      <div class="filter-content">
        <el-row :gutter="16" align="middle">
          <el-col :span="8">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索角色名称、编码或描述"
              :prefix-icon="Search"
              clearable
              @input="handleSearch"
              @clear="handleSearch"
            />
          </el-col>
          <el-col :span="4">
            <el-select
              v-model="filters.status"
              placeholder="状态筛选"
              clearable
              @change="applyFilters"
            >
              <el-option label="启用" :value="PermissionStatus.ACTIVE" />
              <el-option label="禁用" :value="PermissionStatus.INACTIVE" />
            </el-select>
          </el-col>
          <el-col :span="4">
            <el-select
              v-model="filters.is_system"
              placeholder="类型筛选"
              clearable
              @change="applyFilters"
            >
              <el-option label="系统角色" :value="true" />
              <el-option label="自定义角色" :value="false" />
            </el-select>
          </el-col>
          <el-col :span="8">
            <div class="filter-actions">
              <el-button @click="resetFilters">重置</el-button>
              <el-button 
                type="primary" 
                @click="applyFilters"
                :loading="loading"
              >
                应用筛选
              </el-button>
            </div>
          </el-col>
        </el-row>
      </div>
    </el-card>

    <!-- 批量操作栏 -->
    <div class="batch-actions" v-show="selectedRoles.length > 0">
      <el-alert
        :title="`已选择 ${selectedRoles.length} 个角色`"
        type="info"
        :closable="false"
      >
        <template #default>
          <div class="batch-buttons">
            <el-button 
              size="small" 
              @click="handleBatchEnable"
              v-permission="'role:update'"
            >
              批量启用
            </el-button>
            <el-button 
              size="small" 
              @click="handleBatchDisable"
              v-permission="'role:update'"
            >
              批量禁用
            </el-button>
            <el-button 
              size="small" 
              type="danger" 
              @click="handleBatchDelete"
              v-permission="'role:delete'"
            >
              批量删除
            </el-button>
            <el-button size="small" @click="clearSelection">取消选择</el-button>
          </div>
        </template>
      </el-alert>
    </div>

    <!-- 角色表格 -->
    <el-card class="table-card">
      <el-table
        :data="paginatedRoles"
        :loading="loading"
        @selection-change="selectRoles"
        @sort-change="handleSortChange"
        stripe
        border
        height="600"
      >
        <!-- 选择列 -->
        <el-table-column type="selection" width="50" fixed="left" />
        
        <!-- 角色信息 -->
        <el-table-column 
          prop="name" 
          label="角色名称" 
          width="180" 
          fixed="left"
          sortable="custom"
        >
          <template #default="{ row }">
            <div class="role-info">
              <div class="role-name">
                <el-tag 
                  v-if="row.is_system" 
                  type="warning" 
                  size="small" 
                  class="system-tag"
                >
                  系统
                </el-tag>
                {{ row.name }}
              </div>
              <div class="role-code">{{ row.code }}</div>
            </div>
          </template>
        </el-table-column>
        
        <!-- 描述 -->
        <el-table-column 
          prop="description" 
          label="描述" 
          width="200"
          show-overflow-tooltip
        />
        
        <!-- 状态 -->
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-switch
              v-model="row.status"
              :active-value="PermissionStatus.ACTIVE"
              :inactive-value="PermissionStatus.INACTIVE"
              :disabled="row.is_system || !hasPermission('role:update')"
              @change="handleStatusChange(row)"
            />
          </template>
        </el-table-column>
        
        <!-- 权限统计 -->
        <el-table-column label="权限统计" width="200" align="center">
          <template #default="{ row }">
            <div class="permission-stats">
              <el-tooltip content="点击查看权限详情" placement="top">
                <el-button 
                  type="primary" 
                  link 
                  @click="handleViewPermissions(row)"
                >
                  {{ roleManagementUtils.formatPermissionCount(row.permission_ids.length) }}
                </el-button>
              </el-tooltip>
              <div class="permission-breakdown">
                <template v-for="(count, resource) in getRolePermissionStats(row).byResource" :key="resource">
                  <el-tag size="small" class="resource-tag">
                    {{ getResourceLabel(resource) }}: {{ count }}
                  </el-tag>
                </template>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <!-- 排序 -->
        <el-table-column 
          prop="sort_order" 
          label="排序" 
          width="100" 
          align="center"
          sortable="custom"
        >
          <template #default="{ row }">
            <el-input-number
              v-model="row.sort_order"
              :min="0"
              :max="9999"
              size="small"
              :disabled="!hasPermission('role:update')"
              @change="handleSortOrderChange(row)"
            />
          </template>
        </el-table-column>
        
        <!-- 创建时间 -->
        <el-table-column 
          prop="created_at" 
          label="创建时间" 
          width="160" 
          sortable="custom"
        >
          <template #default="{ row }">
            {{ formatDateTime(row.created_at) }}
          </template>
        </el-table-column>
        
        <!-- 操作列 -->
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button 
                type="primary" 
                link 
                :icon="View" 
                @click="handleViewRole(row)"
                v-permission="'role:view'"
              >
                查看
              </el-button>
              <el-button 
                type="primary" 
                link 
                :icon="Edit" 
                @click="handleEditRole(row)"
                v-permission="'role:update'"
                :disabled="row.is_system"
              >
                编辑
              </el-button>
              <el-button 
                type="warning" 
                link 
                :icon="Key" 
                @click="handleAssignPermissions(row)"
                v-permission="'role:assign_permission'"
              >
                分配权限
              </el-button>
              <el-button 
                type="success" 
                link 
                :icon="CopyDocument" 
                @click="handleCopyRole(row)"
                v-permission="'role:create'"
              >
                复制
              </el-button>
              <el-button 
                type="danger" 
                link 
                :icon="Delete" 
                @click="handleDeleteRole(row)"
                v-permission="'role:delete'"
                :disabled="row.is_system"
              >
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :total="filteredRoles.length"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @current-change="handlePageChange"
          @size-change="handlePageSizeChange"
        />
      </div>
    </el-card>

    <!-- 角色表单对话框 -->
    <OptimizedRoleDialog
      v-model="roleDialogVisible"
      :role="currentRole"
      :mode="dialogMode"
      @success="handleRoleDialogSuccess"
    />

    <!-- 权限分配对话框 -->
    <OptimizedPermissionAssignDialog
      v-model="permissionDialogVisible"
      :role="currentRole"
      @success="handlePermissionAssignSuccess"
    />

    <!-- 权限查看对话框 -->
    <OptimizedPermissionViewDialog
      v-model="permissionViewDialogVisible"
      :role="currentRole"
    />

    <!-- 角色复制对话框 -->
    <OptimizedRoleCopyDialog
      v-model="copyDialogVisible"
      :source-role="currentRole"
      @success="handleRoleCopySuccess"
    />
</div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, nextTick } from 'vue';
import {
  Plus,
  Refresh,
  Download,
  Search,
  View,
  Edit,
  Delete,
  Key,
  CopyDocument,
  UserFilled,
  Collection,
  CircleCheckFilled,
  Lock,
  EditPen
} from '@element-plus/icons-vue';
import PermissionGuard from '@/components/PermissionGuard.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { OptimizedRole } from '@/types/permissionOptimized';
import { PermissionStatus, PermissionResource } from '@/types/permissionOptimized';
import { useOptimizedRoleManagement, roleManagementUtils } from '@/composables/useOptimizedRoleManagement';
import OptimizedRoleDialog from '@/components/permission/OptimizedRoleDialog.vue';
import OptimizedPermissionAssignDialog from '@/components/permission/OptimizedPermissionAssignDialog.vue';
import OptimizedPermissionViewDialog from '@/components/permission/OptimizedPermissionViewDialog.vue';
import OptimizedRoleCopyDialog from '@/components/permission/OptimizedRoleCopyDialog.vue';
import { usePermission } from '@/composables/usePermission';
import { formatDateTime } from '@/utils/dateTime';

// ==================== 组合式API ====================
const {
  // 状态
  roles,
  selectedRole,
  selectedRoles,
  allPermissions,
  loading,
  saving,
  filters,
  pagination,
  sortConfig,
  
  // 计算属性
  filteredRoles,
  paginatedRoles,
  roleStatistics,
  permissionStatistics,
  
  // 方法
  loadRoles,
  createRole,
  updateRole,
  deleteRole,
  batchUpdateRoleStatus,
  batchDeleteRoles,
  copyRole,
  assignPermissionsToRole,
  removePermissionsFromRole,
  assignPresetPermissions,
  searchRoles,
  resetFilters,
  applyFilters,
  handleSortChange,
  handlePageChange,
  handlePageSizeChange,
  selectRole,
  selectRoles,
  clearSelection,
  getRolePermissionDetails,
  roleHasPermission,
  getRolePermissionStats,
  exportRoles,
  initialize,
  refresh
} = useOptimizedRoleManagement();

const { hasPermission } = usePermission();

// ==================== 响应式数据 ====================
const searchKeyword = ref('');
const currentRole = ref<OptimizedRole | null>(null);
const dialogMode = ref<'create' | 'edit' | 'view'>('create');

// 对话框显示状态
const roleDialogVisible = ref(false);
const permissionDialogVisible = ref(false);
const permissionViewDialogVisible = ref(false);
const copyDialogVisible = ref(false);

// ==================== 事件处理方法 ====================

/**
 * 搜索处理
 */
const handleSearch = async () => {
  await searchRoles(searchKeyword.value);
};

/**
 * 创建角色
 */
const handleCreateRole = () => {
  currentRole.value = null;
  dialogMode.value = 'create';
  roleDialogVisible.value = true;
};

/**
 * 查看角色
 */
const handleViewRole = (role: OptimizedRole) => {
  currentRole.value = role;
  dialogMode.value = 'view';
  roleDialogVisible.value = true;
};

/**
 * 编辑角色
 */
const handleEditRole = (role: OptimizedRole) => {
  if (role.is_system) {
    ElMessage.warning('系统角色不能编辑');
    return;
  }
  currentRole.value = role;
  dialogMode.value = 'edit';
  roleDialogVisible.value = true;
};

/**
 * 删除角色
 */
const handleDeleteRole = async (role: OptimizedRole) => {
  if (role.is_system) {
    ElMessage.warning('系统角色不能删除');
    return;
  }
  
  await deleteRole(role.id);
};

/**
 * 复制角色
 */
const handleCopyRole = (role: OptimizedRole) => {
  currentRole.value = role;
  copyDialogVisible.value = true;
};

/**
 * 分配权限
 */
const handleAssignPermissions = (role: OptimizedRole) => {
  currentRole.value = role;
  permissionDialogVisible.value = true;
};

/**
 * 查看权限
 */
const handleViewPermissions = (role: OptimizedRole) => {
  currentRole.value = role;
  permissionViewDialogVisible.value = true;
};

/**
 * 状态变更
 */
const handleStatusChange = async (role: OptimizedRole) => {
  if (role.is_system) {
    ElMessage.warning('系统角色状态不能修改');
    // 恢复原状态
    role.status = role.status === PermissionStatus.ACTIVE 
      ? PermissionStatus.INACTIVE 
      : PermissionStatus.ACTIVE;
    return;
  }
  
  await updateRole(role.id, { status: role.status });
};

/**
 * 排序变更
 */
const handleSortOrderChange = async (role: OptimizedRole) => {
  await updateRole(role.id, { sort_order: role.sort_order });
};

/**
 * 批量启用
 */
const handleBatchEnable = async () => {
  const roleIds = selectedRoles.value.map(role => role.id);
  await batchUpdateRoleStatus(roleIds, PermissionStatus.ACTIVE);
};

/**
 * 批量禁用
 */
const handleBatchDisable = async () => {
  const roleIds = selectedRoles.value.map(role => role.id);
  await batchUpdateRoleStatus(roleIds, PermissionStatus.INACTIVE);
};

/**
 * 批量删除
 */
const handleBatchDelete = async () => {
  const roleIds = selectedRoles.value.map(role => role.id);
  await batchDeleteRoles(roleIds);
};

/**
 * 导出数据
 */
const handleExport = async () => {
  try {
    const { value: format } = await ElMessageBox.prompt(
      '请输入导出格式(excel/csv)',
      '导出角色数据',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputValue: 'excel',
        inputValidator: (value: string) => {
          if (!value || !['excel', 'csv'].includes(value.toLowerCase())) {
            return '请输入有效的格式: excel 或 csv';
          }
          return true;
        }
      }
    );
    
    await exportRoles(format as 'excel' | 'csv');
  } catch (error) {
    // 用户取消操作
  }
};

// ==================== 对话框事件处理 ====================

/**
 * 角色对话框成功回调
 */
const handleRoleDialogSuccess = () => {
  roleDialogVisible.value = false;
  loadRoles();
};

/**
 * 权限分配对话框成功回调
 */
const handlePermissionAssignSuccess = () => {
  permissionDialogVisible.value = false;
  loadRoles();
};

/**
 * 角色复制对话框成功回调
 */
const handleRoleCopySuccess = () => {
  copyDialogVisible.value = false;
  loadRoles();
};

// ==================== 工具方法 ====================

/**
 * 获取资源标签
 */
const getResourceLabel = (resource: string): string => {
  const labels: Record<string, string> = {
    [PermissionResource.USER]: '用户',
    [PermissionResource.ROLE]: '角色',
    [PermissionResource.PERMISSION]: '权限',
    [PermissionResource.ORGANIZATION]: '组织',
    [PermissionResource.PROJECT]: '项目',
    [PermissionResource.TASK]: '任务',
    [PermissionResource.DEFECT]: '缺陷',
    [PermissionResource.DOCUMENT]: '文档',
    [PermissionResource.DASHBOARD]: '仪表盘',
    [PermissionResource.SYSTEM_SETTING]: '系统设置',
    [PermissionResource.AUDIT_LOG]: '审计日志',
    [PermissionResource.NOTIFICATION]: '通知',
    [PermissionResource.FILE]: '文件',
    [PermissionResource.REPORT]: '报表',
    [PermissionResource.WORKFLOW]: '工作流',
    [PermissionResource.API]: 'API'
  };
  
  return labels[resource] || resource;
};

// ==================== 生命周期 ====================
onMounted(async () => {
  await initialize();
});
</script>

<style scoped lang="scss">
.optimized-role-management {
  padding: 20px;
  background-color: transparent;
  min-height: 100vh;
  
  /* 角色管理页面：透明背景卡片 */
  :deep(.el-card) {
    background: transparent !important;
  }
  
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    
    .header-left {
      .page-title {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 4px 0;
        font-size: 24px;
        font-weight: 600;
        color: #ffffff;
        text-shadow: 0 1px 2px rgba(0,0,0,0.35);
      }
      
      .page-description {
        margin: 0;
        color: #ffffff;
        text-shadow: 0 1px 2px rgba(0,0,0,0.35);
        font-size: 14px;
      }
    }
  }
  
  .statistics-cards {
    margin-bottom: 20px;
    
    .stat-card {
      :deep(.el-card__body) {
        padding: 20px;
      }
      
      .stat-content {
        display: flex;
        align-items: center;
        gap: 16px;
        
        .stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          
          &.total {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
          }
          
          &.active {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
            color: white;
          }
          
          &.system {
            background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
            color: white;
          }
          
          &.custom {
            background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
            color: #666;
          }
        }
        
        .stat-info {
          .stat-value {
            font-size: 28px;
            font-weight: 700;
            color: #ffffff;
            text-shadow: 0 1px 2px rgba(0,0,0,0.35);
            line-height: 1;
            margin-bottom: 4px;
          }
          
          .stat-label {
            font-size: 14px;
            color: rgba(255,255,255,0.85);
          }
        }
      }
    }
  }
  
  .filter-card {
    margin-bottom: 20px;
    
    .filter-content {
      .filter-actions {
        display: flex;
        gap: 8px;
        justify-content: flex-end;
      }
    }
  }
  
  .batch-actions {
    margin-bottom: 16px;
    
    .batch-buttons {
      display: flex;
      gap: 8px;
      margin-top: 8px;
    }
  }
  
  .table-card {
    :deep(.el-table) {
      .role-info {
        .role-name {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 500;
          margin-bottom: 4px;
          
          .system-tag {
            font-size: 10px;
          }
        }
        
        .role-code {
          font-size: 12px;
          color: #909399;
          font-family: 'Courier New', monospace;
        }
      }
      
      .permission-stats {
        .permission-breakdown {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-top: 4px;
          
          .resource-tag {
            font-size: 10px;
          }
        }
      }
      
      .action-buttons {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
      }
    }
    
    .pagination-wrapper {
      display: flex;
      justify-content: center;
      margin-top: 20px;
    }
  }
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .optimized-role-management {
    .statistics-cards {
      :deep(.el-col) {
        margin-bottom: 16px;
      }
    }
  }
}

@media (max-width: 768px) {
  .optimized-role-management {
    padding: 16px;
    
    .page-header {
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
    }
    
    .filter-content {
      :deep(.el-row) {
        flex-direction: column;
        gap: 16px;
      }
    }
  }
}
</style>