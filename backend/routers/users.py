from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_
from typing import Optional

from models.database import get_db
from models.user import UserRole, User
from models.position import Position
from schemas.base import BaseResponse
from schemas.user import (
    UserCreate, UserUpdate, UserResponse,
    NotificationSettings, NotificationSettingsUpdate,
    LanguageSettings, LanguageSettingsResponse, LanguageSettingsUpdate,
    UserStatusUpdate
)
from schemas.positions import (
    PositionCreate, PositionUpdate, PositionResponse, PositionListResponse
)
from utils.auth import (
    get_current_active_user, require_permission, get_password_hash
)
from utils.cache_manager import async_cache
from utils.response_utils import list_response, paginate_query

router = APIRouter()

# 获取用户列表（简化版，用于列表展示）
@async_cache(expire=300, key_prefix="user_list")
@router.get("/list", response_model=BaseResponse)
async def get_users(
    db: Session = Depends(get_db),
    current_user = Depends(require_permission("user:read"))
):
    """获取用户列表（简化版，用于列表展示）"""
    # 预加载组织信息以获取组织名称
    users = db.query(User).options(joinedload(User.organization)).all()
    return list_response(
        records=[UserResponse.model_validate(user, from_attributes=True) for user in users],
        message="获取用户列表成功"
    )

# 获取用户列表接口（分页）
@async_cache(expire=300, key_prefix="user_page")
@router.get("/page", response_model=BaseResponse)
async def get_users_page(
    search: Optional[str] = Query(None, description="搜索关键词"),
    role: Optional[str] = Query(None, description="角色过滤"),
    status: Optional[str] = Query(None, description="状态过滤"),
    position: Optional[str] = Query(None, description="职位过滤"),
    department_name: Optional[str] = Query(None, description="部门过滤"),
    page: int = Query(1, ge=1, description="页码"),
    limit: int | None = Query(None, ge=1, le=1000, description="每页数量"),
    db: Session = Depends(get_db),
    current_user = Depends(require_permission("user:read"))
):
    """获取用户列表"""
    # 权限校验
    # 处理分页参数，优先使用 limit，如果没有则使用 limit，默认为 10
    size = limit or 10
    
    # 预加载组织信息以获取组织名称
    query = db.query(User).options(joinedload(User.organization))
    
    # 搜索关键词过滤
    if search and search.strip():
        search_term = search.strip()
        query = query.filter(
            or_(
                User.username.contains(search_term),
                User.name.contains(search_term),
                User.email.contains(search_term)
            )
        )
    
    # 职位过滤
    if position and position.strip():
        query = query.filter(User.position == position.strip())
    
    # 角色过滤
    if role and role.strip():
        query = query.filter(User.role == role.strip())
    
    # 状态过滤
    if status and status.strip():
        if status.strip().lower() == "active":
            query = query.filter(User.is_active == True)
        elif status.strip().lower() == "inactive":
            query = query.filter(User.is_active == False)
    
    # 部门组织过滤
    if department_name and department_name.strip():
        from models.organization import Organization
        org_name = department_name.strip()
        # 同时支持直接字段和关联表查询
        query = query.filter(
            or_(
                User.department_name == org_name,
                User.organization.has(Organization.name == org_name)
            )
        )
    
    # 分页
    total, users = paginate_query(query, page, size)
    
    return list_response(
        records=[UserResponse.model_validate(user, from_attributes=True) for user in users],
        total=total,
        page=page,
        size=size,
        message="获取用户列表成功"
    )

# 获取职位列表
@router.get("/positions", response_model=BaseResponse)
async def get_positions(
    include_inactive: bool = Query(False, description="是否包含已停用的职位"),
    db: Session = Depends(get_db),
    current_user = Depends(require_permission("position:read"))
) -> BaseResponse:
    """获取职位列表"""

    query = db.query(Position)
    
    if not include_inactive:
        query = query.filter(Position.is_active == True)
    
    positions = query.all()
    
    position_list = []
    for position in positions:
        position_data = {
            "id": position.id,
            "name": position.name,
            "code": position.code,
            "department_id": position.department_id,
            "department_name": position.department_name if position.department_name  else "",
            "description": position.description,
            "is_active": position.is_active,
            "created_at": position.created_at,
            "updated_at": position.updated_at
        }
        position_list.append(position_data)
    
    return BaseResponse(
        message="获取职位列表成功",
        data=position_list
    )

# 创建职位
@router.post("/positions", response_model=BaseResponse)
async def create_position(
    position_data: PositionCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission("position:create"))
):
    """创建职位"""
    
    # 检查职位名称是否已存在
    existing_position = db.query(Position).filter(Position.name == position_data.name).first()
    if existing_position:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="职位名称已存在"
        )
    
    # 创建新职位
    new_position = Position(
        name=position_data.name,
        code=position_data.code,
        description=position_data.description,
        department_id=position_data.department_id,
        level=position_data.level,
        creator_id=current_user.id
    )
    
    db.add(new_position)
    db.commit()
    db.refresh(new_position)
    
    return BaseResponse(
        message="职位创建成功",
        data=PositionResponse.model_validate(new_position, from_attributes=True).dict()
    )

# 获取职位详情
@router.get("/positions/{position_id}", response_model=BaseResponse)
async def get_position(
    position_id: str,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission("position:read"))
):
    """获取职位详情"""
    
    position = db.query(Position).filter(Position.id == position_id).first()
    if not position:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="职位不存在"
        )
    
    return BaseResponse(
        message="获取职位详情成功",
        data=PositionResponse.model_validate(position, from_attributes=True).dict()
    )

# 更新职位
@router.put("/positions/{position_id}", response_model=BaseResponse)
async def update_position(
    position_id: str,
    position_data: PositionUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission("position:update"))
):
    """更新职位信息"""
    
    position = db.query(Position).filter(Position.id == position_id).first()
    if not position:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="职位不存在"
        )
    
    # 检查职位名称是否已被其他职位使用
    if position_data.name and position_data.name != position.name:
        existing_position = db.query(Position).filter(
            Position.name == position_data.name,
            Position.id != position_id
        ).first()
        if existing_position:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="职位名称已存在"
            )
    
    # 更新职位信息
    update_data = position_data.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(position, key, value)
    
    db.commit()
    db.refresh(position)
    
    return BaseResponse(
        message="职位更新成功",
        data=PositionResponse.model_validate(position, from_attributes=True).dict()
    )

# 删除职位
@router.delete("/positions/{position_id}", response_model=BaseResponse)
async def delete_position(
    position_id: str,
    force: bool = Query(False, description="是否强制删除（即使有用户使用该职位）"),
    db: Session = Depends(get_db),
    current_user = Depends(require_permission("position:delete"))
):
    """删除职位"""
    
    position = db.query(Position).filter(Position.id == position_id).first()
    if not position:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="职位不存在"
        )
    
    # 检查是否有用户使用该职位
    user_count = db.query(User).filter(User.position == position.name).count()
    
    if user_count > 0 and not force:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"该职位下还有 {user_count} 个用户，无法删除。如需强制删除，请使用 force=true 参数。"
        )
    
    # 如果强制删除，先清除用户的职位关联
    if force and user_count > 0:
        db.query(User).filter(User.position == position.name).update({User.position: None})
    
    db.delete(position)
    db.commit()
    
    message = "职位删除成功"
    if force and user_count > 0:
        message += f"，已清除 {user_count} 个用户的职位关联"
    
    return BaseResponse(message=message)

# 获取用户详情接口
@async_cache(expire=300, key_prefix="user_detail")
@router.get("/{user_id}", response_model=BaseResponse)
async def get_user(
    user_id: str,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission("user:read"))
):
    """获取用户详情"""
    # 权限校验
    # 处理用户ID格式 - 如果是 "U" 开头的新格式，直接使用；如果是旧格式，保持兼容
    actual_user_id = user_id
    if user_id.startswith("USER_"):
        # 兼容旧的 "USER_xxx" 格式
        actual_user_id = user_id.replace("USER_", "")
    elif not user_id.startswith("U"):
        # 如果是纯数字，保持兼容
        actual_user_id = user_id
    
    # 预加载组织信息以获取组织名称
    user = db.query(User).options(joinedload(User.organization)).filter(User.id == actual_user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    return BaseResponse(
        message="获取用户详情成功",
        data=UserResponse.model_validate(user, from_attributes=True)
    )

# 创建用户
@router.post("/create", response_model=BaseResponse)
async def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("user:write"))
):
    """创建用户"""
    # 检查用户名是否已存在
    if db.query(User).filter(User.username == user_data.username).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="用户名已存在"
        )
    
    # 检查邮箱是否已存在
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="邮箱已存在"
        )
    
    # 创建新用户
    hashed_password = get_password_hash(user_data.password)
    db_user = User(
        username=user_data.username,
        email=user_data.email,
        password_hash=hashed_password,
        name=user_data.name,
        phone=user_data.phone,
        position_id=user_data.position_id,
        department_name=user_data.department,
        department_id=user_data.department_id,
        role=user_data.role,
        creator_id=current_user.id,
        creator_name=current_user.name
    )
    
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    return BaseResponse(
        message="用户创建成功",
        data=UserResponse.model_validate(db_user, from_attributes=True)
    )

# 更新用户
@router.put("/{user_id}", response_model=BaseResponse)
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("user:write"))
):
    """更新用户信息"""
    # 权限校验 - 只有管理员可以修改其他用户，用户只能修改自己
    if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.ADMIN] and user_id != current_user.id:
        raise HTTPException(status_code=403, detail="没有权限访问")

    # 处理用户ID格式 - 支持新的U前缀格式和旧格式兼容
    actual_user_id = user_id
    if user_id.startswith("USER_"):
        # 兼容旧的 "USER_xxx" 格式
        actual_user_id = user_id.replace("USER_", "")
    elif not user_id.startswith("U"):
        # 如果是纯数字，保持兼容
        actual_user_id = user_id
    
    # 检查用户是否存在
    user = db.query(User).filter(User.id == actual_user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )

    update_data = user_data.dict(exclude_unset=True)

    # 手机号唯一性检查
    if "phone" in update_data:
        existing_user = db.query(User).filter(
            User.phone == update_data["phone"],
            User.id != actual_user_id
        ).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="该手机号已被使用"
            )

    # 检查邮箱唯一性
    if "email" in update_data:
        existing_user = db.query(User).filter(
            User.email == update_data["email"],
            User.id != actual_user_id
        ).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="该邮箱已被使用"
            )

    # 检查用户名唯一性
    if "username" in update_data:
        existing_user = db.query(User).filter(
            User.username == update_data["username"],
            User.id != actual_user_id
        ).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="该用户名已被使用"
            )

    for key, value in update_data.items():
        if key == "password" and value:
            # 处理密码更新
            user.password_hash = get_password_hash(value)
        elif key == "status" and value:
            # 处理状态更新 - 添加安全检查
            if actual_user_id == current_user.id and value == "inactive":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="不能停用自己"
                )
            user.is_active = (value == "active")
        elif key == "position_id" and value:
            # 处理职位ID更新
            position = db.query(Position).filter(Position.id == value).first()
            if not position:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="指定的职位不存在"
                )
            user.position_id = value
        elif key == "department_id" and value:
            # 处理部门ID更新
            from models.organization import Organization
            organization = db.query(Organization).filter(Organization.id == value).first()
            if not organization:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="指定的组织不存在"
                )
            user.department_id = value
        elif key in ["position", "organization", "user_role"]:
            # 跳过关系字段，这些应该通过对应的ID字段更新
            continue
        else:
            # 只设置模型中存在的字段
            if hasattr(user, key):
                setattr(user, key, value)
    
    db.commit()
    db.refresh(user)
    
    return BaseResponse(
        message="用户更新成功",
        data=UserResponse.model_validate(user, from_attributes=True)
    )

# 删除用户
@router.delete("/{user_id}", response_model=BaseResponse)
async def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("user:write"))
):
    """删除用户"""
    # 处理用户ID格式 - 支持新的U前缀格式和旧格式兼容
    actual_user_id = user_id
    if user_id.startswith("USER_"):
        # 兼容旧的 "USER_xxx" 格式
        actual_user_id = user_id.replace("USER_", "")
    elif not user_id.startswith("U"):
        # 如果是纯数字，保持兼容
        actual_user_id = user_id
    
    if actual_user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="不能删除自己"
        )
    
    user = db.query(User).filter(User.id == actual_user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    db.delete(user)
    db.commit()
    
    return BaseResponse(message="删除用户成功")

# 更新用户状态
@router.put("/{user_id}/status", response_model=BaseResponse)
async def update_user_status(
    user_id: str,
    status_data: UserStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("user:write"))
):
    """更新用户状态"""

    # 处理用户ID格式 - 支持新的U前缀格式和旧格式兼容
    actual_user_id = user_id
    if user_id.startswith("USER_"):
        # 兼容旧的 "USER_xxx" 格式
        actual_user_id = user_id.replace("USER_", "")
    elif not user_id.startswith("U"):
        # 如果是纯数字，保持兼容
        actual_user_id = user_id
    
    # 安全检查：不能停用自己
    if actual_user_id == current_user.id and status_data.status == "inactive":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="不能停用自己"
        )
    
    user = db.query(User).filter(User.id == actual_user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    # 更新用户状态
    user.is_active = (status_data.status == "active")
    
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # 预加载组织信息以获取组织名称
    user = db.query(User).options(joinedload(User.organization)).filter(User.id == actual_user_id).first()
    
    return BaseResponse(
        message="用户状态更新成功",
        data=UserResponse.model_validate(user, from_attributes=True)
    )

# 获取通知设置
@router.get("/notification-settings", response_model=BaseResponse)
async def get_notification_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取用户通知设置"""
    # 从数据库获取用户的通知设置
    user_settings = current_user.get_notification_settings()
    
    # 转换为前端期望的格式
    settings = NotificationSettings(
        system=user_settings.get('system', True),
        email=user_settings.get('email', True),
        sms=user_settings.get('sms', False),
        projectUpdates=user_settings.get('projectUpdates', True),
        taskAssignments=user_settings.get('taskAssignments', True),
        taskDeadlines=user_settings.get('taskDeadlines', True),
        comments=user_settings.get('comments', True)
    )
    
    return BaseResponse(
        message="获取通知设置成功",
        data=settings
    )

# 更新通知设置
@router.put("/notification-settings", response_model=BaseResponse)
async def update_notification_settings(
    settings_update: NotificationSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """更新用户通知设置"""
    # 获取当前设置
    current_settings = current_user.get_notification_settings()
    
    # 更新设置
    update_data = settings_update.dict(exclude_unset=True)
    current_settings.update(update_data)
    
    # 保存到数据库
    current_user.set_notification_settings(current_settings)
    db.commit()
    
    # 创建更新后的设置对象
    updated_settings = NotificationSettings(
        system=current_settings.get('system', True),
        email=current_settings.get('email', True),
        sms=current_settings.get('sms', False),
        projectUpdates=current_settings.get('projectUpdates', True),
        taskAssignments=current_settings.get('taskAssignments', True),
        taskDeadlines=current_settings.get('taskDeadlines', True),
        comments=current_settings.get('comments', True)
    )
    
    return BaseResponse(
        message="通知设置更新成功",
        data=updated_settings
    )

# 获取语言设置
@router.get("/language-settings", response_model=BaseResponse)
async def get_language_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取用户语言设置"""
    # 这里可以从数据库获取用户的语言设置
    # 暂时返回默认设置
    settings = LanguageSettings(
        language="zh-CN",
        timezone="Asia/Shanghai",
        date_format="YYYY-MM-DD",
        time_format="HH:mm:ss"
    )
    
    return BaseResponse(
        message="获取语言设置成功",
        data=LanguageSettingsResponse.model_validate(settings, from_attributes=True)
    )

# 更新语言设置
@router.put("/language-settings", response_model=BaseResponse)
async def update_language_settings(
    settings_update: LanguageSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """更新用户语言设置"""
    # 这里应该更新数据库中的用户语言设置
    # 暂时返回更新后的设置
    
    update_data = settings_update.dict(exclude_unset=True)
    
    # 创建更新后的设置对象
    updated_settings = LanguageSettings(
        language=update_data.get('language', 'zh-CN'),
        timezone=update_data.get('timezone', 'Asia/Shanghai'),
        date_format=update_data.get('date_format', 'YYYY-MM-DD'),
        time_format=update_data.get('time_format', 'HH:mm:ss')
    )
    
    return BaseResponse(
        message="语言设置更新成功",
        data=LanguageSettingsResponse.model_validate(updated_settings, from_attributes=True)
    )