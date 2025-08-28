<template>
  <div class="permission-list">
    <el-table
      :data="permissions"
      v-loading="loading"
      stripe
      border
      style="width: 100%"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="55" />
      <el-table-column prop="name" label="权限名称" min-width="150" />
      <el-table-column prop="code" label="权限代码" min-width="120" />
      <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
      <el-table-column prop="module" label="模块" width="100" />
      <el-table-column prop="resource" label="资源" width="100" />
      <el-table-column prop="action" label="操作" width="100" />
      <el-table-column prop="status" label="状态" width="80">
        <template #default="{ row }">
          <el-tag :type="row.status === 'active' ? 'success' : 'danger'">
            {{ row.status === 'active' ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="is_system" label="系统权限" width="100">
        <template #default="{ row }">
          <el-tag v-if="row.is_system" type="warning">系统</el-tag>
          <el-tag v-else type="info">自定义</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="$emit('edit', row)">编辑</el-button>
          <el-button
            size="small"
            type="danger"
            :disabled="row.is_system"
            @click="$emit('delete', row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { defineEmits } from 'vue'
import type { Permission } from '@/types/permission'
import type { FlatPermission } from '@/types/permissionOptimized'

interface Props {
  permissions: (Permission | FlatPermission)[]
  loading?: boolean
}

defineProps<Props>()

const emit = defineEmits<{
  edit: [permission: Permission | FlatPermission]
  delete: [permission: Permission | FlatPermission]
  selectionChange: [permissions: (Permission | FlatPermission)[]]
}>()

const handleSelectionChange = (selection: (Permission | FlatPermission)[]) => {
  emit('selectionChange', selection)
}
</script>

<style scoped>
.permission-list {
  width: 100%;
}
</style>