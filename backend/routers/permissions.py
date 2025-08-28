# 标准库导入
from typing import Optional

# 第三方库导入
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

# 本地应用导入
from models.database import get_db
from schemas.permission import PermissionCreate, PermissionUpdate
from models.user import User
from schemas.base import BaseResponse
from schemas.permission import PermissionResponse
from services.permission_service import get_permission_service
from utils.auth import require_permission
from utils.cache_manager import cache
from utils.exceptions import BusinessException, ResourceNotFoundException, ValidationException
from utils.response_utils import standard_response

# 创建路由器
router = APIRouter(prefix="/permissions", tags=["权限管理"])


# 新增权限,只有超级管理员可以创建
@router.post("/create", response_model=BaseResponse)
async def create_permission(
    permission_data: PermissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("permission:write"))
):
    """创建权限"""
    try:
        if current_user.role_id != "admin":
            raise BusinessException("只有超级管理员可以创建权限")
        permission_service = get_permission_service(db)
        created_permission = permission_service.create_permission(permission_data)
        
        return standard_response(
            message="权限创建成功",
            data=PermissionResponse.model_validate(created_permission).model_dump()
        )
    except ValidationException as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="创建权限失败"
        )

# 更新权限
@router.put("/update/{permission_id}", response_model=BaseResponse)
async def update_permission(
    permission_id: str,
    permission_data: PermissionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("permission:write"))
):
    """更新权限"""
    try:
        if current_user.role_id != "admin":
            raise BusinessException("只有超级管理员可以更新权限")
        permission_service = get_permission_service(db)
        updated_permission = permission_service.update_permission(permission_id, permission_data)
        return standard_response(
            message="权限更新成功",
            data=PermissionResponse.model_validate(updated_permission).model_dump()
        )
    except ValidationException as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="更新权限失败"
        )

# 权限分页列表查询
@cache
@router.get("/list", response_model=BaseResponse)
async def get_permission_list(
    page: int = Query(1, description="页码"),
    page_size: int = Query(10, description="每页数量"),
    db: Session = Depends(get_db)
):
    """权限分页列表查询"""
    try:
        permission_service = get_permission_service(db)
        permission_list = permission_service.get_permission_list(page, page_size)
        return standard_response(
            message="权限分页列表查询成功",
            data=permission_list
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="权限分页列表查询失败"
        )

# 权限详情接口
@router.get("/detail/{permission_id}", response_model=BaseResponse)
async def get_permission_detail(
    permission_id: str,
    db: Session = Depends(get_db)
):
    """权限详情查询"""
    try:
        permission_service = get_permission_service(db)
        permission_detail = permission_service.get_permission_detail(permission_id)
        return standard_response(
            message="权限详情查询成功",
            data=PermissionResponse.model_validate(permission_detail).model_dump()
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="权限详情查询失败",
            data=str(e)
        )


# 删除权限
@router.delete("/delete/{permission_id}", response_model=BaseResponse)

async def delete_permission(
    permission_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("permission:write"))
):
    """删除权限"""
    try:
        if current_user.role_id != "admin":
            raise BusinessException("只有超级管理员可以删除权限")
        permission_service = get_permission_service(db)
        permission_service.delete_permission(permission_id)
        return standard_response(
            message="权限删除成功",
            data=permission_id
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="删除权限失败",
            data=str(e)
        )
