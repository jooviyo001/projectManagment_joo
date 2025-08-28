<template>
  <el-dialog
    :model-value="visible"
    :title="readonly ? '查看组织' : (editingOrganization ? '编辑组织' : '创建新组织')"
    width="800px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    @update:model-value="emit('update:visible', $event)"
    @close="handleClose"
    class="organization-form-dialog"
  >
    <!-- 对话框头部 -->
    <div class="dialog-header">
      <div class="header-icon">
        <el-icon :size="24" color="#409EFF">
          <OfficeBuilding />
        </el-icon>
      </div>
      <div class="header-content">
        <h3>{{ readonly ? '查看组织信息' : (editingOrganization ? '编辑组织信息' : '创建新组织') }}</h3>
        <p>{{ readonly ? '查看组织的详细信息和配置' : (editingOrganization ? '修改组织的基本信息和配置' : '填写组织的基本信息，建立组织架构') }}</p>
      </div>
    </div>

    <!-- 步骤指示器 -->
    <el-steps :active="currentStep" align-center class="form-steps">
      <el-step title="基本信息" description="组织名称和编码" />
      <el-step title="组织配置" description="类型和层级关系" />
      <el-step title="管理设置" description="当前责任人和权限" />
    </el-steps>

    <!-- 表单内容 -->
    <div class="form-container">
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="120px"
        class="organization-form"
      >
        <!-- 第一步：基本信息 -->
        <div v-show="currentStep === 0" class="form-step">
          <el-card class="step-card" shadow="never">
            <template #header>
              <div class="step-header">
                <el-icon><Document /></el-icon>
                <span>基本信息</span>
              </div>
            </template>
            
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="组织名称" prop="name">
                  <el-input
                    v-model="form.name"
                    placeholder="请输入组织名称"
                    @blur="validateField('name')"
                    @input="handleNameInput"
                    :disabled="readonly"
                    clearable
                    size="large"
                  >
                    <template #prefix>
                      <el-icon><OfficeBuilding /></el-icon>
                    </template>
                  </el-input>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="组织编码" prop="code">
                  <el-input
                    v-model="form.code"
                    placeholder="请输入组织编码"
                    @blur="validateField('code')"
                    :disabled="readonly"
                    clearable
                    size="large"
                  >
                    <template #prefix>
                      <el-icon><Key /></el-icon>
                    </template>
                    <template #suffix>
                      <el-button
                        text
                        @click="generateCode"
                        :disabled="readonly || !form.name"
                        title="根据组织名称生成编码"
                        size="small"
                      >
                        <el-icon><Refresh /></el-icon>
                      </el-button>
                    </template>
                  </el-input>
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item label="组织描述" prop="description">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="4"
                placeholder="请输入组织描述，说明组织的职能和作用"
                :disabled="readonly"
                maxlength="200"
                show-word-limit
              />
            </el-form-item>
          </el-card>
        </div>

        <!-- 第二步：组织配置 -->
        <div v-show="currentStep === 1" class="form-step">
          <el-card class="step-card" shadow="never">
            <template #header>
              <div class="step-header">
                <el-icon><Setting /></el-icon>
                <span>组织配置</span>
              </div>
            </template>
            
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="组织类型" prop="type">
                  <el-select 
                    v-model="form.type" 
                    placeholder="请选择组织类型"
                    :disabled="readonly"
                    size="large"
                    style="width: 100%"
                  >
                    <el-option label="公司" value="company">
                      <div class="option-item">
                        <el-icon><OfficeBuilding /></el-icon>
                        <span>公司</span>
                      </div>
                    </el-option>
                    <el-option label="部门" value="department">
                      <div class="option-item">
                        <el-icon><Coordinate /></el-icon>
                        <span>部门</span>
                      </div>
                    </el-option>
                    <el-option label="团队" value="team">
                      <div class="option-item">
                        <el-icon><UserFilled /></el-icon>
                        <span>团队</span>
                      </div>
                    </el-option>
                    <el-option label="小组" value="group">
                      <div class="option-item">
                        <el-icon><Avatar /></el-icon>
                        <span>小组</span>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="排序权重" prop="sort">
                  <el-input-number 
                    v-model="form.sort" 
                    :min="0" 
                    :max="999"
                    :disabled="readonly"
                    size="large"
                    style="width: 100%"
                    placeholder="数值越小排序越靠前"
                  />
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item label="上级组织" prop="parentId">
              <el-tree-select
                v-model="form.parentId"
                :data="parentSelectData"
                :props="{ label: 'name', value: 'id' }"
                placeholder="请选择上级组织（可选）"
                :disabled="readonly"
                clearable
                check-strictly
                @change="handleParentChange"
                size="large"
                style="width: 100%"
              >
                <template #default="{ node, data }">
                  <div class="tree-option">
                    <el-icon><OfficeBuilding /></el-icon>
                    <span>{{ data.name }}</span>
                    <el-tag size="small" type="info">{{ data.type }}</el-tag>
                  </div>
                </template>
              </el-tree-select>
            </el-form-item>

            <el-form-item label="组织状态" prop="status">
              <el-radio-group v-model="form.status" :disabled="readonly" size="large">
                <el-radio-button value="active">
                  <el-icon><CircleCheck /></el-icon>
                  <span>启用</span>
                </el-radio-button>
                <el-radio-button value="inactive">
                  <el-icon><CircleClose /></el-icon>
                  <span>禁用</span>
                </el-radio-button>
              </el-radio-group>
            </el-form-item>

            <!-- 联系信息 -->
            <el-divider content-position="left">
              <el-icon><Phone /></el-icon>
              <span style="margin-left: 8px;">联系信息</span>
            </el-divider>
            
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="地址" prop="address">
                  <el-input 
                    v-model="form.address" 
                    placeholder="请输入组织地址"
                    :disabled="readonly"
                    size="large"
                    maxlength="100"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="电话" prop="phone">
                  <el-input 
                    v-model="form.phone" 
                    placeholder="请输入联系电话"
                    :disabled="readonly"
                    size="large"
                    maxlength="20"
                  />
                </el-form-item>
              </el-col>
            </el-row>
            
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="邮箱" prop="email">
                  <el-input 
                    v-model="form.email" 
                    placeholder="请输入邮箱地址"
                    :disabled="readonly"
                    size="large"
                    maxlength="50"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="网站" prop="website">
                  <el-input 
                    v-model="form.website" 
                    placeholder="请输入网站地址"
                    :disabled="readonly"
                    size="large"
                    maxlength="100"
                  />
                </el-form-item>
              </el-col>
            </el-row>
          </el-card>
        </div>

        <!-- 第三步：管理设置 -->
        <div v-show="currentStep === 2" class="form-step">
          <el-card class="step-card" shadow="never">
            <template #header>
              <div class="step-header">
                <el-icon><UserIcon /></el-icon>
                <span>管理设置</span>
              </div>
            </template>
            
            <el-form-item label="组织当前责任人" prop="managerId">
              <el-select 
                v-model="form.managerId" 
                placeholder="请选择组织当前责任人（可选）" 
                :disabled="readonly"
                clearable 
                filterable
                size="large"
                style="width: 100%"
              >
                <el-option
                  v-for="user in managers"
                  :key="user.id"
                  :label="user.name || user.username || 'Unknown User'"
                  :value="user.id"
                >
                  <div class="manager-option">
                    <el-avatar :size="24" :src="user.avatar">
                      {{ user.name ? user.name.charAt(0) : (user.username ? user.username.charAt(0) : '?') }}
                    </el-avatar>
                    <div class="manager-info">
                      <div class="manager-main">
                        <span class="manager-name">{{ user.name || user.username || 'Unknown User' }}</span>
                        <span class="manager-role">{{ user.role || 'No Role' }}</span>
                      </div>
                      <div class="manager-meta">
                        <span class="manager-created" v-if="user.created_at">
                          创建时间：{{ formatDate(user.created_at) }}
                        </span>
                      </div>
                    </div>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>

            <!-- 预览信息 -->
            <div class="preview-section">
              <h4>组织信息预览</h4>
              <el-card class="preview-card" shadow="never">
                <div class="preview-content">
                  <div class="preview-item">
                    <span class="preview-label">组织名称：</span>
                    <span class="preview-value">{{ form.name || '未填写' }}</span>
                  </div>
                  <div class="preview-item">
                    <span class="preview-label">组织编码：</span>
                    <span class="preview-value">{{ form.code || '未填写' }}</span>
                  </div>
                  <div class="preview-item">
                    <span class="preview-label">组织类型：</span>
                    <span class="preview-value">{{ getTypeLabel(form.type) }}</span>
                  </div>
                  <div class="preview-item">
                    <span class="preview-label">上级组织：</span>
                    <span class="preview-value">{{ getParentName() || '无' }}</span>
                  </div>
                  <div class="preview-item">
                    <span class="preview-label">当前责任人：</span>
                    <span class="preview-value">{{ getManagerName() || '未指定' }}</span>
                  </div>
                  <div class="preview-item">
                    <span class="preview-label">状态：</span>
                    <el-tag :type="form.status === 'active' ? 'success' : 'danger'">
                      {{ form.status === 'active' ? '启用' : '禁用' }}
                    </el-tag>
                  </div>
                  <div class="preview-item" v-if="form.address">
                    <span class="preview-label">地址：</span>
                    <span class="preview-value">{{ form.address }}</span>
                  </div>
                  <div class="preview-item" v-if="form.phone">
                    <span class="preview-label">电话：</span>
                    <span class="preview-value">{{ form.phone }}</span>
                  </div>
                  <div class="preview-item" v-if="form.email">
                    <span class="preview-label">邮箱：</span>
                    <span class="preview-value">{{ form.email }}</span>
                  </div>
                  <div class="preview-item" v-if="form.website">
                    <span class="preview-label">网站：</span>
                    <span class="preview-value">{{ form.website }}</span>
                  </div>
                </div>
              </el-card>
            </div>
          </el-card>
        </div>
      </el-form>
    </div>

    <!-- 对话框底部 -->
    <template #footer>
      <div class="dialog-footer">
        <div class="footer-left">
          <el-button v-if="!readonly && currentStep > 0" @click="prevStep" :icon="ArrowLeft" size="default">
            上一步
          </el-button>
        </div>
        <div class="footer-right">
          <el-button @click="handleClose" size="default">{{ readonly ? '关闭' : '取消' }}</el-button>
          <el-button 
            v-if="!readonly && currentStep < 2" 
            type="primary" 
            @click="nextStep"
            :icon="ArrowRight"
            size="default"
          >
            下一步
          </el-button>
          <el-button 
            v-if="!readonly && currentStep >= 2"
            type="primary" 
            @click="handleSubmit" 
            :loading="submitting"
            :icon="Check"
            size="default"
          >
            {{ editingOrganization ? '更新组织' : '创建组织' }}
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { ElMessage, ElForm } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { 
  OfficeBuilding, 
  Document, 
  Setting, 
  User as UserIcon, 
  Key, 
  Refresh, 
  Coordinate, 
  UserFilled, 
  Avatar, 
  CircleCheck, 
  CircleClose, 
  ArrowLeft, 
  ArrowRight, 
  Check,
  Phone
} from '@element-plus/icons-vue'
import { getOrganizations, createOrganization, updateOrganization } from '@/api/organizations'
import type { Organization, User, OrganizationType, OrganizationForm as OrganizationFormType, OrganizationStatus } from '@/types'

// Props
interface Props {
  visible: boolean
  editingOrganization?: Organization | null
  organizations: Organization[]
  managers: User[]
  readonly?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  editingOrganization: null,
  readonly: false
})

// Emits
const emit = defineEmits<{
  'update:visible': [value: boolean]
  'success': []
}>()

// Refs
const formRef = ref<FormInstance>()
const submitting = ref(false)
const currentStep = ref(0)

// 表单数据
const form: OrganizationFormType = reactive({
  name: '',
  code: '',
  type: 'company',
  parentId: null,
  managerId: null,
  description: '',
  sort: 0,
  status: 'active',
  address: '',
  phone: '',
  email: '',
  website: ''
})

// 计算属性
const parentSelectData = computed(() => {
  if (!props.editingOrganization) {
    return props.organizations
  }
  
  // 编辑时过滤掉自己和子组织
  return props.organizations.filter(org => {
    if (String(org.id) === String(props.editingOrganization!.id)) {
      return false
    }
    return !isChildOrganization(props.organizations, String(org.id), String(props.editingOrganization!.id))
  })
})

// 工具函数
const isChildOrganization = (organizations: Organization[], orgId: string, parentId: string): boolean => {
  const org = organizations.find(o => String(o.id) === orgId)
  if (!org || (org.parentId === undefined || org.parentId === null)) return false
  
  if (String(org.parentId) === parentId) return true
  return isChildOrganization(organizations, String(org.parentId), parentId)
}

// 预览相关方法
const getTypeLabel = (type: string) => {
  const typeMap = {
    company: '公司',
    department_name: '部门',
    team: '团队',
    group: '小组'
  }
  return typeMap[type as keyof typeof typeMap] || '未选择'
}

const getParentName = () => {
  if (!form.parentId) return null
  const parent = props.organizations.find(org => String(org.id) === form.parentId)
  return parent?.name
}

const getManagerName = () => {
  if (!form.managerId) return null
  const manager = props.managers.find(user => String(user.id) === form.managerId)
  return manager?.name || manager?.username
}

// 日期格式化函数
const formatDate = (dateString: string) => {
  if (!dateString) return ''
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  } catch (error) {
    return dateString
  }
}

// 自定义验证器
const validateNameUnique = (_rule: any, value: string, callback: any) => {
  try {
    if (!value) {
      callback()
      return
    }

    // 确保 props.organizations 是数组
    if (!Array.isArray(props.organizations)) {
      console.warn('organizations 不是数组:', props.organizations)
      callback()
      return
    }

    const currentParentId = form.parentId
    const existingOrg = props.organizations.find(org => {
      if (props.editingOrganization && String(org.id) === String(props.editingOrganization.id)) {
        return false
      }
      const isSameLevel = org.parentId === currentParentId
      return isSameLevel && org.name === value
    })

    if (existingOrg) {
      callback(new Error('同级组织中已存在相同名称，请使用其他名称'))
    } else {
      callback()
    }
  } catch (error) {
    console.warn('名称验证器错误:', error)
    callback()
  }
}

const validateCodeUnique = (_rule: any, value: string, callback: any) => {
  try {
    if (!value) {
      callback()
      return
    }

    // 确保 props.organizations 是数组
    if (!Array.isArray(props.organizations)) {
      console.warn('organizations 不是数组:', props.organizations)
      callback()
      return
    }

    const existingOrg = props.organizations.find(org => {
      if (props.editingOrganization && String(org.id) === String(props.editingOrganization.id)) {
        return false
      }
      return org.code === value
    })

    if (existingOrg) {
      callback(new Error('组织编码已存在，请使用其他编码'))
    } else {
      callback()
    }
  } catch (error) {
    console.warn('编码验证器错误:', error)
    callback()
  }
}

// 表单验证规则
const formRules = {
  name: [
    { required: true, message: '请输入组织名称', trigger: 'blur' },
    { min: 2, max: 50, message: '组织名称长度在 2 到 50 个字符', trigger: 'blur' },
    { validator: validateNameUnique, trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入组织编码', trigger: 'blur' },
    { min: 2, max: 20, message: '组织编码长度在 2 到 20 个字符', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9_-]+$/, message: '组织编码只能包含字母、数字、下划线和横线', trigger: 'blur' },
    { validator: validateCodeUnique, trigger: 'blur' }
  ],
  type: [
    { required: true, message: '请选择组织类型', trigger: 'change' }
  ],
  sort: [
    { required: true, message: '请输入排序值', trigger: 'blur' },
    {
      transform(value) {
        return Number(value);
      },
      validator: (_rule: any, value: number | undefined, callback: any) => {
        if (value === undefined) {
          callback(); // 允许 undefined，因为 sort 字段在 formData 中可能为 undefined
        } else if (typeof value !== 'number' || value < 0) {
          callback(new Error('排序值必须是非负数字'));
        } else {
          callback();
        }
      },
      trigger: 'blur'
    }
  ],
  status: [
    { required: true, message: '请选择状态', trigger: 'change' }
  ]
}

// 步骤导航方法
const nextStep = async () => {
  if (currentStep.value === 0) {
    // 验证第一步的必填字段
    const fieldsToValidate = ['name', 'code']
    let isValid = true
    
    for (const field of fieldsToValidate) {
      try {
        await new Promise<void>((resolve, reject) => {
          formRef.value?.validateField(field, (valid: boolean, invalidFields?: any) => {
            if (valid) {
              resolve()
            } else {
              console.warn(`字段 ${field} 验证失败:`, invalidFields)
              reject(invalidFields)
            }
          })
        })
      } catch (error) {
        console.warn(`字段 ${field} 验证异常:`, error)
        isValid = false
      }
    }
    
    if (!isValid) {
      ElMessage.warning('请完善基本信息后再继续')
      return
    }
  }
  
  if (currentStep.value === 1) {
    // 验证第二步的必填字段
    const fieldsToValidate = ['type']
    let isValid = true
    
    for (const field of fieldsToValidate) {
      try {
        await new Promise<void>((resolve, reject) => {
          formRef.value?.validateField(field, (valid: boolean, invalidFields?: any) => {
            if (valid) {
              resolve()
            } else {
              console.warn(`字段 ${field} 验证失败:`, invalidFields)
              reject(invalidFields)
            }
          })
        })
      } catch (error) {
        console.warn(`字段 ${field} 验证异常:`, error)
        isValid = false
      }
    }
    
    if (!isValid) {
      ElMessage.warning('请完善组织配置后再继续')
      return
    }
  }
  
  if (currentStep.value < 2) {
    currentStep.value++
  }
}

const prevStep = () => {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

// 方法
const validateField = (field: string) => {
  try {
    formRef.value?.validateField(field, (valid: boolean, invalidFields?: any) => {
      if (!valid && invalidFields) {
        console.warn(`字段 ${field} 验证失败:`, invalidFields)
      }
    })
  } catch (error) {
    console.warn(`字段 ${field} 验证异常:`, error)
  }
}

const handleNameInput = () => {
  // 可以在这里添加名称输入时的逻辑
}

// 将拼音映射表移到函数外部，避免每次调用时重新创建
const pinyinMap: Record<string, string> = {
  // 组织相关常用字
  '公': 'G', '司': 'S', '部': 'B', '门': 'M', '团': 'T', '队': 'D',
  '小': 'X', '组': 'Z', '技': 'J', '术': 'S', '开': 'K', '发': 'F',
  '产': 'C', '品': 'P', '市': 'S', '场': 'C', '销': 'X', '售': 'S',
  '人': 'R', '事': 'S', '财': 'C', '务': 'W', '行': 'X', '政': 'Z',
  '运': 'Y', '营': 'Y', '客': 'K', '服': 'F', '质': 'Z', '量': 'L',
  '研': 'Y', '究': 'J', '设': 'S', '计': 'J', '测': 'C', '试': 'S',
  '维': 'W', '护': 'H', '支': 'Z', '持': 'C', '管': 'G', '理': 'L',
  '总': 'Z', '经': 'J', '办': 'B', '秘': 'M', '书': 'S', '助': 'Z',
  // 常用地名字
  '北': 'B', '京': 'J', '上': 'S', '海': 'H', '广': 'G', '州': 'Z',
  '深': 'S', '圳': 'Z', '杭': 'H', '西': 'X', '南': 'N', '成': 'C',
  '都': 'D', '重': 'C', '庆': 'Q', '天': 'T', '津': 'J', '武': 'W',
  '汉': 'H', '长': 'C', '沙': 'S', '郑': 'Z', '济': 'J',
  '青': 'Q', '岛': 'D', '大': 'D', '连': 'L', '沈': 'S',
  '阳': 'Y', '春': 'C', '石': 'S', '家': 'J', '庄': 'Z',
  '太': 'T', '原': 'Y', '银': 'Y', '川': 'C', '兰': 'L',
  '宁': 'N', '昆': 'K', '明': 'M', '贵': 'G', '福': 'F',
  '厦': 'X', '合': 'H', '肥': 'F', '苏': 'S', '锡': 'X',
  '常': 'C', '徐': 'X', '扬': 'Y', '镇': 'Z', '江': 'J',
  '温': 'W', '台': 'T', '金': 'J', '华': 'H', '山': 'S',
  '水': 'S', '东': 'D', '中': 'Z', '安': 'A', '新': 'X'
}

const generateCode = () => {
  if (!form.name) return
  
  try {
    // 智能编码生成逻辑
    let code = form.name
      // 移除特殊字符，只保留中文、英文、数字
      .replace(/[^\u4e00-\u9fa5a-zA-Z0-9\s]/g, '')
      // 将空格替换为下划线
      .replace(/\s+/g, '_')
      // 转换为大写
      .toUpperCase()
    
    // 如果包含中文，转换为拼音首字母
    if (/[\u4e00-\u9fa5]/.test(code)) {
      // 替换中文字符为拼音首字母
      code = code.replace(/[\u4e00-\u9fa5]/g, (char) => {
        return pinyinMap[char] || char
      })
    }
    
    // 确保编码长度不超过20个字符
    if (code.length > 20) {
      code = code.substring(0, 20)
    }
    
    // 如果编码为空或过短，生成默认编码
    if (!code || code.length < 2) {
      const timestamp = Date.now().toString().slice(-4)
      code = 'ORG_' + timestamp
    }
    
    // 最终验证：确保只包含字母、数字、下划线和横线
    code = code.replace(/[^A-Z0-9_-]/g, '')
    
    // 如果处理后编码为空，使用默认编码
    if (!code) {
      const timestamp = Date.now().toString().slice(-4)
      code = 'ORG_' + timestamp
    }
    
    form.code = code
  } catch (error) {
    console.error('生成组织编码时出错:', error)
    // 发生错误时使用默认编码
    const timestamp = Date.now().toString().slice(-4)
    form.code = 'ORG_' + timestamp
  }
}

const handleParentChange = () => {
  // 父级组织变更时的逻辑
}

const handleSubmit = async () => {
  try {
    await formRef.value?.validate()
    submitting.value = true
    
    const formData = {
      name: form.name,
      code: form.code,
      type: form.type,
      parent_id: form.parentId || undefined,
      manager_id: form.managerId || undefined,
      description: form.description || undefined,
      sort: form.sort !== undefined && form.sort !== null ? Number(form.sort) : 0,
      status: form.status,
      // 联系信息
      address: form.address || undefined,
      phone: form.phone || undefined,
      email: form.email || undefined,
      website: form.website || undefined,
      // 企业信息
      // establishedDate: form.establishedDate || undefined,
      // legalRepresentative: form.legalRepresentative || undefined,
      // businessLicense: form.businessLicense || undefined,
      // taxNumber: form.taxNumber || undefined,
      // // 银行信息
      // bankAccount: form.bankAccount || undefined,
      // bankName: form.bankName || undefined
    }
    
    if (props.editingOrganization) {
      await updateOrganization(String(props.editingOrganization.id), formData)
      ElMessage.success('组织更新成功')
    } else {
      await createOrganization(formData)
      ElMessage.success('组织创建成功')
    }
    
    emit('success')
    handleClose()
  } catch (error) {
    console.warn('表单验证失败:', error)
    if (error && typeof error === 'object' && 'name' in error) {
      console.warn('name字段验证错误:', error.name)
    }
    ElMessage.error('请检查表单信息是否完整正确')
  } finally {
    submitting.value = false
  }
}

const handleClose = () => {
  emit('update:visible', false)
}

// 重置表单函数
const resetForm = () => {
  try {
    Object.assign(form, {
      name: '',
      code: '',
      type: 'company' as OrganizationType,
      parentId: null as string | null,
      managerId: null as string | null,
      description: '',
      sort: 0,
      status: 'active' as OrganizationStatus,
      address: '',
      phone: '',
      email: '',
      website: '',
      // 企业信息和银行信息
      // establishedDate: '',
      // legalRepresentative: '',
      // businessLicense: '',
      // taxNumber: '',
      // bankAccount: '',
      // bankName: ''
    })
    currentStep.value = 0
    // 使用 nextTick 确保 DOM 更新后再清除验证
    nextTick(() => {
      formRef.value?.clearValidate()
    })
  } catch (error) {
    console.warn('重置表单时出错:', error)
  }
}

// 监听编辑组织变化
watch(() => props.editingOrganization, (newVal) => {
  try {
    if (newVal) {
      // 确保 newVal 是有效的对象
      if (typeof newVal !== 'object' || newVal === null) {
        console.warn('editingOrganization 不是有效对象:', newVal)
        resetForm()
        return
      }
      
      Object.assign(form, {
        name: newVal.name || '',
        code: newVal.code || '',
        type: newVal.type || 'company',
        parentId: newVal.parentId || null,
        managerId: newVal.managerId || null,
        description: newVal.description || '',
        sort: newVal.sort || 0,
        status: newVal.status || 'active',
        address: newVal.address || '',
        phone: newVal.phone || '',
        email: newVal.email || '',
        website: newVal.website || '',
        // 企业信息和银行信息
        // establishedDate: newVal.establishedDate || '',
        // legalRepresentative: newVal.legalRepresentative || '',
        // businessLicense: newVal.businessLicense || '',
        // taxNumber: newVal.taxNumber || '',
        // bankAccount: newVal.bankAccount || '',
        // bankName: newVal.bankName || ''
      })
      
      // 清除之前的验证错误
      nextTick(() => {
        formRef.value?.clearValidate()
      })
    } else {
      resetForm()
    }
  } catch (error) {
    console.warn('监听编辑组织变化时出错:', error)
    resetForm()
  }
}, { immediate: true })

// 监听对话框显示状态
watch(() => props.visible, (newVal) => {
  if (!newVal) {
    resetForm()
  } else {
    currentStep.value = 0
  }
})

// 暴露方法
defineExpose({
  resetForm,
  validateField
})
</script>

<style scoped lang="less">
@import '@/styles/organization/organization-form.less';
</style>