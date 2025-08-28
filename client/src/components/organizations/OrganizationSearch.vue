<template>
  <div class="organization-search">
    <el-card class="search-card">
      <div class="search-header">
        <h3>组织搜索</h3>
        <el-button
          link
          @click="toggleExpanded"
          class="toggle-btn"
        >
          {{ expanded ? '收起' : '展开' }}
          <el-icon :class="{ 'rotate': expanded }">
            <ArrowDown />
          </el-icon>
        </el-button>
      </div>
      
      <div class="search-content" v-show="expanded">
        <el-form
          :model="searchForm"
          :inline="true"
          class="search-form"
        >
          <el-form-item label="组织名称">
            <el-input
              v-model="searchForm.name"
              placeholder="请输入组织名称"
              clearable
              @input="handleSearch"
              @clear="handleSearch"
            />
          </el-form-item>
          
          <el-form-item label="组织编码">
            <el-input
              v-model="searchForm.code"
              placeholder="请输入组织编码"
              clearable
              @input="handleSearch"
              @clear="handleSearch"
            />
          </el-form-item>
          
          <el-form-item label="组织类型">
            <el-select
              v-model="searchForm.type"
              placeholder="请选择组织类型"
              clearable
              @change="handleSearch"
            >
              <el-option label="公司" value="company" />
              <el-option label="部门" value="department" />
              <el-option label="团队" value="team" />
              <el-option label="小组" value="group" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="状态">
            <el-select
              v-model="searchForm.status"
              placeholder="请选择状态"
              clearable
              @change="handleSearch"
            >
              <el-option label="启用" value="active" />
              <el-option label="禁用" value="inactive" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="当前责任人">
            <el-select
              v-model="searchForm.managerId"
              placeholder="请选择当前责任人"
              clearable
              filterable
              @change="handleSearch"
            >
              <el-option
                v-for="user in managers"
                :key="user.id"
                :label="user.username"
                :value="user.id"
              />
            </el-select>
          </el-form-item>
          
          <el-form-item>
            <el-button type="primary" size="default" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button link size="default" @click="handleReset">
              <el-icon><Refresh /></el-icon>
              重置
            </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-card>
    
    <!-- 搜索结果统计 -->
    <div class="search-stats" v-if="searchResults.length > 0">
      <el-tag type="info">
        找到 {{ searchResults.length }} 个组织
      </el-tag>
      <el-button
        link
        size="default"
        @click="clearSearch"
        class="clear-search-btn"
      >
        清除搜索
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue';
import { ArrowDown, Search, Refresh } from '@element-plus/icons-vue';
import type { Organization, User } from '@/types';

// Props
interface Props {
  organizations: Organization[];
  managers: User[];
  defaultExpanded?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  defaultExpanded: false
});

// Emits
interface Emits {
  search: [results: Organization[]];
  reset: [];
}

const emit = defineEmits<Emits>();

// 响应式数据
const expanded = ref(props.defaultExpanded);
const searchResults = ref<Organization[]>([]);

// 搜索表单
interface SearchForm {
  name: string;
  code: string;
  type: string;
  status: string;
  managerId: string;
}

const searchForm = reactive<SearchForm>({
  name: '',
  code: '',
  type: '',
  status: '',
  managerId: ''
});

// 方法
const toggleExpanded = () => {
  expanded.value = !expanded.value;
};

const handleSearch = () => {
  const results = filterOrganizations();
  searchResults.value = results;
  emit('search', results);
};

const handleReset = () => {
  Object.assign(searchForm, {
    name: '',
    code: '',
    type: '',
    status: '',
    managerId: ''
  });
  searchResults.value = [];
  emit('reset');
};

const clearSearch = () => {
  handleReset();
};

// 过滤组织
const filterOrganizations = (): Organization[] => {
  return props.organizations.filter(org => {
    // 名称过滤
    if (searchForm.name && !org.name.toLowerCase().includes(searchForm.name.toLowerCase())) {
      return false;
    }
    
    // 编码过滤
    if (searchForm.code && !org.code.toLowerCase().includes(searchForm.code.toLowerCase())) {
      return false;
    }
    
    // 类型过滤
    if (searchForm.type && org.type !== searchForm.type) {
      return false;
    }
    
    // 状态过滤
    if (searchForm.status && org.status !== searchForm.status) {
      return false;
    }
    
    // 当前责任人过滤
    if (searchForm.managerId && org.managerId !== searchForm.managerId) {
      return false;
    }
    
    return true;
  });
};

// 检查是否有搜索条件
const hasSearchConditions = (): boolean => {
  return Object.values(searchForm).some(value => value !== '');
};

// 监听组织数据变化，重新搜索
watch(() => props.organizations, () => {
  if (hasSearchConditions()) {
    handleSearch();
  }
}, { deep: true });

// 暴露方法
defineExpose({
  handleSearch,
  handleReset,
  searchForm,
  searchResults
});
</script>

<style scoped lang="less">
@import '@/styles/organization/organization.less';
@import '@/styles/organization/organization-search.less';
</style>