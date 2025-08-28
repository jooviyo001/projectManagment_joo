<template>
  <div class="organization-simple">
    <!-- 页面标题 -->
    <div class="page-header">
      <h1>组织管理</h1>
    </div>

    <!-- 组织列表 -->
    <el-card class="organization-list">
      <div class="list-header">
        <span class="total-count">共 {{ organizations.length }} 个组织</span>
        <el-button :icon="Refresh" @click="loadOrganizations" :loading="loading">
          刷新
        </el-button>
      </div>

      <el-table 
        :data="organizations" 
        v-loading="loading"
        empty-text="暂无组织数据"
        style="width: 100%"
      >
        <el-table-column prop="name" label="组织名称" min-width="150">
          <template #default="{ row }">
            <div class="org-name">
              <el-icon class="org-icon"><OfficeBuilding /></el-icon>
              {{ row.name }}
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="getTypeTagType(row.type)" size="small">
              {{ getTypeText(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="viewOrganization(row)">
              查看
            </el-button>
            <el-button size="small" type="primary" @click="editOrganization(row)">
              编辑
            </el-button>
            <el-button size="small" type="danger" @click="deleteOrganization(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新建/编辑组织对话框 -->
    <el-dialog 
      v-model="showCreateDialog" 
      :title="isEditing ? '编辑组织' : '新建组织'"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form 
        ref="formRef" 
        :model="formData" 
        :rules="formRules" 
        label-width="80px"
      >
        <el-form-item label="组织名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入组织名称" />
        </el-form-item>
        
        <el-form-item label="组织代码" prop="code">
          <el-input v-model="formData.code" placeholder="请输入组织代码" />
        </el-form-item>
        
        <el-form-item label="组织类型" prop="type">
          <el-select v-model="formData.type" placeholder="请选择组织类型" style="width: 100%">
            <el-option label="公司" value="company" />
            <el-option label="部门" value="department" />
            <el-option label="团队" value="team" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="描述" prop="description">
          <el-input 
            v-model="formData.description" 
            type="textarea" 
            :rows="3" 
            placeholder="请输入组织描述"
          />
        </el-form-item>
        
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" @click="submitForm" :loading="submitting">
          {{ isEditing ? '更新' : '创建' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 查看组织详情对话框 -->
    <el-dialog 
      v-model="showViewDialog" 
      title="组织详情"
      width="500px"
    >
      <div class="org-detail" v-if="viewingOrganization">
        <div class="detail-item">
          <label>组织名称：</label>
          <span>{{ viewingOrganization.name }}</span>
        </div>
        <div class="detail-item">
          <label>组织类型：</label>
          <el-tag :type="getTypeTagType(viewingOrganization.type)" size="small">
            {{ getTypeText(viewingOrganization.type) }}
          </el-tag>
        </div>
        <div class="detail-item">
          <label>状态：</label>
          <el-tag :type="viewingOrganization.status === 'active' ? 'success' : 'danger'" size="small">
            {{ viewingOrganization.status === 'active' ? '启用' : '禁用' }}
          </el-tag>
        </div>
        <div class="detail-item">
          <label>描述：</label>
          <span>{{ viewingOrganization.description || '暂无描述' }}</span>
        </div>
        <div class="detail-item">
          <label>创建时间：</label>
          <span>{{ formatDate(viewingOrganization.created_at || '') }}</span>
        </div>
        <div class="detail-item" v-if="viewingOrganization.updated_at">
          <label>更新时间：</label>
          <span>{{ formatDate(viewingOrganization.updated_at || '') }}</span>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="showViewDialog = false">关闭</el-button>
        <el-button type="primary" @click="editFromView">
          编辑
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Refresh, OfficeBuilding } from '@element-plus/icons-vue';
import type { FormInstance, FormRules } from 'element-plus';
import { 
  getOrganizations, 
  createOrganization, 
  updateOrganization, 
  deleteOrganization as deleteOrganizationApi 
} from '@/api/organizations';

// 导入API类型定义
import type { 
  Organization as ApiOrganization, 
  OrganizationType, 
  OrganizationStatus,
  CreateOrganizationRequest,
  UpdateOrganizationRequest
} from '@/api/organizations';
import { organizationErrorHandler } from '@/utils/errorHandler';

// 类型定义
type Organization = ApiOrganization;

// 表单数据类型
interface OrganizationForm {
  name: string;
  code: string;
  type: OrganizationType;
  description: string;
  status: OrganizationStatus;
}

// 响应式数据
const organizations = ref<Organization[]>([]);
const loading = ref(false);
const submitting = ref(false);
const showCreateDialog = ref(false);
const showViewDialog = ref(false);
const isEditing = ref(false);
const editingId = ref<string>('');
const viewingOrganization = ref<Organization | null>(null);
const formRef = ref<FormInstance>();

// 表单数据
const formData = reactive<OrganizationForm>({
  name: '',
  code: '',
  type: 'department',
  description: '',
  status: 'active'
});

// 表单验证规则
const formRules: FormRules = {
  name: [
    { required: true, message: '请输入组织名称', trigger: 'blur' },
    { min: 2, max: 50, message: '组织名称长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入组织代码', trigger: 'blur' },
    { min: 2, max: 20, message: '组织代码长度在 2 到 20 个字符', trigger: 'blur' }
  ],
  type: [
    { required: true, message: '请选择组织类型', trigger: 'change' }
  ]
};

// 工具方法
const getTypeText = (type: string) => {
  const typeMap: Record<string, string> = {
    company: '公司',
    department: '部门',
    team: '团队'
  };
  return typeMap[type] || type;
};

const getTypeTagType = (type: string) => {
  const typeMap: Record<string, string> = {
    company: 'primary',
    department: 'success',
    team: 'warning'
  };
  return typeMap[type] || '';
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString('zh-CN');
};

// 重置表单
const resetForm = () => {
  formData.name = '';
  formData.code = '';
  formData.type = 'department';
  formData.description = '';
  formData.status = 'active';
  isEditing.value = false;
  editingId.value = '';
  formRef.value?.clearValidate();
};

// 加载组织列表
const loadOrganizations = async () => {
  loading.value = true;
  try {
    const response = await getOrganizations();
    if (Array.isArray(response)) {
      organizations.value = response;
    } else if (response?.data && Array.isArray(response.data)) {
      organizations.value = response.data;
    } else {
      organizations.value = [];
    }
  } catch (error) {
    console.error('加载组织列表失败:', error);
    ElMessage.error(organizationErrorHandler.list.getErrorMessage(error));
    organizations.value = [];
  } finally {
    loading.value = false;
  }
};

// 查看组织详情
const viewOrganization = (org: Organization) => {
  viewingOrganization.value = org;
  showViewDialog.value = true;
};

// 编辑组织
const editOrganization = (org: Organization) => {
  isEditing.value = true;
  editingId.value = org.id;
  formData.name = org.name;
  formData.code = org.code || '';
  formData.type = org.type;
  formData.description = org.description || '';
  formData.status = org.status;
  showCreateDialog.value = true;
};

// 从查看页面进入编辑
const editFromView = () => {
  if (viewingOrganization.value) {
    showViewDialog.value = false;
    editOrganization(viewingOrganization.value);
  }
};

// 删除组织
const deleteOrganization = async (org: Organization) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除组织"${org.name}" 吗？此操作不可恢复。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    
    await deleteOrganizationApi(org.id);
    ElMessage.success('删除成功');
    await loadOrganizations();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除组织失败:', error);
      ElMessage.error(organizationErrorHandler.delete.getErrorMessage(error));
    }
  }
};

// 提交表单
const submitForm = async () => {
  if (!formRef.value) return;
  
  try {
      await formRef.value.validate();
      submitting.value = true;
      
      if (isEditing.value) {
        const updateData: UpdateOrganizationRequest = {
          name: formData.name,
          code: formData.code,
          type: formData.type,
          description: formData.description,
          status: formData.status
        };
        await updateOrganization(editingId.value, updateData);
        ElMessage.success('更新成功');
      } else {
        const createData: CreateOrganizationRequest = {
          name: formData.name,
          code: formData.code,
          type: formData.type,
          description: formData.description
        };
        await createOrganization(createData);
        ElMessage.success('创建成功');
      }
    
    showCreateDialog.value = false;
    resetForm();
    await loadOrganizations();
  } catch (error) {
    console.error('提交失败:', error);
    ElMessage.error(isEditing.value ? organizationErrorHandler.update.getErrorMessage(error) : organizationErrorHandler.create.getErrorMessage(error));
  } finally {
    submitting.value = false;
  }
};

// 监听对话框关闭
const handleDialogClose = () => {
  resetForm();
};

// 生命周期
onMounted(() => {
  loadOrganizations();
});
</script>

<style scoped>
/* 弹窗滚动样式 */
:deep(.el-dialog) {
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

:deep(.el-dialog__body) {
  flex: 1;
  overflow-y: auto;
  max-height: calc(90vh - 120px);
  
  /* 自定义滚动条样式 */
  &::-webkit-scrollbar {
    width: 8px;
  }
  
  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 4px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 4px;
    
    &:hover {
      background: #a8a8a8;
    }
  }
}

:deep(.el-dialog__footer) {
  flex-shrink: 0;
  border-top: 1px solid #f0f0f0;
  padding: 16px 24px;
}

.organization-simple {
  padding: 20px;
  background: #f5f7fa;
  min-height: 100vh;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 0 4px;
}

.page-header h1 {
  margin: 0;
  color: #303133;
  font-size: 24px;
  font-weight: 600;
}

.organization-list {
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding: 0 4px;
}

.total-count {
  color: #909399;
  font-size: 14px;
}

.org-name {
  display: flex;
  align-items: center;
  gap: 8px;
}

.org-icon {
  color: #409eff;
}

.org-detail {
  padding: 16px 0;
}

.detail-item {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  gap: 12px;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.detail-item label {
  font-weight: 600;
  color: #606266;
  min-width: 80px;
  flex-shrink: 0;
}

.detail-item span {
  color: #303133;
  word-break: break-all;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .organization-simple {
    padding: 16px;
  }
  
  .page-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }
  
  .page-header h1 {
    text-align: center;
  }
}
</style>
