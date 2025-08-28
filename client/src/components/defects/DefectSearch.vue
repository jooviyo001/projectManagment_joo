<template>
  <el-card class="search-card">
    <template #header>
      <div class="search-header">
        <el-icon><Search /></el-icon>
        <span>搜索筛选</span>
        <el-button 
          type="text" 
          size="small" 
          @click="toggleExpanded"
          class="toggle-btn"
        >
          {{ isExpanded ? '收起' : '展开' }}
          <el-icon>
            <ArrowUp v-if="isExpanded" />
            <ArrowDown v-else />
          </el-icon>
        </el-button>
      </div>
    </template>

    <el-collapse-transition>
      <div v-show="isExpanded" class="search-content">
        <el-form 
          ref="searchFormRef"
          :model="searchForm" 
          label-width="80px"
          class="search-form"
        >
          <el-row :gutter="20">
            <!-- 第一行 -->
            <el-col :span="6">
              <el-form-item label="缺陷标题">
                <el-input
                  v-model="searchForm.title"
                  placeholder="请输入缺陷标题"
                  clearable
                  @keyup.enter="handleSearch"
                />
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="缺陷ID">
                <el-input
                  v-model="searchForm.id"
                  placeholder="请输入缺陷ID"
                  clearable
                  @keyup.enter="handleSearch"
                />
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="状态">
                <el-select
                  v-model="searchForm.status"
                  placeholder="请选择状态"
                  clearable
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                >
                  <el-option
                    v-for="status in statusOptions"
                    :key="status.value"
                    :label="status.label"
                    :value="status.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="优先级">
                <el-select
                  v-model="searchForm.priority"
                  placeholder="请选择优先级"
                  clearable
                  multiple
                  collapse-tags
                >
                  <el-option
                    v-for="priority in priorityOptions"
                    :key="priority.value"
                    :label="priority.label"
                    :value="priority.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <!-- 第二行 -->
            <el-col :span="6">
              <el-form-item label="严重程度">
                <el-select
                  v-model="searchForm.severity"
                  placeholder="请选择严重程度"
                  clearable
                  multiple
                  collapse-tags
                >
                  <el-option
                    v-for="severity in severityOptions"
                    :key="severity.value"
                    :label="severity.label"
                    :value="severity.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="缺陷类型">
                <el-select
                  v-model="searchForm.type"
                  placeholder="请选择缺陷类型"
                  clearable
                  multiple
                  collapse-tags
                >
                  <el-option
                    v-for="type in typeOptions"
                    :key="type.value"
                    :label="type.label"
                    :value="type.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="所属项目">
                <el-select
                  v-model="searchForm.project_id"
                  placeholder="请选择项目"
                  clearable
                  filterable
                >
                  <el-option
                    v-for="project in projects"
                    :key="project.id"
                    :label="project.name"
                    :value="project.id"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="报告人">
                <el-select
                  v-model="searchForm.reporter_id"
                  placeholder="请选择报告人"
                  clearable
                  filterable
                >
                  <el-option
                    v-for="user in users"
                    :key="user.id"
                    :label="user.name"
                    :value="user.id"
                  >
                    <UserDisplay
                      :name="user.name"
                      :avatar="user.avatar"
                      :avatar-size="24"
                      :compact="true"
                      :show-role="false"
                      :show-department_name="false"
                    />
                  </el-option>
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <!-- 第三行 -->
            <el-col :span="6">
              <el-form-item label="处理人">
                <el-select
                  v-model="searchForm.assignee_id"
                  placeholder="请选择处理人"
                  clearable
                  filterable
                >
                  <el-option
                    v-for="user in users"
                    :key="user.id"
                    :label="user.name"
                    :value="user.id"
                  >
                    <UserDisplay
                      :name="user.name"
                      :avatar="user.avatar"
                      :avatar-size="24"
                      :compact="true"
                      :show-role="false"
                      :show-department_name="false"
                    />
                  </el-option>
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="缺陷来源">
                <el-select
                  v-model="searchForm.source"
                  placeholder="请选择缺陷来源"
                  clearable
                  multiple
                  collapse-tags
                >
                  <el-option
                    v-for="source in sourceOptions"
                    :key="source.value"
                    :label="source.label"
                    :value="source.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="创建时间">
                <el-date-picker
                  v-model="searchForm.createdDateRange"
                  type="daterange"
                  range-separator="至"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  format="YYYY-MM-DD"
                  value-format="YYYY-MM-DD"
                />
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="解决时间">
                <el-date-picker
                  v-model="searchForm.resolvedDateRange"
                  type="daterange"
                  range-separator="至"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  format="YYYY-MM-DD"
                  value-format="YYYY-MM-DD"
                />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <!-- 第四行 -->
            <el-col :span="12">
              <el-form-item label="关键词">
                <el-input
                  v-model="searchForm.keywords"
                  placeholder="搜索标题、描述、标签等内容"
                  clearable
                  @keyup.enter="handleSearch"
                >
                  <template #prefix>
                    <el-icon><Search /></el-icon>
                  </template>
                </el-input>
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="标签">
                <el-select
                  v-model="searchForm.tags"
                  placeholder="请选择标签"
                  clearable
                  multiple
                  filterable
                  allow-create
                  collapse-tags
                >
                  <el-option
                    v-for="tag in availableTags"
                    :key="tag"
                    :label="tag"
                    :value="tag"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="6">
              <el-form-item label="是否逾期">
                <el-select
                  v-model="searchForm.isOverdue"
                  placeholder="请选择"
                  clearable
                >
                  <el-option label="是" :value="true" />
                  <el-option label="否" :value="false" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>

        <!-- 操作按钮 -->
        <div class="search-actions">
          <el-button 
            type="primary" 
            :icon="Search" 
            @click="handleSearch"
            :loading="searching"
          >
            搜索
          </el-button>
          <el-button 
            :icon="Refresh" 
            @click="handleReset"
          >
            重置
          </el-button>
          <el-button 
            type="info" 
            :icon="Download" 
            @click="handleExport"
          >
            导出结果
          </el-button>
          
          <!-- 快速筛选 -->
          <div class="quick-filters">
            <span class="filter-label">快速筛选：</span>
            <el-button 
              size="small" 
              type="danger" 
              plain
              @click="quickFilter('my-assigned')"
            >
              分配给我
            </el-button>
            <el-button 
              size="small" 
              type="warning" 
              plain
              @click="quickFilter('my-reported')"
            >
              我报告的
            </el-button>
            <el-button 
              size="small" 
              type="success" 
              plain
              @click="quickFilter('high-priority')"
            >
              高优先级
            </el-button>
            <el-button 
              size="small" 
              type="info" 
              plain
              @click="quickFilter('overdue')"
            >
              逾期缺陷
            </el-button>
          </div>
        </div>

        <!-- 搜索结果统计 -->
        <div v-if="searchResults.length > 0" class="search-stats">
          <el-alert
            :title="`找到 ${searchResults.length} 个匹配的缺陷`"
            type="info"
            :closable="false"
            show-icon
          />
        </div>
      </div>
    </el-collapse-transition>
  </el-card>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import {
  Search,
  Refresh,
  Download,
  ArrowUp,
  ArrowDown
} from '@element-plus/icons-vue';
import type { 
  Defect, 
  DefectStatus, 
  DefectPriority, 
  DefectSeverity, 
  DefectType, 
  DefectSource 
} from '@/types';
import UserDisplay from '@/components/common/UserDisplay.vue';
import {
  DEFECT_STATUS_OPTIONS,
  DEFECT_PRIORITY_OPTIONS,
  DEFECT_SEVERITY_OPTIONS,
  DEFECT_TYPE_OPTIONS,
  DEFECT_SOURCE_OPTIONS
} from '@/constants/defect';

// Props
interface Props {
  defects: Defect[];
  projects: any[];
  users: any[];
}

const props = defineProps<Props>();

// Emits
interface Emits {
  (e: 'search', results: Defect[]): void;
  (e: 'reset'): void;
}

const emit = defineEmits<Emits>();

// 响应式数据
const isExpanded = ref(true);
const searching = ref(false);
const searchFormRef = ref();

// 搜索表单
const searchForm = ref({
  title: '',
  id: '',
  status: [] as DefectStatus[],
  priority: [] as DefectPriority[],
  severity: [] as DefectSeverity[],
  type: [] as DefectType[],
  source: [] as DefectSource[],
  project_id: '',
  reporter_id: '',
  assignee_id: '',
  keywords: '',
  tags: [] as string[],
  createdDateRange: [] as string[],
  resolvedDateRange: [] as string[],
  isOverdue: undefined as boolean | undefined
});

// 使用统一的选项配置
const statusOptions = DEFECT_STATUS_OPTIONS;
const priorityOptions = DEFECT_PRIORITY_OPTIONS;
const severityOptions = DEFECT_SEVERITY_OPTIONS;
const typeOptions = DEFECT_TYPE_OPTIONS;
const sourceOptions = DEFECT_SOURCE_OPTIONS;

// 计算属性
const availableTags = computed(() => {
  const tags = new Set<string>();
  const defectsArray = Array.isArray(props.defects) ? props.defects : [];
  defectsArray.forEach(defect => {
    if (defect.tags) {
      defect.tags.forEach(tag => tags.add(tag));
    }
  });
  return Array.from(tags);
});

const searchResults = ref<Defect[]>([]);

// 切换展开/收起
const toggleExpanded = () => {
  isExpanded.value = !isExpanded.value;
};

// 执行搜索
const handleSearch = async () => {
  try {
    searching.value = true;
    
    const defectsArray = Array.isArray(props.defects) ? props.defects : [];
    let results = [...defectsArray];

    // 标题搜索
    if (searchForm.value.title) {
      const titleKeyword = searchForm.value.title.toLowerCase();
      results = results.filter(defect => 
        defect.title.toLowerCase().includes(titleKeyword)
      );
    }

    // ID搜索
    if (searchForm.value.id) {
      results = results.filter(defect => 
        defect.id.toString().includes(searchForm.value.id)
      );
    }

    // 状态筛选
    if (searchForm.value.status.length > 0) {
      results = results.filter(defect => 
        searchForm.value.status.includes(defect.status)
      );
    }

    // 优先级筛选
    if (searchForm.value.priority.length > 0) {
      results = results.filter(defect => 
        searchForm.value.priority.includes(defect.priority)
      );
    }

    // 严重程度筛选
    if (searchForm.value.severity.length > 0) {
      results = results.filter(defect => 
        searchForm.value.severity.includes(defect.severity)
      );
    }

    // 类型筛选
    if (searchForm.value.type.length > 0) {
      results = results.filter(defect => 
        searchForm.value.type.includes(defect.type)
      );
    }

    // 来源筛选
    if (searchForm.value.source.length > 0) {
      results = results.filter(defect => 
        searchForm.value.source.includes(defect.source)
      );
    }

    // 项目筛选
    if (searchForm.value.project_id) {
      results = results.filter(defect => 
        defect.project_id?.toString() === searchForm.value.project_id?.toString()
      );
    }

    // 报告人筛选
    if (searchForm.value.reporter_id) {
      results = results.filter(defect => 
        defect.reporter_id?.toString() === searchForm.value.reporter_id?.toString()
      );
    }

    // 处理人筛选
    if (searchForm.value.assignee_id) {
      results = results.filter(defect => 
        defect.assignee_id?.toString() === searchForm.value.assignee_id?.toString()
      );
    }

    // 关键词搜索
    if (searchForm.value.keywords) {
      const keywords = searchForm.value.keywords.toLowerCase();
      results = results.filter(defect => 
        defect.title.toLowerCase().includes(keywords) ||
        (defect.description && defect.description.toLowerCase().includes(keywords)) ||
        (defect.tags && defect.tags.some(tag => tag.toLowerCase().includes(keywords)))
      );
    }

    // 标签筛选
    if (searchForm.value.tags.length > 0) {
      results = results.filter(defect => 
        defect.tags && searchForm.value.tags.some(tag => defect.tags!.includes(tag))
      );
    }

    // 创建时间筛选
    if (searchForm.value.createdDateRange.length === 2) {
      const [start_date, end_date] = searchForm.value.createdDateRange;
      results = results.filter(defect => {
        const createdDate = new Date(defect.created_at).toISOString().split('T')[0];
        return createdDate >= start_date && createdDate <= end_date;
      });
    }

    // 解决时间筛选
    if (searchForm.value.resolvedDateRange.length === 2) {
      const [start_date, end_date] = searchForm.value.resolvedDateRange;
      results = results.filter(defect => {
        if (!defect.resolved_at) return false;
        const resolvedDate = new Date(defect.resolved_at).toISOString().split('T')[0];
        return resolvedDate >= start_date && resolvedDate <= end_date;
      });
    }

    // 逾期筛选
    if (searchForm.value.isOverdue !== undefined) {
      const now = new Date();
      results = results.filter(defect => {
        if (!defect.due_date) return !searchForm.value.isOverdue;
        const isOverdue = new Date(defect.due_date) < now && defect.status !== 'closed';
        return searchForm.value.isOverdue ? isOverdue : !isOverdue;
      });
    }

    searchResults.value = results;
    emit('search', results);
    
    ElMessage.success(`搜索完成，找到 ${results.length} 个匹配的缺陷`);
  } catch (error) {
    console.error('搜索失败:', error);
    ElMessage.error('搜索失败');
  } finally {
    searching.value = false;
  }
};

// 重置搜索
const handleReset = () => {
  searchFormRef.value?.resetFields();
  searchForm.value = {
    title: '',  // 新增标题搜索
    id: '',  // 新增ID搜索
    status: [],  // 新增状态筛选
    priority: [],  // 新增优先级筛选
    severity: [],  // 新增严重程度筛选
    type: [],  // 新增类型筛选
    source: [],  // 新增来源筛选
    project_id: '',  // 新增项目筛选
    reporter_id: '',  // 新增报告人筛选
    assignee_id: '',  // 新增处理人筛选
    keywords: '',  // 新增关键词搜索
    tags: [],  // 新增标签筛选
    createdDateRange: [],  // 新增创建时间筛选
    resolvedDateRange: [],  // 新增解决时间筛选
    isOverdue: undefined  // 新增逾期筛选
  };
  
  searchResults.value = [];
  emit('reset');
  ElMessage.info('搜索条件已重置');
};

// 导出搜索结果
const handleExport = () => {
  if (searchResults.value.length === 0) {
    ElMessage.warning('没有搜索结果可以导出');
    return;
  }
  
  // TODO: 实现导出功能
  ElMessage.info('导出功能开发中...');
};

// 快速筛选
const quickFilter = (type: string) => {
  handleReset();
  
  switch (type) {
    case 'my-assigned':
      // TODO: 获取当前用户ID
      // searchForm.value.assignee_id = currentUserId;
      ElMessage.info('请先登录以使用此功能');
      break;
    case 'my-reported':
      // TODO: 获取当前用户ID
      // searchForm.value.reporterId = currentUserId;
      ElMessage.info('请先登录以使用此功能');
      break;
    case 'high-priority':
      searchForm.value.priority = ['high', 'critical'];
      break;
    case 'overdue':
      searchForm.value.isOverdue = true;
      break;
  }
  
  handleSearch();
};

// 监听缺陷数据变化，自动重新搜索
watch(() => props.defects, () => {
  if (searchResults.value.length > 0) {
    handleSearch();
  }
}, { deep: true });
</script>

<style scoped lang="less">
@import '@/styles/defects/defect-search.less';
</style>