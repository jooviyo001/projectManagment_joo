<template>
  <el-dialog
    v-model="dialogVisible"
    title="权限查看"
    width="700px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="permission-view-content">
      <div class="role-info">
        <h4>角色信息</h4>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="角色名称">{{ role?.name }}</el-descriptions-item>
          <el-descriptions-item label="角色编码">{{ role?.code }}</el-descriptions-item>
          <el-descriptions-item label="角色状态">
            <el-tag :type="role?.status === 'active' ? 'success' : 'info'">
              {{ role?.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="系统角色">
            <el-tag :type="role?.is_system ? 'warning' : 'info'">
              {{ role?.is_system ? '是' : '否' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="角色描述" :span="2">
            {{ role?.description || '无' }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
      
      <div class="permission-details">
        <h4>权限详情</h4>
        <div class="permission-stats">
          <el-row :gutter="16">
            <el-col :span="8">
              <el-statistic title="总权限数" :value="totalPermissions" />
            </el-col>
            <el-col :span="8">
              <el-statistic title="启用权限" :value="activePermissions" />
            </el-col>
            <el-col :span="8">
              <el-statistic title="权限覆盖率" :value="coverageRate" suffix="%" />
            </el-col>
          </el-row>
        </div>
        
        <div class="permission-list">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索权限"
            :prefix-icon="Search"
            clearable
            @input="handleSearch"
            class="search-input"
          />
          
          <el-table
            :data="filteredPermissions"
            stripe
            style="width: 100%"
            max-height="300"
          >
            <el-table-column prop="name" label="权限名称" width="150" />
            <el-table-column prop="code" label="权限编码" width="150" />
            <el-table-column prop="resource" label="资源" width="100">
              <template #default="{ row }">
                <el-tag size="small" type="primary">{{ getResourceLabel(row.resource) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="action" label="操作" width="80">
              <template #default="{ row }">
                <el-tag size="small" type="success">{{ getActionLabel(row.action) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="description" label="描述" show-overflow-tooltip />
          </el-table>
        </div>
      </div>
    </div>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">关闭</el-button>
        <el-button type="primary" @click="handleEdit">
          编辑权限
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import type { OptimizedRole, FlatPermission } from '@/types/permissionOptimized';
import { PermissionResource, PermissionAction, PermissionStatus } from '@/types/permissionOptimized';
import { permissionManagementApi } from '@/api/permissions';

interface Props {
  modelValue: boolean;
  role?: OptimizedRole | null;
}

interface Emits {
  'update:modelValue': [value: boolean];
  'edit': [role: OptimizedRole];
}

const props = withDefaults(defineProps<Props>(), {
  role: null
});

const emit = defineEmits<Emits>();

const searchKeyword = ref('');

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});

// 角色权限数据从API获取
const rolePermissions = ref<FlatPermission[]>([]);
const loading = ref(false);

const filteredPermissions = computed(() => {
  if (!searchKeyword.value) {
    return rolePermissions.value;
  }
  const keyword = searchKeyword.value.toLowerCase();
  return rolePermissions.value.filter(permission => 
    permission.name.toLowerCase().includes(keyword) ||
    permission.code.toLowerCase().includes(keyword) ||
    permission.description?.toLowerCase().includes(keyword)
  );
});

const totalPermissions = computed(() => rolePermissions.value.length);
const activePermissions = computed(() => 
  rolePermissions.value.filter(p => p.status === PermissionStatus.ACTIVE).length
);
const coverageRate = computed(() => {
  if (totalPermissions.value === 0) return 0;
  return Math.round((activePermissions.value / totalPermissions.value) * 100);
});

// 加载角色权限数据
const loadRolePermissions = async (roleId: string) => {
  try {
    loading.value = true;
    const response = await permissionManagementApi.getRolePermissions(roleId);
    if (response.success && response.data) {
      rolePermissions.value = response.data;
    }
  } catch (error) {
    console.error('加载角色权限失败:', error);
    ElMessage.error('加载角色权限失败');
  } finally {
    loading.value = false;
  }
};

watch(() => props.role, (newRole) => {
  if (newRole) {
    loadRolePermissions(newRole.id);
  } else {
    rolePermissions.value = [];
  }
}, { immediate: true });

const getResourceLabel = (resource: string): string => {
  const labels: Record<string, string> = {
    [PermissionResource.USER]: '用户',
    [PermissionResource.ROLE]: '角色',
    [PermissionResource.PERMISSION]: '权限',
    [PermissionResource.PROJECT]: '项目',
    [PermissionResource.TASK]: '任务',
    [PermissionResource.DOCUMENT]: '文档',
    [PermissionResource.ORGANIZATION]: '组织'
  };
  return labels[resource] || resource;
};

const getActionLabel = (action: string): string => {
  const labels: Record<string, string> = {
    [PermissionAction.VIEW]: '查看',
    [PermissionAction.CREATE]: '创建',
    [PermissionAction.UPDATE]: '更新',
    [PermissionAction.DELETE]: '删除',
    [PermissionAction.MANAGE]: '管理'
  };
  return labels[action] || action;
};

const handleSearch = () => {
  // 搜索逻辑已在computed中处理
};

const handleClose = () => {
  dialogVisible.value = false;
  searchKeyword.value = '';
};

const handleEdit = () => {
  if (props.role) {
    emit('edit', props.role);
    handleClose();
  }
};
</script>

<style scoped>
.permission-view-content {
  max-height: 600px;
  overflow-y: auto;
}

.role-info {
  margin-bottom: 20px;
}

.permission-details h4 {
  margin: 10px 0;
  color: #303133;
}

.permission-stats {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.permission-list {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 15px;
}

.search-input {
  margin-bottom: 15px;
}

.dialog-footer {
  text-align: right;
}
</style>