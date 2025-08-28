<template>
  <el-dialog
    v-model="dialogVisible"
    :title="mode === 'create' ? '新增职位' : '编辑职位'"
    width="900px"
    :before-close="handleClose"
    class="position-dialog"
    align-center
    destroy-on-close
  >
    <template #header>
      <div class="dialog-header">
        <div class="header-main">
          <div class="header-icon">
            <div class="icon-wrapper">
              <el-icon class="dialog-icon"><Briefcase /></el-icon>
            </div>
          </div>
          <div class="header-content">
            <h2 class="dialog-title">{{ mode === 'create' ? '新增职位' : '编辑职位' }}</h2>
            <p class="dialog-subtitle">{{ mode === 'create' ? '创建新的职位信息，完善组织架构' : '修改现有职位信息，保持数据准确' }}</p>
          </div>
          <div class="header-actions">
            <div class="template-selector" v-if="mode === 'create'">
              <el-select
                v-model="selectedTemplate"
                placeholder="选择模板"
                size="default"
                class="template-select"
                @change="applyTemplate"
                clearable
              >
                <template #prefix>
                  <el-icon><Document /></el-icon>
                </template>
                <el-option
                  v-for="template in positionTemplates"
                  :key="template.id"
                  :label="template.name"
                  :value="template.id"
                >
                  <div class="template-option">
                    <el-icon><Document /></el-icon>
                    <span>{{ template.name }}</span>
                  </div>
                </el-option>
              </el-select>
            </div>
          </div>
        </div>
        <div class="header-progress">
          <div class="progress-indicator">
            <div class="step-item active">
              <div class="step-circle">
                <el-icon><Document /></el-icon>
              </div>
              <span class="step-text">基本信息</span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <div 
      class="dialog-content"
      v-loading="initializing"
      element-loading-text="正在初始化..."
      element-loading-spinner="el-icon-loading"
      element-loading-background="rgba(255, 255, 255, 0.9)"
    >
      <div class="form-container">
        <el-form
          ref="formRef"
          :model="formData"
          :rules="formRules"
          label-width="0px"
          class="position-form"
        >
          <!-- 基本信息卡片 -->
          <div class="form-card">
            <div class="card-header">
              <div class="header-left">
                <div class="section-icon">
                  <el-icon><User /></el-icon>
                </div>
                <div class="section-info">
                  <h3 class="section-title">基本信息</h3>
                  <p class="section-desc">设置职位的基础信息和标识</p>
                </div>
              </div>
              <div class="header-right">
                <el-tag type="primary" size="small">必填</el-tag>
              </div>
            </div>
            <div class="card-content">
              <div class="form-grid">
                <div class="form-item-group">
                  <div class="form-field">
                    <label class="field-label required">
                      <el-icon><EditPen /></el-icon>
                      <span>职位名称</span>
                    </label>
                    <el-form-item prop="name">
                      <el-input
                        v-model="formData.name"
                        placeholder="请输入职位名称，如：高级前端工程师"
                        clearable
                        size="large"
                        class="field-input"
                        @input="handleNameInput"
                        @blur="validateField('name')"
                        :class="{ 'is-error': fieldErrors.name }"
                      >
                        <template #prefix>
                          <el-icon><Briefcase /></el-icon>
                        </template>
                      </el-input>
                    </el-form-item>
                    <div v-if="fieldErrors.name" class="field-tip error">
                      <el-icon><Warning /></el-icon>
                      <span>{{ fieldErrors.name }}</span>
                    </div>
                    <div v-else-if="formData.name && !fieldErrors.name" class="field-tip success">
                      <el-icon><CircleCheck /></el-icon>
                      <span>职位名称格式正确</span>
                      <span class="char-count">{{ formData.name.length }}/50</span>
                    </div>
                  </div>
                </div>
                
                <div class="form-item-group">
                  <div class="form-field">
                    <label class="field-label">
                      <el-icon><Key /></el-icon>
                      <span>职位编码</span>
                      <el-tag v-if="isCodeAutoGenerated" type="success" size="small" class="auto-tag">自动生成</el-tag>
                    </label>
                    <el-form-item prop="code">
                      <div class="input-with-button">
                        <el-input
                          v-model="formData.code"
                          placeholder="将根据职位名称和部门自动生成"
                          clearable
                          size="large"
                          class="field-input"
                          @input="handleCodeInput"
                          @blur="validateField('code')"
                          :class="{ 'is-error': fieldErrors.code }"
                          :disabled="!canEditCode"
                          :readonly="!canEditCode"
                        >
                          <template #prefix>
                            <el-icon><Key /></el-icon>
                          </template>
                        </el-input>
                        <el-button
                          type="primary"
                          size="large"
                          class="action-button"
                          @click="handleGenerateCode"
                          :loading="loadingData"
                          :disabled="!formData.name || !formData.department_id || !canEditCode"
                        >
                          <el-icon><MagicStick /></el-icon>
                          <span>生成</span>
                        </el-button>
                      </div>
                    </el-form-item>
                    <div v-if="fieldErrors.code" class="field-tip error">
                      <el-icon><Warning /></el-icon>
                      <span>{{ fieldErrors.code }}</span>
                    </div>
                    <div v-else-if="formData.code && !fieldErrors.code" class="field-tip success">
                      <el-icon><CircleCheck /></el-icon>
                      <span>编码格式正确且唯一</span>
                      <span class="char-count">{{ formData.code.length }}/20</span>
                    </div>
                    <div v-else-if="suggestedCode" class="field-tip info">
                      <el-icon><InfoFilled /></el-icon>
                      <span>建议编码：{{ suggestedCode }}</span>
              <el-button link size="small" @click="applySuggestedCode" class="apply-btn">
                应用
              </el-button>
                    </div>
                    <div v-else-if="realtimeCodePreview" class="field-tip info">
                      <el-icon><InfoFilled /></el-icon>
                      <span>预览：{{ realtimeCodePreview }}</span>
                    </div>
                  </div>
                </div>
              </div>
            
            <div class="form-item-group">
              <div class="form-field">
                <label class="field-label required">
                  <el-icon><OfficeBuilding /></el-icon>
                  <span>所属组织/部门</span>
                </label>
                <el-form-item prop="department_id">
                  <el-select
                    v-model="formData.department_id"
                    placeholder="请选择组织或部门"
                    size="large"
                    class="field-select"
                    filterable
                    @change="handleOrganizationChange"
                    @blur="validateField('department_id')"
                    :class="{ 'is-error': fieldErrors.department_id }"
                    :loading="loadingData"
                    loading-text="加载中..."
                    :disabled="loadingData || initializing"
                  >
                    <el-option
                      v-for="org in organizations"
                      :key="org.id"
                      :label="org.name"
                      :value="org.id"
                    >
                      <div class="select-option">
                        <el-icon><OfficeBuilding /></el-icon>
                        <span>{{ org.name }}</span>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>
                <div v-if="fieldErrors.department_id" class="field-tip error">
                  <el-icon><Warning /></el-icon>
                  <span>{{ fieldErrors.department_id }}</span>
                </div>
                <div v-else-if="formData.department_id && !fieldErrors.department_id" class="field-tip success">
                  <el-icon><CircleCheck /></el-icon>
                  <span>已选择：{{ getOrganizationLabel(formData.department_id) }}</span>
                </div>
              </div>
            </div>

            <div class="form-item-group">
              <div class="form-field">
                <label class="field-label required">
                  <el-icon><TrendCharts /></el-icon>
                  <span>职位级别</span>
                </label>
                <el-form-item prop="level">
                  <el-select
                    v-model="formData.level"
                    placeholder="请选择级别"
                    size="large"
                    class="field-select"
                    filterable
                    @change="handleLevelChange"
                    @blur="validateField('level')"
                    :class="{ 'is-error': fieldErrors.level }"
                  >
                    <el-option
                      v-for="level in levels"
                      :key="level.value"
                      :label="level.label"
                      :value="level.value"
                    >
                      <div class="select-option">
                        <el-icon><TrendCharts /></el-icon>
                        <span>{{ level.label }}</span>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>
                <div v-if="fieldErrors.level" class="field-tip error">
                  <el-icon><Warning /></el-icon>
                  <span>{{ fieldErrors.level }}</span>
                </div>
                <div v-else-if="formData.level && !fieldErrors.level" class="field-tip success">
                  <el-icon><CircleCheck /></el-icon>
                  <span>已选择：{{ levels.find(l => l.value === formData.level)?.label }}</span>
                </div>
              </div>
            </div>
            
            <div class="form-item-group full-width">
              <div class="form-field">
                <label class="field-label required">
                  <el-icon><Switch /></el-icon>
                  <span>职位状态</span>
                </label>
                <el-form-item prop="status">
                  <div class="status-toggle">
                    <el-radio-group 
                      v-model="formData.status" 
                      class="status-radio-group"
                      @change="handleStatusChange"
                    >
                      <el-radio-button label="active" class="status-active">
                        <el-icon><CircleCheck /></el-icon>
                        <span>启用</span>
                      </el-radio-button>
                      <el-radio-button label="inactive" class="status-inactive">
                        <el-icon><CircleClose /></el-icon>
                        <span>禁用</span>
                      </el-radio-button>
                    </el-radio-group>
                  </div>
                </el-form-item>
                <div v-if="fieldErrors.status" class="field-tip error">
                  <el-icon><Warning /></el-icon>
                  <span>{{ fieldErrors.status }}</span>
                </div>
                <div v-else-if="formData.status && !fieldErrors.status" class="field-tip success">
                  <el-icon><CircleCheck /></el-icon>
                  <span>状态：{{ formData.status === 'active' ? '启用' : '禁用' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 详细信息分组 -->
        <div class="form-section">
          <div class="section-header">
            <el-icon class="section-icon"><Document /></el-icon>
            <h4 class="section-title">详细信息</h4>
            <div class="section-line"></div>
          </div>
          
          <div class="section-content">
            <div class="form-item-group full-width">
              <div class="form-field">
                <label class="field-label">
                  <el-icon><Reading /></el-icon>
                  <span>职位描述</span>
                </label>
                <el-form-item prop="description">
                  <el-input
                    v-model="formData.description"
                    type="textarea"
                    :rows="4"
                    placeholder="请输入职位描述，包括主要工作内容和职位特点"
                    maxlength="500"
                    show-word-limit
                    class="field-textarea"
                    resize="vertical"
                    @input="handleDescriptionInput"
                    @blur="validateField('description')"
                    :class="{ 'is-error': fieldErrors.description }"
                  />
                </el-form-item>
                <div v-if="fieldErrors.description" class="field-tip error">
                  <el-icon><Warning /></el-icon>
                  <span>{{ fieldErrors.description }}</span>
                </div>
              </div>
            </div>
            
            <div class="form-item-group full-width">
              <div class="form-field">
                <label class="field-label">
                  <el-icon><List /></el-icon>
                  <span>任职要求</span>
                </label>
                <el-form-item prop="requirements">
                  <el-input
                    v-model="formData.requirements"
                    type="textarea"
                    :rows="4"
                    placeholder="请输入任职要求，包括学历、经验、技能等要求"
                    maxlength="1000"
                    show-word-limit
                    class="field-textarea"
                    resize="vertical"
                    @input="handleRequirementsInput"
                    @blur="validateField('requirements')"
                    :class="{ 'is-error': fieldErrors.requirements }"
                  />
                </el-form-item>
                <div v-if="fieldErrors.requirements" class="field-tip error">
                  <el-icon><Warning /></el-icon>
                  <span>{{ fieldErrors.requirements }}</span>
                </div>
              </div>
            </div>
            
            <div class="form-item-group full-width">
              <div class="form-field">
                <label class="field-label">
                  <el-icon><Checked /></el-icon>
                  <span>工作职责</span>
                </label>
                <el-form-item prop="responsibilities">
                  <el-input
                    v-model="formData.responsibilities"
                    type="textarea"
                    :rows="4"
                    placeholder="请输入工作职责，详细描述日常工作内容和责任范围"
                    maxlength="1000"
                    show-word-limit
                    class="field-textarea"
                    resize="vertical"
                    @input="handleResponsibilitiesInput"
                    @blur="validateField('responsibilities')"
                    :class="{ 'is-error': fieldErrors.responsibilities }"
                  />
                </el-form-item>
                <div v-if="fieldErrors.responsibilities" class="field-tip error">
                  <el-icon><Warning /></el-icon>
                  <span>{{ fieldErrors.responsibilities }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-form>
    </div>
    </div>
    
    <template #footer>
      <div class="dialog-footer">
        <button 
          class="footer-button preview-button"
          @click="showPreview"
          :disabled="loading"
        >
          <el-icon class="button-icon"><View /></el-icon>
          预览
        </button>
        <button 
          class="footer-button cancel-button"
          @click="handleClose"
          :disabled="loading || validating"
        >
          <el-icon class="button-icon"><Close /></el-icon>
          取消
        </button>
        <button 
          class="footer-button submit-button"
          @click="handleSubmit"
          :disabled="loading || validating"
          :class="{ 'is-loading': loading || validating }"
        >
          <el-icon class="button-icon" :class="{ 'loading-icon': loading || validating }">
            <Loading v-if="loading || validating" />
            <Check v-else />
          </el-icon>
          <template v-if="validating">
            验证中...
          </template>
          <template v-else-if="submitting">
            {{ mode === 'create' ? '创建中...' : '更新中...' }}
          </template>
          <template v-else-if="initializing">
            初始化中...
          </template>
          <template v-else>
            {{ mode === 'create' ? '创建职位' : '更新职位' }}
          </template>
        </button>
      </div>
    </template>
  </el-dialog>

    <!-- 预览对话框 -->
    <el-dialog
      v-model="previewVisible"
      title="职位预览"
      width="600px"
      class="preview-dialog"
      :before-close="closePreview"
    >
      <div class="preview-content">
        <div class="preview-header">
          <h2 class="position-title">{{ formData.name || '职位名称' }}</h2>
          <div class="position-meta">
            <span class="position-code">编码：{{ formData.code || '未设置' }}</span>
            <span class="position-department">部门：{{ getDepartmentLabel(formData.department_id || '') || '未选择' }}</span>
            <span class="position-level">级别：{{ formData.level || '未选择' }}</span>
          </div>
        </div>
        
        <div class="preview-section" v-if="formData.description">
          <h3>职位描述</h3>
          <p class="section-content">{{ formData.description }}</p>
        </div>
        
        <div class="preview-section" v-if="formData.requirements">
          <h3>任职要求</h3>
          <div class="section-content requirements-list">
            <div 
              v-for="(requirement, index) in formData.requirements.split('\n')"
              :key="index"
              class="requirement-item"
            >
              {{ requirement }}
            </div>
          </div>
        </div>
        
        <div class="preview-section" v-if="formData.responsibilities">
          <h3>工作职责</h3>
          <div class="section-content responsibilities-list">
            <div 
              v-for="(responsibility, index) in formData.responsibilities.split('\n')"
              :key="index"
              class="responsibility-item"
            >
              {{ responsibility }}
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <div class="preview-footer">
          <button class="preview-close-btn" @click="closePreview">
            <el-icon><Close /></el-icon>
            关闭
          </button>
        </div>
      </template>
    </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed, nextTick } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { 
  Briefcase, 
  Document, 
  User, 
  EditPen, 
  Key, 
  OfficeBuilding, 
  TrendCharts, 
  Switch, 
  CircleCheck, 
  CircleClose, 
  Reading, 
  List, 
  Checked,
  Close,
  Loading,
  Check,
  Warning,
  InfoFilled,
  QuestionFilled,
  View,
  Mic,
  Lock,
  MagicStick
} from '@element-plus/icons-vue';
import { POSITION_LEVELS } from '@/types/position';
import type { Position, PositionFormData } from '@/types/position';
import { positionApi } from '@/api/positions';
import { getOrganizations } from '@/api/organizations';
import type { Organization } from '@/api/organizations';
import {
  getOrganizationIdField,
  getOrganizationIdValue,
  createOrganizationFormData,
  extractOrganizationId,
  isValidOrganizationType,
  getOrganizationTypeDisplayName,
  filterOrganizationsByType,
  convertOrganizationsToOptions,
  findOrganizationById
} from '@/utils/organizationUtils';

interface Props {
  visible: boolean;
  position?: Position | null;
  mode: 'create' | 'edit';
}

interface Emits {
  'update:visible': [visible: boolean];
  success: [];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 表单引用
const formRef = ref<FormInstance>();
const submitting = ref(false);
const initializing = ref(false);
const validating = ref(false);
const loading = computed(() => submitting.value || initializing.value);

// 字段错误状态
const fieldErrors = reactive({
  name: '',
  code: '',
  department_id: '',
  organization_id: '',
  level: '',
  status: '',
  description: '',
  requirements: '',
  responsibilities: ''
});

// 建议的职位编码将在权限控制部分声明

// 模板相关
const selectedTemplate = ref('');
const positionTemplates = ref([
  {
    id: 'frontend-senior',
    name: '高级前端工程师',
    data: {
      name: '高级前端工程师',
      code: 'FE-001',
      department_name: 'tech',
      level: 'senior',
      description: '负责前端架构设计和核心功能开发，具备丰富的前端开发经验。',
      requirements: '1. 5年以上前端开发经验\n2. 精通Vue.js、React等主流框架\n3. 熟悉TypeScript、Webpack等工具\n4. 具备良好的代码规范和团队协作能力',
      responsibilities: '1. 负责前端架构设计和技术选型\n2. 开发和维护核心前端功能模块\n3. 指导初级开发人员，进行代码审查\n4. 参与产品需求分析和技术方案制定',
      status: 'active',
      department_id: '1'
    }
  },
  {
    id: 'backend-senior',
    name: '高级后端工程师',
    data: {
      name: '高级后端工程师',
      code: 'BE-001',
      department_name: 'tech',
      level: 'senior',
      description: '负责后端系统架构设计和核心服务开发，具备扎实的后端技术功底。',
      requirements: '1. 5年以上后端开发经验\n2. 精通Java、Python或Node.js\n3. 熟悉微服务架构和分布式系统\n4. 具备数据库设计和优化能力',
      responsibilities: '1. 设计和开发后端API接口\n2. 负责数据库设计和性能优化\n3. 参与系统架构设计和技术选型\n4. 解决复杂的技术问题和性能瓶颈',
      status: 'active',
      department_id: '1'
    }
  },
  {
    id: 'product-manager',
    name: '产品经理',
    data: {
      name: '产品经理',
      code: 'PM-001',
      department_name: 'product',
      level: 'middle',
      description: '负责产品规划和需求管理，推动产品功能的设计和实现。',
      requirements: '1. 3年以上产品管理经验\n2. 具备良好的需求分析和沟通能力\n3. 熟悉产品设计流程和用户体验\n4. 具备数据分析和市场洞察能力',
      responsibilities: '1. 制定产品发展规划和路线图\n2. 收集和分析用户需求\n3. 协调开发团队推进产品功能\n4. 跟踪产品数据和用户反馈',
      status: 'active',
      department_id: '1'
    }
  },
  {
    id: 'ui-user',
    name: 'UI设计师',
    data: {
      name: 'UI设计师',
      code: 'UI-001',
      department_name: 'design',
      level: 'middle',
      description: '负责产品界面设计和用户体验优化，创造优秀的视觉效果。',
      requirements: '1. 3年以上UI设计经验\n2. 精通Figma、Sketch等设计工具\n3. 具备良好的视觉设计能力\n4. 了解前端开发流程和规范',
      responsibilities: '1. 设计产品界面和交互原型\n2. 制定设计规范和组件库\n3. 与产品和开发团队协作\n4. 持续优化用户体验',
      status: 'active',
      department_id: '1'
    }
  }
]);

// 选项数据
const levels = POSITION_LEVELS;
const organizations = ref<Organization[]>([]);
const departments = ref<{label: string, value: string}[]>([]);
const loadingData = ref(false);

// 对话框可见性
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value)
});

// 组织相关计算属性
const selectedOrganization = computed(() => {
  const orgId = formData.organization_id || formData.department_id;
  if (!orgId || !organizations.value || organizations.value.length === 0) {
    return null;
  }
  return organizations.value.find(org => org && String(org.id) === String(orgId)) || null;
});

const selectedOrganizationType = computed(() => {
  const org = selectedOrganization.value;
  return (org && org.type) ? org.type : '';
});

const currentIdField = computed(() => {
  return selectedOrganizationType.value ? getOrganizationIdField(selectedOrganizationType.value) : 'department_id';
});

const currentOrganizationId = computed(() => {
  const orgType = selectedOrganizationType.value;
  return extractOrganizationId(formData, orgType || undefined);
});

// 表单数据
const formData = reactive<PositionFormData>({
  name: '',
  code: '',
  level: '',
  description: '',
  requirements: '',
  responsibilities: '',
  status: 'active',
  organization_id: '',
  organization_name: '',
  department_id: '',
  department_name: ''
});

// 表单验证规则
const formRules: FormRules = {
  name: [
    { required: true, message: '请输入职位名称', trigger: 'blur' },
    { min: 2, max: 50, message: '职位名称长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  code: [
    { max: 20, message: '职位编码不能超过 20 个字符', trigger: 'blur' }
  ],
  department_name: [
    { required: true, message: '请选择所属部门', trigger: 'change' }
  ],
  level: [
    { required: true, message: '请选择职位级别', trigger: 'change' }
  ],
  department_id: [
    { required: true, message: '请选择所属组织', trigger: 'change' }
  ],
  description: [
    { max: 500, message: '职位描述不能超过 500 个字符', trigger: 'blur' }
  ],
  requirements: [
    { max: 1000, message: '任职要求不能超过 1000 个字符', trigger: 'blur' }
  ],
  responsibilities: [
    { max: 1000, message: '工作职责不能超过 1000 个字符', trigger: 'blur' }
  ]
};

// 重置表单
const resetForm = () => {
  Object.assign(formData, {
    name: '',
    code: '',
    department_name: '',
    level: '',
    description: '',
    requirements: '',
    responsibilities: '',
    status: 'active',
    department_id: ''
  });
  formRef.value?.clearValidate();
};

// 数据安全检查函数
const validateDataIntegrity = (data: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // 检查必要字段
  if (!data) {
    errors.push('数据对象为空');
    return { isValid: false, errors };
  }
  
  // 检查字符串字段长度
  const stringFields = ['name', 'code', 'description', 'requirements', 'responsibilities'];
  stringFields.forEach(field => {
    if (data[field] && typeof data[field] !== 'string') {
      errors.push(`${field}字段类型错误，应为字符串`);
    }
  });
  
  // 检查枚举字段
  if (data.level && !levels.some(l => l.value === data.level)) {
    errors.push('职位级别值无效');
  }
  
  if (data.status && !['active', 'inactive'].includes(data.status)) {
    errors.push('职位状态值无效');
  }
  
  return { isValid: errors.length === 0, errors };
};

// 数据恢复函数
const recoverFromDataError = (errorType: string) => {
  ElMessage.warning(`数据异常：${errorType}，已使用默认值`);
  
  // 根据错误类型进行恢复
  if (errorType.includes('字段类型错误')) {
    // 重置有问题的字段为默认值
    Object.keys(formData).forEach(key => {
      if (typeof formData[key as keyof typeof formData] !== 'string' && key !== 'department_id') {
        (formData as any)[key] = '';
      }
    });
  }
  
  if (errorType.includes('级别值无效')) {
    formData.level = '';
  }
  
  if (errorType.includes('状态值无效')) {
    formData.status = 'active';
  }
};

// 初始化表单数据
const initFormData = () => {
  try {
    if (props.mode === 'edit' && props.position) {
      // 数据完整性检查
      const validation = validateDataIntegrity(props.position);
      
      if (!validation.isValid) {
        console.warn('数据完整性检查失败:', validation.errors);
        validation.errors.forEach(error => recoverFromDataError(error));
      }
      
      // 安全地映射数据，使用默认值防止undefined
      const safeAssign = (target: any, source: any, fieldMap: Record<string, any>) => {
        Object.keys(fieldMap).forEach(key => {
          try {
            const sourceValue = source[key] || source[fieldMap[key]] || fieldMap[key];
            target[key] = sourceValue !== undefined ? sourceValue : fieldMap[key];
          } catch (error) {
            console.warn(`字段 ${key} 赋值失败:`, error);
            target[key] = fieldMap[key];
          }
        });
      };
      
      safeAssign(formData, props.position, {
        name: '',
        code: '',
        department_name: '',
        level: '',
        description: '',
        requirements: '',
        responsibilities: '',
        status: 'active',
        organization_id: props.position.organization_id || '',
        department_id: props.position.department_id || ''
      });
      
      // 如果只有一个ID字段有值，将其设置为department_id以保持兼容性
      if (!formData.department_id && formData.organization_id) {
        formData.department_id = formData.organization_id;
      }
      
      // 清空所有字段错误状态
      Object.keys(fieldErrors).forEach(key => {
        fieldErrors[key as keyof typeof fieldErrors] = '';
      });
      
      // 验证关键字段
      if (!formData.name) {
        ElMessage.warning('职位名称缺失，请手动填写');
        fieldErrors.name = '职位名称不能为空';
      }
      
    } else {
      resetForm();
    }
  } catch (error) {
    console.error('初始化表单数据失败:', error);
    ElMessage.error('表单初始化失败，已重置为默认状态');
    resetForm();
  }
};

// 处理关闭
const handleClose = () => {
  dialogVisible.value = false;
  resetForm();
};

// 提交数据验证
const validateSubmitData = (data: any) => {
  const errors: string[] = [];
  
  // 必填字段检查
  const requiredFields = ['name', 'code', 'level'];
  requiredFields.forEach(field => {
    if (!data[field] || (typeof data[field] === 'string' && !data[field].trim())) {
      errors.push(`${field}字段不能为空`);
    }
  });
  
  // 检查部门ID字段
  if (!data.department_id && !data.organization_id) {
    errors.push('请选择所属部门');
  }
  
  // 字段长度检查
  if (data.name && data.name.length > 50) {
    errors.push('职位名称不能超过50个字符');
  }
  
  if (data.code && data.code.length > 20) {
    errors.push('职位编码不能超过20个字符');
  }
  
  if (data.description && data.description.length > 500) {
    errors.push('职位描述不能超过500个字符');
  }
  
  return { isValid: errors.length === 0, errors };
};

// 处理提交错误
const handleSubmitError = (error: any, operation: string) => {
  console.error(`${operation}失败:`, error);
  
  let errorMessage = `${operation}失败`;
  let shouldRetry = false;
  
  if (error?.response?.data) {
    const errorData = error.response.data;
    
    // 处理验证错误
    if (error.response.status === 400) {
      if (errorData.message) {
        errorMessage = errorData.message;
      } else if (errorData.errors && Array.isArray(errorData.errors)) {
        errorMessage = errorData.errors.join(', ');
      } else if (errorData.detail) {
        errorMessage = errorData.detail;
      }
    }
    // 处理权限错误
    else if (error.response.status === 401) {
      errorMessage = '登录已过期，请重新登录';
    } else if (error.response.status === 403) {
      errorMessage = '没有权限执行此操作';
    }
    // 处理冲突错误
    else if (error.response.status === 409) {
      errorMessage = '职位编码已存在，请使用其他编码';
    }
    // 处理服务器错误
    else if (error.response.status >= 500) {
      errorMessage = '服务器错误，请稍后重试';
      shouldRetry = true;
    }
  }
  // 处理网络错误
  else if (error?.code === 'NETWORK_ERROR' || error?.message?.includes('Network Error')) {
    errorMessage = '网络连接失败，请检查网络连接';
    shouldRetry = true;
  } else if (error?.code === 'ECONNABORTED') {
    errorMessage = '请求超时，请稍后重试';
    shouldRetry = true;
  } else if (error?.message) {
    errorMessage = error.message;
  }
  
  return { errorMessage, shouldRetry };
};

// 处理提交
const handleSubmit = async () => {
  if (!formRef.value) return;
  
  // 准备提交数据，根据组织类型设置正确的ID字段
  const submitData: any = {
    name: formData.name?.trim(),
    code: formData.code?.trim(),
    level: formData.level,
    description: formData.description?.trim() || '',
    requirements: formData.requirements?.trim() || '',
    responsibilities: formData.responsibilities?.trim() || '',
    status: formData.status || 'active'
  };
  
  // 根据选中的组织类型设置正确的ID字段
  if (selectedOrganization.value && selectedOrganization.value.type) {
    const idField = getOrganizationIdField(selectedOrganization.value.type);
    const orgId = currentOrganizationId.value;
    const orgName = selectedOrganization.value.name || '';
    
    if (idField === 'organization_id') {
      submitData.organization_id = orgId;
    } else if (idField === 'department_id') {
      submitData.department_id = orgId;
    } else {
      // 对于其他类型，同时设置两个字段以保持兼容性
      submitData.department_id = orgId;
      submitData.organization_id = orgId;
    }
    
    // 添加后端schema需要的department_name字段（组织名称）
    submitData.department_name = orgName;
    
    console.log(`提交数据 - 组织类型: ${selectedOrganization.value.type}, ID字段: ${idField}, 值: ${orgId}, 名称: ${orgName}`);
  } else {
    // 如果没有找到组织，使用department_id作为默认字段
    submitData.department_id = formData.department_id;
    // 尝试从组织列表中找到对应的组织名称
    const org = organizations.value.find(org => String(org.id) === String(formData.department_id));
    submitData.department_name = org ? org.name : '未知部门';
  }
  
  try {
    validating.value = true;
    const valid = await formRef.value.validate();
    if (!valid) {
      ElMessage.warning('请检查表单填写是否正确');
      return;
    }
    
    submitting.value = true;
    ElMessage.info('正在提交，请稍候...');
    
    // 提交前数据验证
    const validation = validateSubmitData(submitData);
    if (!validation.isValid) {
      ElMessage.error(`数据验证失败: ${validation.errors.join(', ')}`);
      return;
    }
    
    // 提交数据
    if (props.mode === 'create') {
      await positionApi.createPosition(submitData);
    } else if (props.position) {
      await positionApi.updatePosition(props.position.id, submitData);
    } else {
      throw new Error('无效的操作模式');
    }
    
    ElMessage.success(`${props.mode === 'create' ? '创建' : '更新'}职位成功`);
    emit('success');
    handleClose();
    
  } catch (error) {
    const { errorMessage, shouldRetry } = handleSubmitError(error, props.mode === 'create' ? '创建' : '更新');
    
    ElMessage.error(errorMessage);
    
    // 如果是可重试的错误，提供重试提示
    if (shouldRetry) {
      ElMessage.warning('您可以稍后重试，或检查网络连接后再次提交');
    }
    
    // 记录详细错误信息用于调试
    console.error('提交详细错误信息:', {
      mode: props.mode,
      submitData,
      error: (error as any)?.response?.data || (error as any)?.message || error
    });
    
  } finally {
    submitting.value = false;
    validating.value = false;
  }
};

// 增强的实时验证方法
const validateField = (field: string) => {
  switch (field) {
    case 'name':
      if (!formData.name) {
        fieldErrors.name = '职位名称不能为空';
      } else if (formData.name.length < 2) {
        fieldErrors.name = `职位名称至少需要2个字符（当前${formData.name.length}个字符）`;
      } else if (formData.name.length > 50) {
        fieldErrors.name = `职位名称不能超过50个字符（当前${formData.name.length}个字符）`;
      } else {
        fieldErrors.name = '';
      }
      break;
    case 'code':
      if (formData.code && formData.code.length > 20) {
        fieldErrors.code = `职位编码不能超过20个字符（当前${formData.code.length}个字符）`;
      } else if (formData.code && formData.code.length > 0) {
        // 检查编码格式
        const codePattern = /^[A-Z0-9\-_]+$/i;
        if (!codePattern.test(formData.code)) {
          fieldErrors.code = '职位编码只能包含字母、数字、连字符和下划线';
        } else {
          fieldErrors.code = '';
        }
      } else {
        fieldErrors.code = '';
      }
      break;
    case 'department':
      if (!formData.department_id) {
        fieldErrors.department_id = '请选择所属部门';
      } else {
        fieldErrors.department_id = '';
      }
      break;
    case 'department_id':
      if (!formData.organization_id) {
        fieldErrors.organization_id = '请选择所属组织';
      } else {
        fieldErrors.organization_id = '';
      }
      break;
    case 'level':
      if (!formData.level) {
        fieldErrors.level = '请选择职位级别';
      } else {
        fieldErrors.level = '';
      }
      break;
    case 'status':
      if (!formData.status) {
        fieldErrors.status = '请选择职位状态';
      } else {
        fieldErrors.status = '';
      }
      break;
    case 'description':
      if (formData.description && formData.description.length > 500) {
        fieldErrors.description = `职位描述不能超过500个字符（当前${formData.description.length}个字符）`;
      } else {
        fieldErrors.description = '';
      }
      break;
    case 'requirements':
      if (formData.requirements && formData.requirements.length > 1000) {
        fieldErrors.requirements = `任职要求不能超过1000个字符（当前${formData.requirements.length}个字符）`;
      } else {
        fieldErrors.requirements = '';
      }
      break;
    case 'responsibilities':
      if (formData.responsibilities && formData.responsibilities.length > 1000) {
        fieldErrors.responsibilities = `工作职责不能超过1000个字符（当前${formData.responsibilities.length}个字符）`;
      } else {
        fieldErrors.responsibilities = '';
      }
      break;
  }
};

// 处理职位编码输入（旧版本，新版本在权限控制部分）
// const handleCodeInput = () => {
//   validateField('code');
//   // 清空建议编码
//   if (formData.code) {
//     suggestedCode.value = '';
//   }
// };

// 处理级别、状态、描述等函数已移至权限控制部分

// 处理要求和职责输入函数已移至权限控制部分



// 智能职位编码生成机制
// 职位名称到编码的映射表
const positionCodeMap: Record<string, string> = {
  // 技术类
  '前端工程师': 'FE',
  '后端工程师': 'BE',
  '全栈工程师': 'FS',
  '移动端工程师': 'ME',
  '测试工程师': 'QA',
  '运维工程师': 'OPS',
  '架构师': 'ARCH',
  '技术总监': 'CTO',
  '开发工程师': 'DEV',
  'Java工程师': 'JAVA',
  'Python工程师': 'PY',
  '数据工程师': 'DE',
  '算法工程师': 'ALG',
  'AI工程师': 'AI',
  '安全工程师': 'SEC',
  
  // 产品类
  '产品经理': 'PM',
  '产品总监': 'PD',
  '产品专员': 'PA',
  '产品运营': 'PO',
  
  // 设计类
  'UI设计师': 'UI',
  'UX设计师': 'UX',
  '视觉设计师': 'VD',
  '交互设计师': 'ID',
  '平面设计师': 'GD',
  
  // 运营类
  '运营经理': 'OM',
  '内容运营': 'CO',
  '用户运营': 'UO',
  '活动运营': 'AO',
  '数据运营': 'DO',
  
  // 市场类
  '市场经理': 'MKT',
  '市场总监': 'CMO',
  '品牌经理': 'BM',
  '推广专员': 'PR',
  
  // 销售类
  '销售经理': 'SM',
  '销售总监': 'SD',
  '客户经理': 'AM',
  '商务经理': 'BD',
  
  // 人事类
  '人事经理': 'HRM',
  '人事专员': 'HR',
  '招聘专员': 'RC',
  'HRBP': 'HRBP',
  
  // 财务类
  '财务经理': 'FM',
  '会计': 'ACC',
  '出纳': 'CSH',
  '财务分析师': 'FA',
  
  // 行政类
  '行政经理': 'AM',
  '行政专员': 'AA',
  '总经理': 'GM',
  '副总经理': 'VGM',
  '助理': 'AST',
  '秘书': 'SEC'
};

// 中文转拼音首字母函数
const getChinesePinyin = (chinese: string): string => {
  // 简化的拼音映射，实际项目中可以使用专门的拼音库
  const pinyinMap: Record<string, string> = {
    '经': 'J', '理': 'L', '师': 'S', '员': 'Y', '总': 'Z', '监': 'J',
    '主': 'Z', '管': 'G', '专': 'Z', '助': 'Z', '副': 'F', '高': 'G',
    '级': 'J', '中': 'Z', '初': 'C', '资': 'Z', '深': 'S', '首': 'S',
    '席': 'X', '长': 'C', '部': 'B', '科': 'K', '组': 'Z', '队': 'D',
    '负': 'F', '责': 'Z', '人': 'R', '开': 'K', '发': 'F', '测': 'C',
    '试': 'S', '运': 'Y', '维': 'W', '产': 'C', '品': 'P', '设': 'S',
    '计': 'J', '市': 'S', '场': 'C', '销': 'X', '售': 'S', '客': 'K',
    '服': 'F', '财': 'C', '务': 'W', '行': 'X', '政': 'Z', 
    '事': 'S', '技': 'J', '术': 'S', '数': 'S', '据': 'J', '算': 'S',
    '法': 'F', '安': 'A', '全': 'Q', '网': 'W', '络': 'L', '系': 'X',
    '统': 'T', '架': 'J', '构': 'G', '前': 'Q', '端': 'D', '后': 'H',
    '移': 'Y', '动': 'D', '应': 'Y', '用': 'Y', '界': 'J', '面': 'M',
    '交': 'J', '互': 'H', '视': 'S', '觉': 'J', '平': 'P', '内': 'N',
    '容': 'R', '户': 'H', '活': 'H', '机': 'J',
    '推': 'T', '广': 'G', '商': 'S', '招': 'Z', '聘': 'P',
    '会': 'H', '出': 'C', '纳': 'N', '分': 'F', '析': 'X', '秘': 'M',
    '书': 'S', '文': 'W', '档': 'D', '案': 'A'
  };
  
  let result = '';
  for (let i = 0; i < chinese.length && result.length < 4; i++) {
    const char = chinese[i];
    if (pinyinMap[char]) {
      result += pinyinMap[char];
    } else if (/[a-zA-Z]/.test(char)) {
      result += char.toUpperCase();
    }
  }
  return result || chinese.substring(0, 2).toUpperCase();
};

// 智能职位编码生成函数
const generatePositionCode = async (positionName: string, departmentId: string) => {
  if (!positionName || !departmentId) return '';
  
  try {
    // 获取部门前缀
    const dept = departments.value.find(d => d.value === departmentId);
    let deptPrefix = 'GEN';
    if (dept) {
      // 优先使用部门的英文缩写
      if (dept.label.includes('技术') || dept.label.includes('研发')) {
        deptPrefix = 'TECH';
      } else if (dept.label.includes('产品')) {
        deptPrefix = 'PROD';
      } else if (dept.label.includes('设计')) {
        deptPrefix = 'DES';
      } else if (dept.label.includes('运营')) {
        deptPrefix = 'OPS';
      } else if (dept.label.includes('市场')) {
        deptPrefix = 'MKT';
      } else if (dept.label.includes('销售')) {
        deptPrefix = 'SALE';
      } else if (dept.label.includes('人事') || dept.label.includes('HR')) {
        deptPrefix = 'HR';
      } else if (dept.label.includes('财务')) {
        deptPrefix = 'FIN';
      } else if (dept.label.includes('行政')) {
        deptPrefix = 'ADM';
      } else {
        // 使用部门名称前2个字符的拼音首字母
        deptPrefix = getChinesePinyin(dept.label.substring(0, 2));
      }
    }
    
    // 获取职位前缀
    let posPrefix = '';
    
    // 1. 首先检查是否有预定义的职位编码
    const exactMatch = positionCodeMap[positionName];
    if (exactMatch) {
      posPrefix = exactMatch;
    } else {
      // 2. 检查是否包含关键词
      let found = false;
      for (const [key, value] of Object.entries(positionCodeMap)) {
        if (positionName.includes(key) || key.includes(positionName)) {
          posPrefix = value;
          found = true;
          break;
        }
      }
      
      // 3. 如果没有找到匹配，使用智能拼音转换
      if (!found) {
        posPrefix = getChinesePinyin(positionName);
      }
    }
    
    // 生成序号（使用时间戳后4位确保唯一性）
    const timestamp = Date.now().toString().slice(-4);
    
    // 组合最终编码：部门前缀-职位前缀-序号
    const finalCode = `${deptPrefix}-${posPrefix}-${timestamp}`;
    
    console.log(`生成职位编码: ${positionName} -> ${finalCode}`);
    return finalCode;
    
  } catch (error) {
    console.error('生成职位编码失败:', error);
    // 降级处理：使用简单的编码生成
    const dept = departments.value.find(d => d.value === departmentId);
    const deptPrefix = dept ? dept.label.substring(0, 2).toUpperCase() : 'GEN';
    const posPrefix = positionName.substring(0, 2).toUpperCase();
    const timestamp = Date.now().toString().slice(-4);
    return `${deptPrefix}-${posPrefix}-${timestamp}`;
  }
};

// 复杂的编码生成逻辑已简化

// 生成建议的职位编码（保持向后兼容）
const generateSuggestedCode = async () => {
  if (formData.name && formData.organization_id && !formData.code) {
    const generatedCode = await generatePositionCode(formData.name, String(formData.organization_id));
    if (generatedCode) {
      suggestedCode.value = generatedCode;
    }
  } else {
    suggestedCode.value = '';
  }
};

// 应用建议编码函数已移至权限控制部分

// 应用职位模板
const applyTemplate = (templateId: string) => {
  if (!templateId) return;
  
  const template = positionTemplates.value.find(t => t.id === templateId);
  if (!template) return;
  
  // 应用模板数据到表单
  Object.assign(formData, {
    name: template.data.name,
    code: template.data.code,
    level: template.data.level,
    description: template.data.description,
    requirements: template.data.requirements,
    responsibilities: template.data.responsibilities,
    status: template.data.status,
    department_id: template.data.department_id
  });
  
  ElMessage.success(`已应用模板：${template.name}`);
};

// 预览功能
const previewVisible = ref(false);
const showPreview = () => {
  previewVisible.value = true;
};

const closePreview = () => {
  previewVisible.value = false;
};

// 重复的getDepartmentLabel函数已删除，使用下方更完整的版本

// 网络重试逻辑已简化

// 数据加载失败时的恢复处理
const handleDataLoadFailure = () => {
  // 提供基础的部门选项作为后备
  const fallbackDepartments = [
    { label: '研发部', value: 'tech' },
    { label: '产品部', value: 'product' },
    { label: '设计部', value: 'design' },
    { label: '运营部', value: 'operations' },
    { label: '市场部', value: 'marketing' }
  ];
  
  departments.value = fallbackDepartments;
  organizations.value = [];
  
  ElMessage.warning('使用默认部门选项，请联系管理员检查数据连接');
};

// 加载组织和部门数据
const loadOrganizationsAndDepartments = async () => {
  try {
    loadingData.value = true;
    
    // 获取组织数据
    const response = await getOrganizations({ page: 1, limit: 1000 });
    
    // 处理新的API响应格式：{ code: "200", message: "获取组织列表成功", data: [...] }
    let allOrganizations: Organization[] = [];
    const responseData = response.data as any;
    if (responseData && Array.isArray(responseData)) {
      // 直接是数组格式
      allOrganizations = responseData;
    } else if (responseData?.data && Array.isArray(responseData.data)) {
      // 包装在data字段中的数组格式
      allOrganizations = responseData.data;
    } else if (responseData?.records && Array.isArray(responseData.records)) {
      // 旧的records格式（向后兼容）
      allOrganizations = responseData.records;
    } else {
      console.warn('API返回数据格式异常:', response);
      handleDataLoadFailure();
      return;
    }
    
    // 数据验证和安全映射
    const validOrganizations = allOrganizations.filter((org: Organization) => 
      org && typeof org === 'object' && org.id && org.name && org.type
    );
    
    // 保存所有组织数据，用于后续的类型判断和ID字段映射
    organizations.value = validOrganizations;
    
    // 将所有组织转换为部门选项格式，支持多种组织类型
    departments.value = validOrganizations
      .map((org: Organization) => ({
        label: `${org.name || '未命名组织'} (${getOrganizationTypeDisplayName(org.type)})`,
        value: org.id,
        type: org.type // 保存类型信息用于后续处理
      }));
    
    // 检查数据完整性
    if (departments.value.length === 0) {
      console.warn('未获取到有效的部门数据，使用默认选项');
      handleDataLoadFailure();
    } else {
      ElMessage.success(`数据加载完成 (${organizations.value.length}个组织, ${departments.value.length}个部门)`);
    }
  } catch (error: any) {
    console.error('加载组织和部门数据失败:', error);
    
    let errorMessage = '加载组织和部门数据失败';
    let shouldShowFallback = true;
    
    if (error?.response?.status === 401) {
      errorMessage = '登录已过期，请重新登录';
      shouldShowFallback = false;
    } else if (error?.response?.status === 403) {
      errorMessage = '没有权限访问组织数据';
      shouldShowFallback = false;
    } else if (error?.response?.status >= 500) {
      errorMessage = '服务器错误，请稍后重试';
    } else if (error?.message?.includes('Network Error')) {
      errorMessage = '网络连接失败，请检查网络连接后重试';
    } else if (error?.code === 'ECONNABORTED') {
      errorMessage = '请求超时，请稍后重试';
    }
    
    ElMessage.error(errorMessage);
    
    // 对于网络错误和服务器错误，提供后备数据
    if (shouldShowFallback) {
      handleDataLoadFailure();
    }
  } finally {
    loadingData.value = false;
  }
};

// 获取组织标签
const getOrganizationLabel = (value: string | number) => {
  const org = organizations.value.find(o => o.id === String(value));
  return org ? org.name : value;
};

// 获取部门标签（支持不同组织类型）
const getDepartmentLabel = (value: string | number) => {
  // 首先在departments数组中查找
  const dept = departments.value.find(d => d.value === String(value));
  if (dept) {
    return dept.label;
  }
  
  // 如果在departments中没找到，在organizations中查找
  const org = organizations.value.find(o => o.id === String(value));
  if (org) {
    return org.name;
  }
  
  // 如果都没找到，返回原值
  return value;
};

// 处理组织变化
const handleOrganizationChange = async (value: string | number) => {
  // 查找选中的组织
  const selectedOrg = organizations.value.find(org => String(org.id) === String(value));
  
  if (selectedOrg && selectedOrg.type) {
    // 根据组织类型设置正确的ID字段
    const idField = getOrganizationIdField(selectedOrg.type);
    
    // 清空之前的组织ID字段
    formData.organization_id = '';
    formData.department_id = '';
    
    // 设置正确的ID字段
    if (idField === 'department_id') {
      formData.department_id = value;
    } else if (idField === 'organization_id') {
      formData.organization_id = value;
    } else {
      // 对于其他类型（team、group等），使用department_id作为兼容字段
      formData.department_id = value;
    }
    
    // 设置department_name字段
    formData.department_name = selectedOrg.name || '';
    
    console.log(`组织类型: ${selectedOrg.type}, ID字段: ${idField}, 值: ${value}, 名称: ${formData.department_name}`);
  } else {
    // 如果没有找到组织，默认使用department_id
    formData.department_id = value;
    
    // 尝试从组织列表中找到对应的组织名称
    const org = organizations.value.find(org => String(org.id) === String(value));
    formData.department_name = org ? org.name : '未知部门';
  }
  
  validateField('department_id');
  
  // 当部门变化时，如果已有职位名称，自动更新职位编码
  if (formData.name) {
    try {
      const generatedCode = await generatePositionCode(formData.name, String(value));
      if (generatedCode) {
        formData.code = generatedCode;
        isCodeAutoGenerated.value = true;
        suggestedCode.value = ''; // 清空建议编码
        validateField('code');
        console.log('部门变更后自动更新职位编码:', generatedCode);
      }
    } catch (error) {
      console.error('部门变更后自动生成编码失败:', error);
    }
  }
};

// 权限控制相关 - 已移除权限检查，允许所有用户操作
// import { usePermission } from '@/composables/usePermission';

// const { hasPermission, hasRole, isAdmin } = usePermission();

// 权限控制状态 - 移除权限限制，所有用户都可以操作
const canEditCode = computed(() => {
  // 移除权限检查，允许所有用户编辑职位编码
  return true;
});

const canCreatePosition = computed(() => {
  // 移除权限检查，允许所有用户创建职位
  return true;
});

const canUpdatePosition = computed(() => {
  // 移除权限检查，允许所有用户更新职位
  return true;
});

const canDeletePosition = computed(() => {
  // 移除权限检查，允许所有用户删除职位
  return true;
});

const isCodeAutoGenerated = ref(false); // 标记编码是否为自动生成
const suggestedCode = ref(''); // 建议的编码
const codePreview = ref(''); // 实时编码预览

// 权限验证函数 - 移除权限检查
const checkPermissionWithMessage = (permission: string, action: string = '执行此操作') => {
  // 移除权限检查，直接返回true
  return true;
};

// 实时编码预览计算属性
const realtimeCodePreview = computed(() => {
  if (!formData.name || !formData.department_id) {
    return '';
  }
  
  try {
    // 获取部门前缀
    const dept = departments.value.find(d => d.value === formData.department_id);
    let deptPrefix = 'GEN';
    if (dept) {
      if (dept.label.includes('技术') || dept.label.includes('研发')) {
        deptPrefix = 'TECH';
      } else if (dept.label.includes('产品')) {
        deptPrefix = 'PROD';
      } else if (dept.label.includes('设计')) {
        deptPrefix = 'DES';
      } else if (dept.label.includes('运营')) {
        deptPrefix = 'OPS';
      } else if (dept.label.includes('市场')) {
        deptPrefix = 'MKT';
      } else if (dept.label.includes('销售')) {
        deptPrefix = 'SALE';
      } else if (dept.label.includes('人事') || dept.label.includes('HR')) {
        deptPrefix = 'HR';
      } else if (dept.label.includes('财务')) {
        deptPrefix = 'FIN';
      } else if (dept.label.includes('行政')) {
        deptPrefix = 'ADM';
      } else {
        deptPrefix = getChinesePinyin(dept.label.substring(0, 2));
      }
    }
    
    // 获取职位前缀
    let posPrefix = '';
    const exactMatch = positionCodeMap[formData.name];
    if (exactMatch) {
      posPrefix = exactMatch;
    } else {
      let found = false;
      for (const [key, value] of Object.entries(positionCodeMap)) {
        if (formData.name.includes(key) || key.includes(formData.name)) {
          posPrefix = value;
          found = true;
          break;
        }
      }
      if (!found) {
        posPrefix = getChinesePinyin(formData.name);
      }
    }
    
    return `${deptPrefix}-${posPrefix}-XXX`;
  } catch (error) {
    // 降级处理
    const dept = departments.value.find(d => d.value === formData.department_id);
    const deptAbbr = dept ? dept.label.substring(0, 2) : 'GEN';
    const nameAbbr = formData.name.substring(0, 2);
    return `${deptAbbr}-${nameAbbr}-XXX`;
  }
});

// 更新实时预览
const updateCodePreview = () => {
  codePreview.value = realtimeCodePreview.value;
};

// 处理部门变化
const handleDepartmentChange = async (value: string) => {
  formData.department_id = value;
  validateField('department');
  updateCodePreview(); // 更新实时预览
  
  // 如果职位名称已填写且编码为空或自动生成，则重新生成编码
  if (formData.name && (!formData.code || isCodeAutoGenerated.value)) {
    try {
      const generatedCode = await generatePositionCode(formData.name, formData.department_id || '');
      if (generatedCode) {
        formData.code = generatedCode;
        isCodeAutoGenerated.value = true;
        suggestedCode.value = ''; // 清空建议编码
        validateField('code');
      }
    } catch (error) {
      console.error('自动生成编码失败:', error);
    }
  } else if (formData.name && formData.department_id && !formData.code) {
    // 生成建议编码但不自动应用
    generateSuggestedCodeOnly();
  }
};

// 处理名称输入
const handleNameInput = async () => {
  validateField('name');
  updateCodePreview(); // 更新实时预览
  
  // 只要输入了职位名称，就尝试自动生成编码
  if (formData.name) {
    try {
      // 如果已选择部门，直接生成并应用编码
      if (formData.department_id) {
        const generatedCode = await generatePositionCode(formData.name, String(formData.department_id));
        if (generatedCode) {
          formData.code = generatedCode;
          isCodeAutoGenerated.value = true;
          suggestedCode.value = ''; // 清空建议编码
          validateField('code');
          console.log('已自动生成职位编码:', generatedCode);
        }
      } 
      // 如果未选择部门，生成预览编码
      else {
        // 使用默认部门生成预览编码
        const previewCode = `GEN-${getChinesePinyin(formData.name)}-XXXX`;
        codePreview.value = previewCode;
        suggestedCode.value = previewCode;
        console.log('已生成预览编码:', previewCode);
      }
    } catch (error) {
      console.error('自动生成编码失败:', error);
    }
  }
};

// 处理编码输入
const handleCodeInput = () => {
  // 用户手动修改编码时，标记为非自动生成
  if (formData.code) {
    isCodeAutoGenerated.value = false;
  }
  validateField('code');
};

// 处理级别变化
const handleLevelChange = (value: string) => {
  formData.level = value;
  validateField('level');
};

// 处理状态变化
const handleStatusChange = (value: string) => {
  formData.status = value as 'active' | 'inactive';
  validateField('status');
};

// 处理描述输入
const handleDescriptionInput = () => {
  validateField('description');
};

// 处理要求输入
const handleRequirementsInput = () => {
  validateField('requirements');
};

// 处理职责输入
const handleResponsibilitiesInput = () => {
  validateField('responsibilities');
};

// 手动生成编码
const handleGenerateCode = async () => {
  if (!formData.name) {
    ElMessage.warning('请先填写职位名称');
    return;
  }
  
  if (!formData.department_id) {
    ElMessage.warning('请选择所属部门');
    return;
  }
  
  try {
    const generatedCode = await generatePositionCode(formData.name, String(formData.department_id));
    if (generatedCode) {
      formData.code = generatedCode;
      isCodeAutoGenerated.value = true;
      suggestedCode.value = ''; // 清空建议编码
      validateField('code');
      ElMessage.success('编码生成成功');
    } else {
      ElMessage.error('编码生成失败，请手动输入');
    }
  } catch (error) {
    console.error('生成编码失败:', error);
    ElMessage.error('编码生成失败，请手动输入');
  }
};

// 应用建议编码
const applySuggestedCode = () => {
  if (suggestedCode.value) {
    formData.code = suggestedCode.value;
    isCodeAutoGenerated.value = true;
    suggestedCode.value = ''; // 清空建议
    validateField('code');
    ElMessage.success('已应用建议编码');
  }
};

// 生成建议编码（不直接应用）
const generateSuggestedCodeOnly = async () => {
  if (formData.name && formData.department_id && !formData.code) {
    try {
      const generated = await generatePositionCode(formData.name, String(formData.department_id));
      if (generated) {
        suggestedCode.value = generated;
      }
    } catch (error) {
      console.error('生成建议编码失败:', error);
    }
  }
};

// 自动填充表单数据
const autoFillFormData = async () => {
  if (props.mode === 'edit' && props.position) {
    // 等待组织和部门数据加载完成
    await nextTick();
    
    // 自动填充组织选择
    if (props.position.organization_id) {
      const orgId = props.position.organization_id;
      formData.department_id = orgId;
      
      // 验证组织选择是否有效
      const validOrg = organizations.value.find(org => org.id === String(orgId));
      if (!validOrg && organizations.value.length > 0) {
        ElMessage.warning('原组织信息不存在，请重新选择组织');
        formData.department_id = '';
      }
    }
    
    // 自动填充部门选择
     if (props.position.organization_name) {
       formData.department_name = props.position.organization_name;
       
       // 验证部门选择是否有效
      const validDept = departments.value.find(dept => dept.value === props.position?.organization_name);
      if (!validDept && departments.value.length > 0) {
        ElMessage.warning('原部门信息不存在，请重新选择部门');
        formData.department_name = '';
      }
    }
    
    // 生成建议编码
    generateSuggestedCode();
  }
};

// 监听对话框显示状态
watch(
  () => props.visible,
  async (visible) => {
    if (visible) {
      try {
        initializing.value = true;
        // 加载组织和部门数据
        await loadOrganizationsAndDepartments();
        initFormData();
        // 自动填充表单数据
        await autoFillFormData();
        // 清空字段错误
        Object.keys(fieldErrors).forEach(key => {
          fieldErrors[key as keyof typeof fieldErrors] = '';
        });
      } catch (error) {
        console.error('初始化对话框失败:', error);
        ElMessage.error('初始化失败，请重试');
      } finally {
        initializing.value = false;
      }
    }
  },
  { immediate: true }
);
</script>

<style scoped lang="less">
// 引入统一的样式文件
@import '@/styles/positions/position-common.less';
@import '@/styles/positions/PositionDialog.less';
</style>