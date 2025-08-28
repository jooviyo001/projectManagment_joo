// 组织相关工具函数

export interface Organization {
  id: string | number;
  name: string;
  type: string;
  parent_id?: string | number | null;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * 根据组织类型获取对应的ID字段名
 */
export function getOrganizationIdField(organizationType: string): string {
  switch (organizationType) {
    case 'department':
      return 'department_id';
    case 'organization':
      return 'organization_id';
    default:
      return 'department_id';
  }
}

/**
 * 从表单数据中获取组织ID值
 */
export function getOrganizationIdValue(formData: any, organizationType: string): string | number | undefined {
  if (!formData || !organizationType) {
    return undefined;
  }
  const field = getOrganizationIdField(organizationType);
  return formData[field];
}

/**
 * 创建组织表单数据
 */
export function createOrganizationFormData(organization: Organization): any {
  return {
    id: organization.id,
    name: organization.name,
    type: organization.type,
    parent_id: organization.parent_id,
    description: organization.description,
    is_active: organization.is_active
  };
}

/**
 * 从表单数据中提取组织ID
 */
export function extractOrganizationId(formData: any, organizationType?: string): string | number | undefined {
  if (organizationType && organizationType.trim()) {
    return getOrganizationIdValue(formData, organizationType);
  }
  return formData?.organization_id || formData?.department_id;
}

/**
 * 验证组织类型是否有效
 */
export function isValidOrganizationType(type: string): boolean {
  const validTypes = ['department', 'organization', 'company', 'division'];
  return validTypes.includes(type);
}

/**
 * 获取组织类型的显示名称
 */
export function getOrganizationTypeDisplayName(type: string): string {
  const typeNames: Record<string, string> = {
    department_name: '部门',
    organization: '组织',
    company: '公司',
    division: '事业部'
  };
  return typeNames[type] || type;
}

/**
 * 根据类型过滤组织列表
 */
export function filterOrganizationsByType(organizations: Organization[], type: string): Organization[] {
  return organizations.filter(org => org.type === type);
}

/**
 * 将组织列表转换为选项格式
 */
export function convertOrganizationsToOptions(organizations: Organization[]): Array<{label: string, value: string | number}> {
  return organizations.map(org => ({
    label: org.name,
    value: org.id
  }));
}

/**
 * 根据ID查找组织
 */
export function findOrganizationById(organizations: Organization[], id: string | number): Organization | undefined {
  return organizations.find(org => String(org.id) === String(id));
}