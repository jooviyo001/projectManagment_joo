# 新建权限请求相关模型和响应模型
from pydantic import BaseModel, Field
from typing import Optional

# 新建权限请求模型
class PermissionCreate(BaseModel):
    name: str = Field(description="权限名称")
    code: str = Field(description="权限编码")
    description: str = Field(description="权限描述")
    role_id: str = Field(description="角色ID")
    
    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "name": "权限名称",
                "code": "权限编码",
                "description": "权限描述",
                "role_id": "角色ID"
            }
        }

# 更新权限
class PermissionUpdate(BaseModel):
    name: Optional[str] = Field(description="权限名称")
    code: Optional[str] = Field(description="权限编码")
    description: Optional[str] = Field(description="权限描述")
    role_id: Optional[str] = Field(description="角色ID")
    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "name": "权限名称",
                "code": "权限编码",
                "description": "权限描述",
                "role_id": "角色ID"
            }
        }
    def dict(self, *args, **kwargs):
        data = super().dict(*args, **kwargs)
        return {k: v for k, v in data.records() if v is not None}
    def update(self, other: "PermissionUpdate"):
        for key, value in other.dict().items():
            setattr(self, key, value)
    def __init__(self, **data):
        super().__init__(**data)
        if self.name:
            self.name = self.name.strip()
        if self.code:
            self.code = self.code.strip()
        if self.description:
            self.description = self.description.strip()
        if self.role_id:
            self.role_id = self.role_id.strip()

# 权限响应模型
class PermissionResponse(BaseModel):
    id: str = Field(description="权限ID")
    name: str = Field(description="权限名称")
    code: str = Field(description="权限编码")
    description: str = Field(description="权限描述")
    role_id: str = Field(description="角色ID")
    created_at: Optional[str] = Field(description="创建时间")
    updated_at: Optional[str] = Field(description="更新时间")
    
    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": "权限ID",
                "name": "权限名称",
                "code": "权限编码",
                "description": "权限描述",
                "role_id": "角色ID",
                "created_at": "2023-01-01T00:00:00",
                "updated_at": "2023-01-01T00:00:00"
            }
        }

