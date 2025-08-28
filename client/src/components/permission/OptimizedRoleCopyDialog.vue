<template>
  <el-dialog
    v-model="dialogVisible"
    title="复制角色"
    width="600px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="role-copy-content">
      <div class="source-role-info">
        <h4>源角色信息</h4>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="角色名称">{{ sourceRole?.name }}</el-descriptions-item>
          <el-descriptions-item label="角色编码">{{ sourceRole?.code }}</el-descriptions-item>
          <el-descriptions-item label="角色状态">
            <el-tag :type="sourceRole?.status === 'active' ? 'success' : 'info'">
              {{ sourceRole?.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="权限数量">
            {{ sourceRole?.permission_count || 0 }}
          </el-descriptions-item>
          <el-descriptions-item label="角色描述" :span="2">
            {{ sourceRole?.description || '无' }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
      
      <div class="copy-form">
        <h4>新角色信息</h4>
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-width="100px"
        >
          <el-form-item label="角色名称" prop="name">
            <el-input
              v-model="form.name"
              placeholder="请输入角色名称"
              maxlength="50"
              show-word-limit
            />
          </el-form-item>
          
          <el-form-item label="角色编码" prop="code">
            <el-input
              v-model="form.code"
              placeholder="请输入角色编码"
              maxlength="50"
              show-word-limit
            />
          </el-form-item>
          
          <el-form-item label="角色状态" prop="status">
            <el-radio-group v-model="form.status">
              <el-radio :label="PermissionStatus.ACTIVE">启用</el-radio>
              <el-radio :label="PermissionStatus.INACTIVE">禁用</el-radio>
            </el-radio-group>
          </el-form-item>
          
          <el-form-item label="角色描述" prop="description">
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="3"
              placeholder="请输入角色描述"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>
        </el-form>
        
        <div class="copy-options">
          <h4>复制选项</h4>
          <el-checkbox-group v-model="copyOptions">
            <el-checkbox label="permissions">复制权限配置</el-checkbox>
            <el-checkbox label="settings">复制角色设置</el-checkbox>
            <el-checkbox label="metadata">复制元数据</el-checkbox>
          </el-checkbox-group>
        </div>
      </div>
    </div>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button 
          type="primary" 
          @click="handleSubmit"
          :loading="submitting"
        >
          确认复制
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import type { OptimizedRole } from '@/types/permissionOptimized';
import { PermissionStatus } from '@/types/permissionOptimized';

interface Props {
  modelValue: boolean;
  sourceRole?: OptimizedRole | null;
}

interface Emits {
  'update:modelValue': [value: boolean];
  'success': [role: OptimizedRole];
}

const props = withDefaults(defineProps<Props>(), {
  sourceRole: null
});

const emit = defineEmits<Emits>();

const formRef = ref<FormInstance>();
const submitting = ref(false);

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});

const form = reactive({
  name: '',
  code: '',
  status: PermissionStatus.ACTIVE,
  description: ''
});

const copyOptions = ref(['permissions', 'settings']);

const rules: FormRules = {
  name: [
    { required: true, message: '请输入角色名称', trigger: 'blur' },
    { min: 2, max: 50, message: '角色名称长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入角色编码', trigger: 'blur' },
    { min: 2, max: 50, message: '角色编码长度在 2 到 50 个字符', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_-]+$/, message: '角色编码只能包含字母、数字、下划线和连字符', trigger: 'blur' }
  ],
  status: [
    { required: true, message: '请选择角色状态', trigger: 'change' }
  ]
};

watch(() => props.sourceRole, (newRole) => {
  if (newRole && props.modelValue) {
    // 基于源角色生成新角色信息
    form.name = `${newRole.name}_副本`;
    form.code = `${newRole.code}_copy`;
    form.status = PermissionStatus.INACTIVE; // 默认禁用
    form.description = newRole.description ? `${newRole.description}（复制）` : '';
  }
}, { immediate: true });

const handleSubmit = async () => {
  if (!formRef.value || !props.sourceRole) return;
  
  try {
    await formRef.value.validate();
    
    submitting.value = true;
    
    // 构建复制请求数据
    const copyData = {
      source_role_id: props.sourceRole.id,
      name: form.name,
      code: form.code,
      status: form.status,
      description: form.description,
      copy_options: copyOptions.value
    };
    
    // 这里应该调用实际的API
    // const newRole = await roleApi.copyRole(copyData);
    
    // 模拟API调用
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const newRole: OptimizedRole = {
      id: Date.now().toString(),
      name: form.name,
      code: form.code,
      status: form.status,
      description: form.description,
      permission_ids: props.sourceRole.permission_ids,
      sort_order: props.sourceRole.sort_order,
      is_system: false,
      type: props.sourceRole.type,
      is_default: props.sourceRole.is_default,
      priority: props.sourceRole.priority,
      permission_count: copyOptions.value.includes('permissions') ? props.sourceRole.permission_count : 0,
      user_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    ElMessage.success('角色复制成功');
    emit('success', newRole);
    handleClose();
    
  } catch (error) {
    console.error('复制角色失败:', error);
    ElMessage.error('复制角色失败，请重试');
  } finally {
    submitting.value = false;
  }
};

const handleClose = () => {
  dialogVisible.value = false;
  
  // 重置表单
  if (formRef.value) {
    formRef.value.resetFields();
  }
  copyOptions.value = ['permissions', 'settings'];
};
</script>

<style scoped>
.role-copy-content {
  max-height: 600px;
  overflow-y: auto;
}

.source-role-info {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.copy-form h4,
.source-role-info h4,
.copy-options h4 {
  margin: 10px 0;
  color: #303133;
}

.copy-options {
  margin-top: 20px;
  padding: 15px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background-color: #fafafa;
}

.dialog-footer {
  text-align: right;
}
</style>