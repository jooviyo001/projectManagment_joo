# 权限数据说明

本目录包含了项目管理系统的权限数据文件，用于开发和测试环境。

## 文件说明

### permissions.json

完整的权限数据文件，包含所有权限字段，符合 `Permission` 接口定义。

**字段说明：**

- `id`: 权限唯一标识符
- `code`: 权限编码，格式为 `resource:action`
- `name`: 权限名称
- `description`: 权限描述
- `resource`: 资源类型（如：user、project、task等）
- `action`: 操作类型（如：read、write、delete等）
- `module`: 所属模块
- `type`: 权限类型（basic、advanced、admin）
- `is_system`: 是否为系统权限
- `parent_id`: 父权限ID
- `level`: 权限层级
- `sort_order`: 排序顺序

### flatPermissions.json

扁平化的权限数据文件，包含核心字段，符合 `FlatPermission` 接口定义。

**字段说明：**

- `id`: 权限唯一标识符
- `code`: 权限编码
- `name`: 权限名称
- `resource`: 资源类型
- `action`: 操作类型
- `is_system`: 是否为系统权限

## 权限分类

### 按资源类型分类

1. **用户管理 (user)**
   - `user:read` - 查看用户
   - `user:write` - 编辑用户
   - `user:delete` - 删除用户
   - `user:manage` - 管理用户

2. **角色管理 (role)**
   - `role:read` - 查看角色
   - `role:write` - 编辑角色
   - `role:delete` - 删除角色
   - `role:manage` - 管理角色

3. **项目管理 (project)**
   - `project:read` - 查看项目
   - `project:write` - 编辑项目
   - `project:delete` - 删除项目
   - `project:manage` - 管理项目

4. **任务管理 (task)**
   - `task:read` - 查看任务
   - `task:write` - 编辑任务
   - `task:delete` - 删除任务
   - `task:assign` - 分配任务

5. **缺陷管理 (defect)**
   - `defect:read` - 查看缺陷
   - `defect:write` - 编辑缺陷
   - `defect:delete` - 删除缺陷
   - `defect:assign` - 分配缺陷

6. **文档管理 (document)**
   - `document:read` - 查看文档
   - `document:write` - 编辑文档
   - `document:delete` - 删除文档

7. **组织管理 (organization)**
   - `organization:read` - 查看组织
   - `organization:write` - 编辑组织
   - `organization:delete` - 删除组织
   - `organization:manage` - 管理组织

8. **系统管理 (system)**
   - `system:read` - 查看系统信息
   - `system:write` - 修改系统配置
   - `system:manage` - 系统管理

9. **权限管理 (permission)**
   - `permission:read` - 查看权限
   - `permission:write` - 编辑权限
   - `permission:delete` - 删除权限
   - `permission:manage` - 管理权限

10. **报表管理 (report)**
    - `report:read` - 查看报表
    - `report:export` - 导出报表

### 按权限类型分类

- **basic**: 基础权限，普通用户可以拥有
- **advanced**: 高级权限，需要特定角色才能拥有
- **admin**: 管理员权限，只有管理员才能拥有

### 系统权限

标记为 `is_system: true` 的权限为系统权限，通常包括：

- 用户管理权限
- 角色管理权限
- 组织管理权限
- 系统管理权限
- 权限管理权限

## 使用方法

### 在组件中使用

```typescript
import { mockPermissionService } from '../services/mockPermissionService'

// 获取所有权限
const permissions = await mockPermissionService.getPermissions()

// 获取扁平化权限
const flatPermissions = await mockPermissionService.getFlatPermissions()

// 按模块获取权限
const userPermissions = await mockPermissionService.getPermissionsByModule('user_management')

// 搜索权限
const searchResults = await mockPermissionService.searchPermissions('用户')
```

### 在权限管理页面中使用

```vue
<template>
  <PermissionList :permissions="permissions" />
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { mockPermissionService } from '../services/mockPermissionService'
import PermissionList from '../components/permissions/PermissionList.vue'

const permissions = ref([])

onMounted(async () => {
  permissions.value = await mockPermissionService.getPermissions()
})
</script>
```

## 注意事项

1. 这些数据文件仅用于开发和测试环境
2. 生产环境中的权限数据应该从后端API获取
3. 权限编码格式为 `resource:action`，请保持一致性
4. 系统权限不应该被普通用户修改或删除
5. 添加新权限时，请确保权限编码的唯一性

## 数据更新

如需更新权限数据，请：

1. 修改对应的JSON文件
2. 确保数据格式符合接口定义
3. 更新本README文件中的相关说明
4. 测试相关功能是否正常工作
