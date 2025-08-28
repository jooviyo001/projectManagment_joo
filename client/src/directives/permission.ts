import { Directive, DirectiveBinding } from 'vue';
import store from '@/store';

/**
 * v-permission 权限指令
 * 用法：
 * v-permission="'user:read'" - 单个权限
 * v-permission="['user:read', 'user:write']" - 多个权限（OR关系）
 * v-permission.all="['user:read', 'user:write']" - 多个权限（AND关系）
 */
interface PermissionElement extends HTMLElement {
  _permissionOriginalDisplay?: string;
}

const permission: Directive = {
  mounted(el: PermissionElement, binding: DirectiveBinding) {
    checkPermission(el, binding);
  },
  updated(el: PermissionElement, binding: DirectiveBinding) {
    checkPermission(el, binding);
  }
};

function checkPermission(el: PermissionElement, binding: DirectiveBinding) {
  const { value, modifiers } = binding;
  
  if (!value) {
    console.warn('v-permission 指令需要提供权限值');
    return;
  }
  
  // 保存原始display样式
  if (el._permissionOriginalDisplay === undefined) {
    el._permissionOriginalDisplay = el.style.display || '';
  }
  
  let hasPermission = false;
  
  if (Array.isArray(value)) {
    // 多个权限
    if (modifiers.all) {
      // AND关系：需要拥有所有权限
      hasPermission = value.every(permission => 
        store.getters.hasPermission(permission)
      );
    } else {
      // OR关系：拥有任一权限即可
      hasPermission = value.some(permission => 
        store.getters.hasPermission(permission)
      );
    }
  } else {
    // 单个权限
    hasPermission = store.getters.hasPermission(value);
  }
  
  // 根据权限控制元素显示/隐藏
  if (hasPermission) {
    el.style.display = el._permissionOriginalDisplay;
  } else {
    el.style.display = 'none';
  }
}

export default permission;