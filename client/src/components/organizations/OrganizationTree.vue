<template>
  <el-card class="organization-tree-card">
    <template #header>
      <span>组织架构</span>
    </template>
    <el-tree
      ref="organizationTreeRef"
      :data="treeData"
      :props="treeProps"
      node-key="id"
      :expand-on-click-node="false"
      :default-expand-all="false"
      :default-expanded-keys="expandedKeys"
      class="organization-tree"
    >
      <template #default="{ data }">
        <div class="tree-node">
          <div class="node-content">
            <el-icon class="node-icon">
              <OfficeBuilding v-if="data.type === 'company'" />
              <Folder v-else-if="data.type === 'department'" />
              <User v-else-if="data.type === 'team'" />
              <UserFilled v-else />
            </el-icon>
            <span class="node-code">[编号: {{ data.code }}]</span>
            <span class="node-name">{{ data.name }}</span>
            <el-tag :type="getTypeTagType(data.type)" size="small" class="node-type">
              {{ getTypeText(data.type) }}
            </el-tag>
            <el-tag :type="getStatusTagType(data.status)" size="small" class="node-status">
              {{ getStatusText(data.status) }}
            </el-tag>
            <span class="node-member-count">({{ data.memberCount }}人)</span>
          </div>
          <div class="node-actions">
            <el-button type="primary" size="large" @click="handleEdit(data)">
              编辑
            </el-button>
            <el-button type="success" size="large" @click="handleAddChild(data)">
              添加下级
            </el-button>
            <el-button 
              type="danger" 
              size="large" 
              @click="handleDelete(data)"
              :disabled="data.children && data.children.length > 0"
            >
              删除
            </el-button>
          </div>
        </div>
      </template>
    </el-tree>
  </el-card>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  OfficeBuilding,
  Folder,
  User,
  UserFilled,
} from '@element-plus/icons-vue';
import type { Organization } from '@/types';

// Props
interface Props {
  treeData: Organization[];
  expandedKeys?: (string | number)[];
}

const props = withDefaults(defineProps<Props>(), {
  expandedKeys: () => []
});

// Emits
interface Emits {
  edit: [organization: Organization];
  addChild: [organization: Organization];
  delete: [organization: Organization];
}

const emit = defineEmits<Emits>();

// Refs
const organizationTreeRef = ref();

// 树形组件配置
const treeProps = {
  children: 'children',
  label: 'name'
};

// 事件处理
const handleEdit = (data: Organization) => {
  emit('edit', data);
};

const handleAddChild = (data: Organization) => {
  emit('addChild', data);
};

const handleDelete = (data: Organization) => {
  emit('delete', data);
};

// 工具函数
const getTypeTagType = (type: string) => {
  const types: Record<string, string> = {
    company: 'danger',
    department_name: 'warning',
    team: 'success',
    group: 'info',
  };
  return types[type] || 'info';
};

const getTypeText = (type: string) => {
  const texts: Record<string, string> = {
    company: '公司',
    department_name: '部门',
    team: '团队',
    group: '小组',
  };
  return texts[type] || type;
};

const getStatusTagType = (status: string) => {
  return status === 'active' ? 'success' : 'danger';
};

const getStatusText = (status: string) => {
  return status === 'active' ? '启用' : '禁用';
};

// 暴露方法
defineExpose({
  organizationTreeRef
});
</script>

<style scoped lang="less">
@import '@/styles/organization/organization.less';
@import '@/styles/organization/organization-tree.less';
</style>