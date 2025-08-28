<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="600px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      :disabled="mode === 'view'"
    >
      <el-form-item label="角色名称" prop="name">
        <el-input
          v-model="formData.name"
          placeholder="请输入角色名称"
          maxlength="50"
          show-word-limit
        />
      </el-form-item>
      
      <el-form-item label="角色编码" prop="code">
        <el-input
          v-model="formData.code"
          placeholder="请输入角色编码"
          maxlength="50"
          show-word-limit
        />
      </el-form-item>
      
      <el-form-item label="角色描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入角色描述"
          maxlength="200"
          show-word-limit
        />
      </el-form-item>
      
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio :label="PermissionStatus.ACTIVE">启用</el-radio>
          <el-radio :label="PermissionStatus.INACTIVE">禁用</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button
          v-if="mode !== 'view'"
          type="primary"
          :loading="loading"
          @click="handleSubmit"
        >
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import type { OptimizedRole } from '@/types/permissionOptimized';
import { PermissionStatus } from '@/types/permissionOptimized';

interface Props {
  modelValue: boolean;
  mode: 'create' | 'edit' | 'view';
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

const formRef = ref<FormInstance>();
const loading = ref(false);

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});

const dialogTitle = computed(() => {
  const titles = {
    create: '创建角色',
    edit: '编辑角色',
    view: '查看角色'
  };
  return titles[props.mode];
});

const formData = reactive({
  name: '',
  code: '',
  description: '',
  status: PermissionStatus.ACTIVE
});

const formRules: FormRules = {
  name: [
    { required: true, message: '请输入角色名称', trigger: 'blur' },
    { min: 2, max: 50, message: '角色名称长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入角色编码', trigger: 'blur' },
    { min: 2, max: 50, message: '角色编码长度在 2 到 50 个字符', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_-]+$/, message: '角色编码只能包含字母、数字、下划线和连字符', trigger: 'blur' }
  ],
  description: [
    { max: 200, message: '描述长度不能超过 200 个字符', trigger: 'blur' }
  ]
};

const resetForm = () => {
  Object.assign(formData, {
    name: '',
    code: '',
    description: '',
    status: PermissionStatus.ACTIVE
  });
  formRef.value?.clearValidate();
};

watch(() => props.role, (newRole) => {
  if (newRole) {
    Object.assign(formData, {
      name: newRole.name,
      code: newRole.code,
      description: newRole.description || '',
      status: newRole.status
    });
  } else {
    resetForm();
  }
}, { immediate: true });

const handleClose = () => {
  dialogVisible.value = false;
  resetForm();
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  
  try {
    await formRef.value.validate();
    loading.value = true;
    
    // 这里应该调用API保存数据
    // 暂时模拟异步操作
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    ElMessage.success(props.mode === 'create' ? '创建成功' : '更新成功');
    emit('success');
    handleClose();
  } catch (error) {
    console.error('表单验证失败:', error);
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.dialog-footer {
  text-align: right;
}
</style>