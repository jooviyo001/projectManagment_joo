<template>
  <el-dialog
    v-model="dialogVisible"
    title="权限分配"
    width="800px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="permission-assign-content">
      <div class="role-info">
        <h4>角色信息</h4>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="角色名称">{{ role?.name }}</el-descriptions-item>
          <el-descriptions-item label="角色编码">{{ role?.code }}</el-descriptions-item>
          <el-descriptions-item label="角色描述" :span="2">{{ role?.description || '无' }}</el-descriptions-item>
        </el-descriptions>
      </div>
      
      <div class="permission-selection">
        <h4>权限配置</h4>
        <el-row :gutter="16">
          <el-col :span="12">
            <div class="available-permissions">
              <h5>可用权限</h5>
              <el-input
                v-model="searchKeyword"
                placeholder="搜索权限"
                :prefix-icon="Search"
                clearable
                @input="handleSearch"
              />
              <div class="permission-tree">
                <el-tree
                  ref="availableTreeRef"
                  :data="availablePermissions"
                  :props="treeProps"
                  show-checkbox
                  node-key="id"
                  :filter-node-method="filterNode"
                  @check="handleAvailableCheck"
                >
                  <template #default="{ node, data }">
                    <span class="tree-node">
                      <span>{{ data.name }}</span>
                      <el-tag v-if="data.code" size="small" type="info">{{ data.code }}</el-tag>
                    </span>
                  </template>
                </el-tree>
              </div>
            </div>
          </el-col>
          
          <el-col :span="12">
            <div class="assigned-permissions">
              <h5>已分配权限</h5>
              <div class="permission-list">
                <el-tag
                  v-for="permission in assignedPermissions"
                  :key="permission.id"
                  closable
                  @close="removePermission(permission)"
                  class="permission-tag"
                >
                  {{ permission.name }}
                </el-tag>
                <div v-if="assignedPermissions.length === 0" class="empty-state">
                  暂无已分配权限
                </div>
              </div>
            </div>
          </el-col>
        </el-row>
      </div>
    </div>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleSubmit">
          保存
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import { OptimizedRole, FlatPermission, PermissionResource, PermissionAction, PermissionStatus, PermissionModule, PermissionType } from '@/types/permissionOptimized';
import { permissionManagementApi } from '@/api/permissions';

interface Props {
  modelValue: boolean;
  role?: OptimizedRole | null;
}

interface Emits {
  'update:modelValue': [value: boolean];
  'success': [];
}

const props = withDefaults(defineProps<Props>(), {
  role: null
});

const emit = defineEmits<Emits>();

const availableTreeRef = ref();
const loading = ref(false);
const searchKeyword = ref('');

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});

// 权限数据从API获取
const allPermissions = ref<FlatPermission[]>([]);

const assignedPermissions = ref<FlatPermission[]>([]);

const availablePermissions = computed(() => {
  return allPermissions.value.filter(p => 
    !assignedPermissions.value.some(ap => ap.id === p.id)
  );
});

const treeProps = {
  children: 'children',
  label: 'name'
};

// 加载所有权限数据
const loadAllPermissions = async () => {
  try {
    loading.value = true;
    const response = await permissionManagementApi.getAllPermissions();
    if (response.success && response.data) {
      allPermissions.value = response.data;
    }
  } catch (error) {
    console.error('加载权限数据失败:', error);
    ElMessage.error('加载权限数据失败');
  } finally {
    loading.value = false;
  }
};

// 加载角色已有权限
const loadRolePermissions = async (roleId: string) => {
  try {
    const response = await permissionManagementApi.getRolePermissions(roleId);
    if (response.success && response.data) {
      assignedPermissions.value = response.data;
    }
  } catch (error) {
    console.error('加载角色权限失败:', error);
    ElMessage.error('加载角色权限失败');
  }
};

watch(() => props.role, (newRole) => {
  if (newRole) {
    loadRolePermissions(newRole.id);
  } else {
    assignedPermissions.value = [];
  }
}, { immediate: true });

// 组件挂载时加载权限数据
onMounted(() => {
  loadAllPermissions();
});

const handleSearch = () => {
  availableTreeRef.value?.filter(searchKeyword.value);
};

const filterNode = (value: string, data: any) => {
  if (!value) return true;
  return data.name.includes(value) || (data.code && data.code.includes(value));
};

const handleAvailableCheck = (data: any, checked: any) => {
  const checkedNodes = checked.checkedNodes;
  checkedNodes.forEach((node: FlatPermission) => {
  if (!assignedPermissions.value.some(p => p.id === node.id)) {
    assignedPermissions.value.push(node);
  }
  });
};

const removePermission = (permission: FlatPermission) => {
  const index = assignedPermissions.value.findIndex(p => p.id === permission.id);
  if (index > -1) {
    assignedPermissions.value.splice(index, 1);
  }
};

const handleClose = () => {
  dialogVisible.value = false;
  assignedPermissions.value = [];
  searchKeyword.value = '';
};

const handleSubmit = async () => {
  if (!props.role) return;
  
  try {
    loading.value = true;
    
    // 调用API保存权限分配
    const permissionIds = assignedPermissions.value.map(p => p.id);
    await permissionManagementApi.assignPermissionsToRole(props.role.id, permissionIds);
    
    ElMessage.success('权限分配成功');
    emit('success');
    handleClose();
  } catch (error) {
    console.error('权限分配失败:', error);
    ElMessage.error('权限分配失败');
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.permission-assign-content {
  max-height: 600px;
  overflow-y: auto;
}

.role-info {
  margin-bottom: 20px;
}

.permission-selection h4,
.permission-selection h5 {
  margin: 10px 0;
  color: #303133;
}

.available-permissions,
.assigned-permissions {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 15px;
  height: 400px;
}

.permission-tree {
  margin-top: 10px;
  height: 320px;
  overflow-y: auto;
}

.tree-node {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.permission-list {
  margin-top: 10px;
  height: 320px;
  overflow-y: auto;
}

.permission-tag {
  margin: 5px;
  display: inline-block;
}

.empty-state {
  text-align: center;
  color: #909399;
  margin-top: 50px;
}

.dialog-footer {
  text-align: right;
}
</style>
