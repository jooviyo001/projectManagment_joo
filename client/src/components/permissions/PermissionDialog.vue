<template>
  <el-dialog
    :model-value="visible"
    @update:model-value="handleVisibleChange"
    :title="isEdit ? '编辑权限' : '新增权限'"
    width="600px"
    :before-close="handleClose"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-width="100px"
    >
      <el-form-item label="权限名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入权限名称" />
      </el-form-item>
      
      <el-form-item label="权限代码" prop="code">
        <el-input 
          v-model="formData.code" 
          placeholder="请输入权限代码，如：user:create"
          :disabled="isEdit"
        />
      </el-form-item>
      
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入权限描述"
        />
      </el-form-item>
      
      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="模块" prop="module">
            <el-select v-model="formData.module" placeholder="选择模块" filterable allow-create>
              <el-option
                v-for="module in modules"
                :key="module"
                :label="module"
                :value="module"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="资源" prop="resource">
            <el-select v-model="formData.resource" placeholder="选择资源" filterable allow-create>
              <el-option
                v-for="resource in resources"
                :key="resource"
                :label="resource"
                :value="resource"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="操作" prop="action">
            <el-select v-model="formData.action" placeholder="选择操作" filterable allow-create>
              <el-option
                v-for="action in actions"
                :key="action"
                :label="action"
                :value="action"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="权限类型" prop="type">
            <el-select v-model="formData.type" placeholder="选择权限类型">
              <el-option label="菜单权限" value="menu" />
              <el-option label="按钮权限" value="button" />
              <el-option label="数据权限" value="data" />
              <el-option label="API权限" value="api" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="状态" prop="status">
            <el-select v-model="formData.status" placeholder="选择状态">
              <el-option label="启用" value="active" />
              <el-option label="禁用" value="inactive" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      
      <el-form-item label="父级权限" prop="parent_id">
        <el-tree-select
          v-model="formData.parent_id"
          :data="permissionTree"
          :props="treeProps"
          placeholder="选择父级权限（可选）"
          clearable
          check-strictly
        />
      </el-form-item>
      
      <el-form-item label="排序" prop="sort_order">
        <el-input-number
          v-model="formData.sort_order"
          :min="0"
          :max="9999"
          placeholder="排序值"
        />
      </el-form-item>
      

    </el-form>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleSubmit">
          {{ isEdit ? '更新' : '创建' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import type { Permission, PermissionFormData } from '@/types/permission'
import type { FlatPermission } from '@/types/permissionOptimized'
import { PermissionModule, PermissionAction, PermissionType, PermissionStatus } from '@/types/permission'

interface Props {
  visible: boolean
  permission?: FlatPermission | Permission
  permissions?: (FlatPermission | Permission)[]
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  permissions: () => []
})

const emit = defineEmits<{
  'update:visible': [visible: boolean]
  submit: [data: PermissionFormData]
  close: []
}>()

const formRef = ref<FormInstance>()
const formData = reactive<PermissionFormData>({
  name: '',
  code: '',
  description: '',
  module: PermissionModule.USER,
  resource: '',
  action: PermissionAction.VIEW,
  type: PermissionType.PAGE,
  status: PermissionStatus.ACTIVE,
  parent_id: undefined,
  sort_order: 0
})

const isEdit = computed(() => !!props.permission)

const rules: FormRules = {
  name: [
    { required: true, message: '请输入权限名称', trigger: 'blur' },
    { min: 2, max: 50, message: '权限名称长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入权限代码', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_:]*$/, message: '权限代码格式不正确', trigger: 'blur' }
  ],
  module: [
    { required: true, message: '请选择模块', trigger: 'change' }
  ],
  resource: [
    { required: true, message: '请选择资源', trigger: 'change' }
  ],
  action: [
    { required: true, message: '请选择操作', trigger: 'change' }
  ],
  type: [
    { required: true, message: '请选择权限类型', trigger: 'change' }
  ],
  status: [
    { required: true, message: '请选择状态', trigger: 'change' }
  ]
}

// 预定义选项
const modules = ['用户管理', '角色管理', '权限管理', '项目管理', '任务管理', '缺陷管理', '文档管理', '组织管理']
const resources = ['用户', '角色', '权限', '项目', '任务', '缺陷', '文档', '组织']
const actions = ['查看', '创建', '编辑', '删除', '导出', '导入', '审核', '分配']

const treeProps = {
  children: 'children',
  label: 'name',
  value: 'id'
}

// 构建权限树
const permissionTree = computed(() => {
  const buildTree = (permissions: (FlatPermission | Permission)[], parentId: string | null = null): any[] => {
    return permissions
      .filter(p => 'parent_id' in p ? p.parent_id === parentId : false)
      .map(p => ({
        id: p.id,
        name: p.name,
        children: buildTree(permissions, p.id)
      }))
  }
  return buildTree(props.permissions)
})

const handleSubmit = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    const submitData: PermissionFormData = {
      code: formData.code || '',
      name: formData.name || '',
      description: formData.description,
      resource: formData.resource as any,
      action: formData.action!,
      status: formData.status!,
      sort_order: formData.sort_order || 0,
      module: formData.module!,
      type: formData.type!
    }
    emit('submit', submitData)
  } catch (error) {
    ElMessage.error('请检查表单输入')
  }
}

const handleVisibleChange = (visible: boolean) => {
  emit('update:visible', visible)
}

const handleClose = () => {
  emit('update:visible', false)
  emit('close')
}

const resetForm = () => {
  Object.assign(formData, {
    name: '',
    code: '',
    description: '',
    module: PermissionModule.USER,
    resource: '',
    action: PermissionAction.VIEW,
    type: PermissionType.PAGE,
    status: PermissionStatus.ACTIVE,
    parent_id: undefined,
    sort_order: 0
  })
  formRef.value?.clearValidate()
}

// 监听权限变化，填充表单
watch(() => props.permission, (permission) => {
  if (permission) {
    Object.assign(formData, {
      ...permission,
      parent_id: 'parent_id' in permission ? permission.parent_id : undefined
    })
  } else {
    resetForm()
  }
}, { immediate: true })

// 监听对话框显示状态
watch(() => props.visible, (visible) => {
  if (!visible) {
    resetForm()
  }
})
</script>

<style scoped>
.dialog-footer {
  text-align: right;
}

:deep(.el-tree-select) {
  width: 100%;
}
</style>