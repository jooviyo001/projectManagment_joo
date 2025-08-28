<template>
  <PermissionGuard :requiredPermissions="['permission:read']">
    <div class="permission-management">
    <div class="page-header">
      <h1>权限管理</h1>
      <p>管理系统权限和权限分配</p>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <el-button type="primary" @click="showCreateDialog = true">
          <el-icon><Plus /></el-icon>
          新建权限
        </el-button>
        <el-button @click="refreshPermissions">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>
      <div class="toolbar-right">
        <el-input
          v-model="searchQuery"
          placeholder="搜索权限名称或编码"
          :prefix-icon="Search"
          clearable
          @input="handleSearch"
          style="width: 300px;"
        />
      </div>
    </div>

    <div class="content">
      <el-card>
        <PermissionList
          :permissions="filteredPermissions"
          :loading="loading"
          @edit="handleEdit"
          @delete="handleDelete"
          @selection-change="handleSelectionChange"
        />
      </el-card>
    </div>

    <!-- 创建/编辑权限对话框 -->
    <PermissionDialog
      v-model:visible="showCreateDialog"
      :permission="currentPermission"
      :permissions="permissions"
      @submit="handleSubmit"
    />
</div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Refresh, Search } from '@element-plus/icons-vue';
import PermissionGuard from '@/components/PermissionGuard.vue';
import PermissionList from '@/components/permissions/PermissionList.vue';
import PermissionDialog from '@/components/permissions/PermissionDialog.vue';
import { permissionManagementApi } from '@/api/permissions';
import mockPermissionService from '@/services/mockPermissionService';
import { permissionErrorHandler } from '@/utils/errorHandler';
import type { Permission, PermissionFormData, FlatPermission } from '@/types/permission';

// 响应式数据
const permissions = ref<FlatPermission[]>([]);
const permissionTree = ref<any[]>([]);
const loading = ref(false);
const searchQuery = ref('');
const showCreateDialog = ref(false);
const currentPermission = ref<FlatPermission | undefined>(undefined);
const selectedPermissions = ref<FlatPermission[]>([]);

// 计算属性
const filteredPermissions = computed(() => {
  if (!searchQuery.value) {
    return permissions.value;
  }
  const query = searchQuery.value.toLowerCase();
  return permissions.value.filter(permission => 
    permission.name.toLowerCase().includes(query) ||
    permission.code.toLowerCase().includes(query) ||
    (permission.description && permission.description.toLowerCase().includes(query))
  );
});

// 方法
const loadPermissions = async () => {
  loading.value = true;
  try {
    // 使用模拟数据服务获取扁平化权限数据
    const allPermissions = await mockPermissionService.getFlatPermissions();
    permissions.value = allPermissions;
  } catch (error) {
    console.error('加载权限列表失败:', error);
    ElMessage.error(permissionErrorHandler.list.getErrorMessage(error));
  } finally {
    loading.value = false;
  }
};

const loadPermissionTree = async () => {
  try {
    permissionTree.value = await mockPermissionService.getPermissionTree()
  } catch (error) {
    console.error('加载权限树失败', error)
  }
}

const refreshPermissions = () => {
  loadPermissions();
};

const handleSearch = () => {
  // 鎼滅储閫昏緫宸插湪璁＄畻灞炴€т腑澶勭悊
};

const handleEdit = (permission: FlatPermission | Permission) => {
  currentPermission.value = permission as FlatPermission;
  showCreateDialog.value = true;
};

const handleDelete = async (permission: Permission | FlatPermission) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除权限 "${permission.name}" 吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    
    await permissionManagementApi.deletePermission(permission.id);
    ElMessage.success('删除成功');
    await loadPermissions();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除权限失败:', error);
      ElMessage.error(permissionErrorHandler.delete.getErrorMessage(error));
    }
  }
};

const handleSelectionChange = (selected: (Permission | FlatPermission)[]) => {
  selectedPermissions.value = selected as FlatPermission[];
};

const handleSubmit = async (formData: PermissionFormData) => {
  try {
    if (currentPermission.value) {
      // 编辑权限
      await permissionManagementApi.updatePermission(currentPermission.value.id, formData);
      ElMessage.success('更新权限成功');
    } else {
      // 创建权限
      await permissionManagementApi.createPermission(formData);
      ElMessage.success('创建权限成功');
    }
    
    showCreateDialog.value = false;
    currentPermission.value = undefined;
    await loadPermissions();
  } catch (error) {
    console.error('保存权限失败:', error);
    const errorMessage = currentPermission.value 
      ? permissionErrorHandler.update.getErrorMessage(error)
      : permissionErrorHandler.create.getErrorMessage(error);
    ElMessage.error(errorMessage);
  }
};

// 生命周期
onMounted(() => {
  loadPermissions();
});
</script>

<style scoped>
.permission-management {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: 600;
  color: #303133;
}

.page-header p {
  margin: 0;
  color: #606266;
  font-size: 14px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.toolbar-left {
  display: flex;
  gap: 12px;
}

.content {
  margin-top: 20px;
}
</style>
