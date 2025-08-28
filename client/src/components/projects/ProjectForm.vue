<template>
  <el-dialog
    :model-value="visible"
    :title="editingProject ? '编辑项目' : '创建新项目'"
    width="1200px"
    @update:model-value="$emit('update:visible', $event)"
    @close="handleClose"
    class="project-form-dialog"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="formRules"
      class="project-form"
    >
      <!-- 基本信息 -->
      <div class="form-section">
        <div class="section-title">
          <el-icon><Document /></el-icon>
          <span>基本信息</span>
        </div>
        
        <!-- 第一行：项目名称 -->
        <div class="form-row">
          <div class="form-group full-width">
            <div class="field-label">
              <el-icon><EditPen /></el-icon>
              <span>项目名称</span>
            </div>
            <el-form-item prop="name">
              <el-input 
                v-model="form.name" 
                placeholder="请输入项目名称"
                size="large"
                clearable
              />
            </el-form-item>
          </div>
        </div>

        <!-- 第二行：项目描述 -->
        <div class="form-row">
          <div class="form-group full-width">
            <div class="field-label">
              <el-icon><Document /></el-icon>
              <span>项目描述</span>
            </div>
            <el-form-item prop="description">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="3"
                placeholder="请输入项目描述"
                resize="none"
              />
            </el-form-item>
          </div>
        </div>

        <!-- 第三行：状态、优先级和所属组织 -->
        <div class="form-row">
          <div class="form-group">
            <div class="field-label">
              <el-icon><Flag /></el-icon>
              <span>状态</span>
            </div>
            <el-form-item prop="status">
              <el-select v-model="form.status" placeholder="请选择状态" size="large">
                <el-option label="计划中" value="planning">
                  <div class="option-content">
                    <el-tag type="info" size="small">计划中</el-tag>
                    <span class="option-desc">项目正在规划阶段</span>
                  </div>
                </el-option>
                <el-option label="进行中" value="active">
                  <div class="option-content">
                    <el-tag type="success" size="small">进行中</el-tag>
                    <span class="option-desc">项目正在执行</span>
                  </div>
                </el-option>
                <el-option label="已完成" value="completed">
                  <div class="option-content">
                    <el-tag type="success" size="small">已完成</el-tag>
                    <span class="option-desc">项目已完成</span>
                  </div>
                </el-option>
                <el-option label="已取消" value="cancelled">
                  <div class="option-content">
                    <el-tag type="danger" size="small">已取消</el-tag>
                    <span class="option-desc">项目已取消</span>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
          </div>
          
          <div class="form-group">
            <div class="field-label">
              <el-icon><Star /></el-icon>
              <span>优先级</span>
            </div>
            <el-form-item prop="priority">
              <el-select v-model="form.priority" placeholder="请选择优先级" size="large">
                <el-option label="低" value="low">
                  <div class="option-content">
                    <el-tag type="info" size="small">低</el-tag>
                    <span class="option-desc">优先级较低</span>
                  </div>
                </el-option>
                <el-option label="中" value="medium">
                  <div class="option-content">
                    <el-tag type="warning" size="small">中</el-tag>
                    <span class="option-desc">中等优先级</span>
                  </div>
                </el-option>
                <el-option label="高" value="high">
                  <div class="option-content">
                    <el-tag type="danger" size="small">高</el-tag>
                    <span class="option-desc">高优先级</span>
                  </div>
                </el-option>
                <el-option label="紧急" value="urgent">
                  <div class="option-content">
                    <el-tag type="danger" size="small">紧急</el-tag>
                    <span class="option-desc">紧急处理</span>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
          </div>

          <div class="form-group">
            <div class="field-label">
              <el-icon><OfficeBuilding /></el-icon>
              <span>所属组织</span>
            </div>
            <el-form-item prop="departmentId">
              <el-select
                v-model="form.departmentId"
                placeholder="请选择所属组织"
                filterable
                clearable
                size="large"
                :loading="loadingOrganizations"
                :no-data-text="organizations.length === 0 ? '暂无组织可选' : '无匹配数据'"
              >
                <el-option
                  v-for="org in organizations"
                  :key="org.id"
                  :label="org.name"
                  :value="String(org.id)"
                >
                  <div class="organization-option">
                    <span class="org-name">{{ org.name }}</span>
                    <el-tag v-if="org.type" size="small" :type="getOrgTypeTagType(org.type)">
                      {{ getOrgTypeLabel(org.type) }}
                    </el-tag>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
          </div>
        </div>

        <!-- 第四行：归档状态、预算和项目标签 -->
        <div class="form-row">
          <div v-if="editingProject" class="form-group">
            <div class="field-label">
              <el-icon><Box /></el-icon>
              <span>归档状态</span>
            </div>
            <el-form-item prop="isArchived">
              <el-switch
                v-model="form.isArchived"
                active-text="已归档"
                inactive-text="正常"
                size="large"
              />
            </el-form-item>
          </div>
          
          <div class="form-group">
            <div class="field-label">
              <el-icon><Star /></el-icon>
              <span>工时预算</span>
            </div>
            <el-form-item prop="budget">
              <el-input-number
                v-model="form.budget"
                :min="0"
                :precision="1"
                placeholder="请输入工时预算（小时）"
                size="large"
                style="width: 100%"
              >
                <template #append>小时</template>
              </el-input-number>
            </el-form-item>
          </div>

          <div class="form-group">
            <div class="field-label">
              <el-icon><Flag /></el-icon>
              <span>项目标签</span>
            </div>
            <el-form-item prop="tags">
              <el-select
                v-model="form.tags"
                multiple
                filterable
                allow-create
                default-first-option
                placeholder="请输入或选择项目标签"
                size="large"
                style="width: 100%"
                collapse-tags
                collapse-tags-tooltip
              >
                <el-option label="前端开发" value="前端开发" />
                <el-option label="后端开发" value="后端开发" />
                <el-option label="移动端" value="移动端" />
                <el-option label="测试" value="测试" />
                <el-option label="运维" value="运维" />
                <el-option label="设计" value="设计" />
                <el-option label="产品" value="产品" />
                <el-option label="紧急" value="紧急" />
                <el-option label="重要" value="重要" />
              </el-select>
            </el-form-item>
          </div>
        </div>
      </div>

      <!-- 时间安排 -->
      <div class="form-section">
        <div class="section-title">
          <el-icon><Calendar /></el-icon>
          <span>时间安排</span>
        </div>
        
        <!-- 第四行：开始和结束日期 -->
        <div class="form-row">
          <div class="form-group">
            <div class="field-label">
              <el-icon><Calendar /></el-icon>
              <span>开始日期</span>
            </div>
            <el-form-item prop="start_date">
              <el-date-picker
                v-model="form.start_date"
                type="date"
                placeholder="请选择开始日期"
                size="large"
                style="width: 100%"
              />
            </el-form-item>
          </div>
          
          <div class="form-group">
            <div class="field-label">
              <el-icon><Calendar /></el-icon>
              <span>结束日期</span>
            </div>
            <el-form-item prop="end_date">
              <el-date-picker
                v-model="form.end_date"
                type="date"
                placeholder="请选择结束日期"
                size="large"
                style="width: 100%"
              />
            </el-form-item>
          </div>
        </div>
      </div>

      <!-- 团队配置 -->
      <div class="form-section">
        <div class="section-title">
          <el-icon><User /></el-icon>
          <span>团队配置</span>
        </div>
        
        <!-- 第五行：项目当前责任人和团队成员 -->
        <div class="form-row">
          <div class="form-group">
            <div class="field-label">
              <el-icon><UserFilled /></el-icon>
              <span>项目当前责任人</span>
            </div>
            <el-form-item prop="ownerId">
              <el-select
                v-if="!loadingUsers || managers.length > 0"
                v-model="form.ownerId"
                placeholder="请选择项目当前责任人"
                filterable
                size="large"
                :loading="loadingUsers"
                :no-data-text="filteredManagers.length === 0 ? '暂无项目当前责任人可选' : '无匹配数据'"
                :key="`manager-select-${loadingUsers}-${filteredManagers.length}-${recentManagers.length}`"
              >
                <!-- 最近使用的项目经理 -->
                <el-option-group v-if="recentManagers.length > 0" label="最近使用">
                  <el-option
                    v-for="manager in recentManagers"
                    :key="`recent-${manager.id}`"
                    :label="`${manager.name || manager.username} (${manager.department || '未分配部门'})`"
                    :value="String(manager.id)"
                  >
                    <div class="user-option recent-user">
                      <div class="user-avatar-container">
                        <UserAvatar :user="manager" size="small" />
                        <span class="user-name">{{ manager.name || manager.username }}</span>
                        <el-tag size="small" type="info">最近使用</el-tag>
                      </div>
                      <span class="user-info">{{ manager.department || '未分配部门' }} - {{ manager.role }}</span>
                    </div>
                  </el-option>
                </el-option-group>

                <!-- 所有项目当前责任人 -->
                <el-option-group :label="recentManagers.length > 0 ? '全部项目当前责任人' : ''">
                  <el-option
                    v-for="manager in filteredManagers"
                    :key="manager.id"
                    :label="`${manager.full_name || manager.username} (${manager.department || '未分配部门'})`"
                    :value="String(manager.id)"
                  >
                    <div class="user-option">
                      <div class="user-avatar-container">
                        <UserAvatar :user="manager" size="small" />
                        <span class="user-name">{{ manager.full_name || manager.username }}</span>
                      </div>
                      <span class="user-info">{{ manager.department || '未分配部门' }} - {{ manager.role }}</span>
                    </div>
                  </el-option>
                </el-option-group>
              </el-select>
              <div v-if="filteredManagers.length === 0 && !loadingUsers" class="form-tip">
                <el-text type="warning" size="small">
                  {{ managers.length === 0 ? '暂无项目当前责任人可选，请联系管理员添加具有管理权限的用户' : '根据您的权限，暂无可选的项目当前责任人' }}
                </el-text>
              </div>
            </el-form-item>
          </div>
          
          <div class="form-group">
            <div class="field-label">
              <el-icon><User /></el-icon>
              <span>团队成员</span>
            </div>
            <el-form-item prop="memberIds">
              <el-select
                v-if="!loadingUsers || users.length > 0"
                v-model="form.memberIds"
                multiple
                placeholder="请选择团队成员"
                style="width: 100%"
                filterable
                size="large"
                :loading="loadingUsers"
                collapse-tags
                collapse-tags-tooltip
                :no-data-text="users.length === 0 ? '暂无用户可选' : '无匹配数据'"
                :key="`members-select-${loadingUsers}-${filteredUsers.length}-${recentMembers.length}`"
              >
                <!-- 最近使用的团队成员 -->
                <el-option-group v-if="recentMembers.length > 0" label="最近使用">
                  <el-option
                    v-for="user in recentMembers"
                    :key="`recent-${user.id}`"
                    :label="`${user.name || user.username} (${user.department || '未分配部门'})`"
                    :value="String(user.id)"
                  >
                    <div class="user-option recent-user">
                      <div class="user-avatar-container">
                        <UserAvatar :user="user" size="small" />
                        <span class="user-name">{{ user.name || user.username }}</span>
                        <el-tag size="small" type="info">最近使用</el-tag>
                      </div>
                      <span class="user-info">{{ user.department || '未分配部门' }} - {{ user.role }}</span>
                    </div>
                  </el-option>
                </el-option-group>

                <!-- 所有团队成员 -->
                <el-option-group :label="recentMembers.length > 0 ? '全部成员' : ''">
                  <el-option
                    v-for="user in filteredUsers"
                    :key="user.id"
                    :label="`${user.name || user.username} (${user.department || '未分配部门'})`"
                    :value="String(user.id)"
                  >
                    <div class="user-option">
                      <div class="user-avatar-container">
                        <UserAvatar :user="user" size="small" />
                        <span class="user-name">{{ user.name || user.username }}</span>
                      </div>
                      <span class="user-info">{{ user.department || '未分配部门' }} - {{ user.role }}</span>
                    </div>
                  </el-option>
                </el-option-group>
              </el-select>
              <div v-if="filteredUsers.length === 0 && !loadingUsers" class="form-tip">
                <el-text type="warning" size="small">
                  {{ users.length === 0 ? '暂无用户可选，请联系管理员添加用户' : '根据您的权限，暂无可选的团队成员' }}
                </el-text>
              </div>
            </el-form-item>
          </div>
        </div>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" @click="handleSubmit">
        {{ editingProject ? '更新' : '创建' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';
import type { Project, User as UserType, ProjectForm, Organization } from '@/types';
import UserAvatar from '@/components/users/UserAvatar.vue';
import {
  Document, EditPen, Flag, Star, Calendar, User, UserFilled, OfficeBuilding, Box
} from '@element-plus/icons-vue';
import {
  filterProjectManagers,
  filterTeamMembers,
} from '@/utils/permissionUtils';

interface Props {
  visible: boolean;
  editingProject?: Project | null;
  users: UserType[];
  managers: UserType[];
  recentManagers: UserType[];
  recentMembers: UserType[];
  loadingUsers: boolean;
  organizations: Organization[];
  loadingOrganizations: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  editingProject: null,
});

const emit = defineEmits<{
  'update:visible': [value: boolean];
  submit: [data: ProjectForm, isEdit: boolean];
  close: [];
}>();

const formRef = ref();

const form = reactive<ProjectForm>({
  name: '',
  description: '',
  status: 'planning',
  priority: 'medium',
  start_date: '',
  end_date: '',
  budget: undefined,
  departmentId: '',
  tags: [] as string[],
  ownerId: '',
  memberIds: [] as string[],
  isArchived: false,
});

// 自定义验证器：结束日期不能早于开始日期
const validateend_date = (_rule: any, value: string, callback: any) => {
  if (!value) {
    callback();
    return;
  }

  if (form.start_date && new Date(value) < new Date(form.start_date)) {
    callback(new Error('结束日期不能早于开始日期'));
  } else {
    callback();
  }
};

const formRules = {
  name: [
    { required: true, message: '请输入项目名称', trigger: 'blur' },
    { min: 2, max: 100, message: '项目名称长度在 2 到 100 个字符', trigger: 'blur' }
  ],
  description: [
    { required: true, message: '请输入项目描述', trigger: 'blur' },
  ],
  status: [{ required: true, message: '请选择项目状态', trigger: 'change' }],
  priority: [{ required: true, message: '请选择优先级', trigger: 'change' }],
  start_date: [{ required: true, message: '请选择开始日期', trigger: 'change' }],
  end_date: [
    { required: true, message: '请选择结束日期', trigger: 'change' },
    { validator: validateend_date, trigger: 'change' }
  ],
  budget: [
    { type: 'number', message: '工时预算必须是数字', trigger: 'blur' }
  ],
  tags: [
    { type: 'array', message: '标签必须是数组', trigger: 'change' }
  ],
  ownerId: [
    { required: true, message: '请选择项目当前责任人', trigger: 'change' },
    { type: 'string', message: '项目当前责任人ID必须是字符串', trigger: 'change' }
  ],
  memberIds: [
    { type: 'array', message: '团队成员必须是数组', trigger: 'change' }
  ],
  isArchived: [
    { type: 'boolean', message: '归档状态必须是布尔值', trigger: 'change' }
  ],
};

// 根据角色筛选项目经理（只显示admin和manager角色）
const filteredManagers = computed(() => {
  return filterProjectManagers(props.users);
});

// 筛选团队成员（显示所有活跃用户）
const filteredUsers = computed(() => {
  return props.users;
});

// 组织类型标签映射
const getOrgTypeLabel = (type: string) => {
  const typeLabels: Record<string, string> = {
    company: '公司',
    department_name: '部门',
    team: '团队',
    group: '小组'
  };
  return typeLabels[type] || type;
};

// 组织类型标签颜色
const getOrgTypeTagType = (type: string) => {
  const typeColors: Record<string, string> = {
    company: 'danger',
    department_name: 'warning',
    team: 'success',
    group: 'info'
  };
  return typeColors[type] || 'info';
};

// 重置表单函数
const resetForm = () => {
  Object.assign(form, {
    name: '',
    description: '',
    status: 'planning',
    priority: 'medium',
    start_date: '',
    end_date: '',
    budget: undefined,
    departmentId: '',
    tags: [],
    ownerId: '',
    memberIds: [],
    isArchived: false,
  });
  formRef.value?.clearValidate();
};

// 监听编辑项目变化，填充表单
watch(() => props.editingProject, (project) => {
  if (project) {
    Object.assign(form, {
      name: project.name || '',
      description: project.description || '',
      status: project.status || 'planning',
      priority: project.priority || 'medium',
      // 处理日期字段的多种可能名称
      start_date: project.start_date || project.start_date || '',
      end_date: project.end_date || project.end_date || '',
      // 处理预算字段
      budget: project.budget !== null && project.budget !== undefined ? project.budget : undefined,
      // 处理部门字段
      departmentId: project.departmentId || project.department_id || '',
      // 处理标签字段
      tags: project.tags || [],
      // 处理项目当前责任人字段的多种可能名称
      ownerId: project.ownerId || project.manager_id || String(project.manager?.id || ''),
      // 处理团队成员字段
      memberIds: project.members?.map(member => String(member.id)) || [],
      // 处理归档状态
      isArchived: project.is_archived || false,
    });
    
    console.log('编辑项目数据填充:', {
      原始项目数据: project,
      填充后表单数据: form
    });
  } else {
    resetForm();
  }
}, { immediate: true });

// 监听对话框显示状态
watch(() => props.visible, (visible) => {
  if (!visible) {
    resetForm();
  }
});



const handleClose = () => {
  emit('update:visible', false);
  emit('close');
};

const handleSubmit = async () => {
  try {
    await formRef.value.validate();
    emit('submit', { ...form }, !!props.editingProject);
  } catch (error) {
    console.error('表单验证失败:', error);
  }
};
</script>

<style scoped>
@import '@/styles/projects/project-form.less';
</style>