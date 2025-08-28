<template>
  <div class="permission-tree">
    <div class="tree-header">
      <el-input
        v-model="filterText"
        placeholder="鎼滅储鏉冮檺"
        prefix-icon="Search"
        clearable
        @input="handleFilter"
      />
      <div class="tree-actions">
        <el-button size="small" @click="expandAll">灞曞紑鍏ㄩ儴</el-button>
        <el-button size="small" @click="collapseAll">鏀惰捣鍏ㄩ儴</el-button>
      </div>
    </div>

    <el-tree
      ref="treeRef"
      :data="treeData"
      :props="treeProps"
      :filter-node-method="filterNode"
      :expand-on-click-node="false"
      :check-on-click-node="true"
      :show-checkbox="showCheckbox"
      :check-strictly="checkStrictly"
      :default-checked-keys="defaultCheckedKeys"
      :default-expanded-keys="defaultExpandedKeys"
      node-key="id"
      class="permission-tree-content"
      @check="handleCheck"
      @node-click="handleNodeClick"
    >
      <template #default="{ node, data }">
        <div class="tree-node">
          <div class="node-content">
            <el-icon v-if="data.children && data.children.length > 0">
              <Folder v-if="!node.expanded" />
              <FolderOpened v-else />
            </el-icon>
            <el-icon v-else>
              <Key />
            </el-icon>
            <span class="node-label">{{ data.name }}</span>
            <el-tag v-if="data.code" size="small" type="info">{{ data.code }}</el-tag>
          </div>
          <div class="node-actions" v-if="!data.children">
            <el-tag
              :type="data.status === 'active' ? 'success' : 'danger'"
              size="small"
            >
              {{ data.status === 'active' ? '鍚敤' : '绂佺敤' }}
            </el-tag>
            <el-tag v-if="data.is_system" type="warning" size="small">
              绯荤粺
            </el-tag>
          </div>
        </div>
      </template>
    </el-tree>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { ElTree } from 'element-plus'
import type { TreeNodeData, TreeOptionProps } from 'element-plus/es/components/tree/src/tree.type'
import { Folder, FolderOpened, Key, Search } from '@element-plus/icons-vue'
import type { Permission } from '@/types/permission'

interface TreeNode extends TreeNodeData {
  id: string
  name: string
  code?: string
  status?: string
  is_system?: boolean
  children?: TreeNode[]
  permission?: Permission
}

interface Props {
  permissions: Permission[]
  showCheckbox?: boolean
  checkStrictly?: boolean
  defaultCheckedKeys?: string[]
  defaultExpandedKeys?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  showCheckbox: false,
  checkStrictly: false,
  defaultCheckedKeys: () => [],
  defaultExpandedKeys: () => []
})

const emit = defineEmits<{
  check: [checkedKeys: string[], checkedNodes: TreeNode[]]
  nodeClick: [data: TreeNode, node: any]
}>()

const treeRef = ref<InstanceType<typeof ElTree>>()
const filterText = ref('')

const treeProps: TreeOptionProps = {
  children: 'children',
  label: 'name',
  disabled: (data: TreeNodeData) => Boolean((data as TreeNode).is_system)
}

// 灏嗘墎骞冲寲鐨勬潈闄愭暟鎹浆鎹负鏍戝舰缁撴瀯
const treeData = computed(() => {
  const moduleMap = new Map<string, TreeNode>()
  const resourceMap = new Map<string, TreeNode>()
  
  // 鍒涘缓妯″潡鑺傜偣
  props.permissions.forEach(permission => {
    if (!moduleMap.has(permission.module)) {
      moduleMap.set(permission.module, {
        id: `module_${permission.module}`,
        name: permission.module,
        children: []
      })
    }
  })
  
  // 鍒涘缓璧勬簮鑺傜偣骞舵坊鍔犳潈闄?
  props.permissions.forEach(permission => {
    const moduleKey = permission.module
    const resourceKey = `${permission.module}_${permission.resource}`
    
    if (!resourceMap.has(resourceKey)) {
      const resourceNode: TreeNode = {
        id: `resource_${resourceKey}`,
        name: permission.resource,
        children: []
      }
      resourceMap.set(resourceKey, resourceNode)
      moduleMap.get(moduleKey)?.children?.push(resourceNode)
    }
    
    // 娣诲姞鏉冮檺鑺傜偣
    const permissionNode: TreeNode = {
      id: permission.id,
      name: `${permission.name} (${permission.action})`,
      code: permission.code,
      status: permission.status,
      is_system: permission.is_system,
      permission
    }
    
    resourceMap.get(resourceKey)?.children?.push(permissionNode)
  })
  
  return Array.from(moduleMap.values())
})

const filterNode = (value: string, data: TreeNodeData): boolean => {
  if (!value) return true
  const node = data as TreeNode
  return node.name.toLowerCase().includes(value.toLowerCase()) ||
         Boolean(node.code && node.code.toLowerCase().includes(value.toLowerCase()))
}

const handleFilter = () => {
  treeRef.value?.filter(filterText.value)
}

const expandAll = () => {
  const nodes = treeRef.value?.store.nodesMap
  if (nodes) {
    Object.values(nodes).forEach((node: any) => {
      node.expanded = true
    })
  }
}

const collapseAll = () => {
  const nodes = treeRef.value?.store.nodesMap
  if (nodes) {
    Object.values(nodes).forEach((node: any) => {
      node.expanded = false
    })
  }
}

const handleCheck = (data: TreeNode, checked: any) => {
  const checkedKeys = treeRef.value?.getCheckedKeys() || []
  const checkedNodes = treeRef.value?.getCheckedNodes() || []
  emit('check', checkedKeys as string[], checkedNodes as TreeNode[])
}

const handleNodeClick = (data: TreeNode, node: any) => {
  emit('nodeClick', data, node)
}

watch(filterText, () => {
  handleFilter()
})
</script>

<style scoped>
.permission-tree {
  width: 100%;
  height: 100%;
}

.tree-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  gap: 16px;
}

.tree-actions {
  display: flex;
  gap: 8px;
}

.permission-tree-content {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 8px;
  max-height: 500px;
  overflow-y: auto;
}

.tree-node {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding-right: 8px;
}

.node-content {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.node-label {
  font-size: 14px;
}

.node-actions {
  display: flex;
  gap: 4px;
}

:deep(.el-tree-node__content) {
  height: 32px;
}

:deep(.el-tree-node__expand-icon) {
  padding: 6px;
}
</style>
