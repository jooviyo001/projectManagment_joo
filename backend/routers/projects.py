from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, and_
from typing import Optional
import json

from utils.response_utils import list_response
from models.database import get_db
from models.project import Project, project_members
from models.user import User
from models.organization import Organization
from models.task import Task
from models.enums import ProjectStatus, UserRole
from schemas.base import BaseResponse
from schemas.project import (
    ProjectCreate, ProjectUpdate, ProjectResponse
)
from schemas.user import UserResponse
from utils.auth import (require_permission)
from utils.cache_manager import async_invalidate_cache, async_cache

router = APIRouter()

# 项目列表
@router.get("/list", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="project_list")
async def get_projects(
    keyword: Optional[str] = Query(None, description="关键词搜索"),
    status: Optional[str] = Query(None, description="项目状态"),
    department_id: Optional[str] = Query(None, description="组织ID"),
    creator_id: Optional[str] = Query(None, description="创建者ID"),
    limit: int = Query(100, ge=1, le=1000, description="限制数量"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:read"))
):
    """获取项目列表 - 简化版，只返回项目ID和名称"""
    
    query = db.query(Project.id, Project.name).filter(Project.is_archived == False)
    
    # 检查权限：只有管理员或项目创建者可以查看
    user_is_admin = current_user.role == "admin"
    if not user_is_admin:
        query = query.filter(Project.creator_id == current_user.id)
    
    # 关键词搜索
    if keyword:
        query = query.filter(Project.name.contains(keyword))
    
    # 状态过滤
    if status:
        query = query.filter(Project.status == status)
    
    # 组织过滤
    if department_id:
        query = query.filter(Project.department_id == department_id)
    
    # 创建者过滤
    if creator_id:
        query = query.filter(Project.creator_id == creator_id)
    
    # 限制数量
    projects = query.limit(limit).all()
    
    # 构建简化的响应数据，只包含ID和名称
    project_responses = [{"id": str(project.id), "name": project.name} for project in projects]
    
    return BaseResponse(
        message="获取项目列表成功",
        data=project_responses
    )

@router.get("/page", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="project_page")
async def get_projects_page(
    page: int = Query(1, ge=1, description="页码"),
    size: int = Query(10, ge=1, le=100, description="每页数量"),
    keyword: Optional[str] = Query(None, description="关键词搜索"),
    status: Optional[str] = Query(None, description="项目状态"),
    department_id: Optional[str] = Query(None, description="组织ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:read"))
):
    """获取项目分页数据"""
    from utils.response_utils import paginate_query
    
    query = db.query(Project).filter(Project.is_archived == False)
    
    # 权限：管理员和超级管理员可查看全部，否则仅限自己创建
    user_is_admin = current_user.role in [UserRole.SUPER_ADMIN, UserRole.ADMIN]
    if not user_is_admin:
        query = query.filter(Project.creator_id == current_user.id)
    
    # 关键词搜索
    if keyword:
        query = query.filter(
            or_(
                Project.name.contains(keyword),
                Project.description.contains(keyword)
            )
        )
    
    # 状态过滤（兼容 all 与大小写）
    if status and status.lower() != "all":
        try:
            status_enum = ProjectStatus(status.lower())
            query = query.filter(Project.status == status_enum)
        except ValueError:
            raise HTTPException(
                status_code=400,  # HTTP_400_BAD_REQUEST
                detail=f"无效的项目状态: {status}"
            )
    
    # 组织过滤
    if department_id:
        query = query.filter(Project.department_id == department_id)
    
    # 预加载关联数据
    query = query.options(
        joinedload(Project.manager),
        joinedload(Project.organization)
    )
    
    # 分页
    total, projects = paginate_query(query, page, size)
    
    # 构建响应数据，手动设置关联字段
    project_responses = []
    for project in projects:
        project_response = ProjectResponse.from_orm(project)
        project_response.manager_name = project.manager.name if project.manager else None
        project_response.department_name= project.organization.name if project.organization else None
        project_responses.append(project_response)
    
    return list_response(
        records=project_responses,
        total=total,
        page=page,
        size=size,
        message="获取项目分页数据成功"
    )

# 我的项目
@router.get("/my", response_model=BaseResponse)
@async_cache(expire=180, key_prefix="my_projects")
async def get_my_projects(
    status: Optional[str] = Query(None, description="项目状态"),
    role: Optional[str] = Query(None, description="在项目中的角色"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:read"))
):
    """获取当前用户参与的项目"""
    from backend.utils.response_utils import list_response
    
    query = db.query(Project).filter(
        and_(
            Project.is_archived == False,
            or_(
                Project.creator_id == current_user.id,
                Project.members.any(User.id == current_user.id)
            )
        )
    )
    
    # 状态过滤
    if status:
        query = query.filter(Project.status == status)
    
    # 角色过滤
    if role:
        # 通过项目成员关联表过滤特定角色
        query = query.join(project_members).filter(
            and_(
                project_members.c.user_id == current_user.id,
                project_members.c.role == role
            )
        )
    
    # 预加载关联数据
    query = query.options(
        joinedload(Project.manager),
        joinedload(Project.organization)
    )
    
    projects = query.all()
    
    # 构建响应数据，手动设置关联字段
    project_responses = []
    for project in projects:
        project_response = ProjectResponse.from_orm(project)
        project_response.manager_name = project.manager.name if project.manager else None
        project_response.department_name= project.organization.name if project.organization else None
        project_responses.append(project_response)
    
    return list_response(
        records=project_responses,
        message="获取我的项目成功"
    )

# 项目详情
@router.get("/{project_id}", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="project_detail")
async def get_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:read"))
):
    """获取项目详情"""
    query = db.query(Project).filter(Project.id == project_id)

    # 检查权限：只有管理员或项目创建者可以查看
    user_is_admin = current_user.role == "admin"
    if not user_is_admin:
        query = query.filter(Project.creator_id == current_user.id)
    project = query.first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    # 项目详情
    project_response_data = ProjectResponse.model_validate(project, from_attributes=True)
    # 项目成员 - 转换为UserResponse对象
    project_response_data.members = [
        UserResponse(
            id=str(member.id),
            name=str(member.name) if member.name else "",
            role=member.role
        )
        for member in project.members
    ]
    # 项目任务 - 只返回最新的前5条
    latest_tasks = db.query(Task).filter(Task.project_id == project_id).order_by(Task.created_at.desc()).limit(5).all()
    
    # 创建适当的任务响应对象
    from backend.schemas.task import TaskListResponse
    task_responses = []
    for task in latest_tasks:
        task_id = str(task.id) if task.id else ""
        task_title = str(task.title) if task.title else ""
        task_status = task.status
        task_created_at = task.created_at
        task_updated_at = task.updated_at
        assignee_name = str(task.assignee.name) if task.assignee and task.assignee.name else None
        
        task_response = TaskListResponse(
            id=task_id,
            title=task_title,
            status=task_status,
            created_at=task_created_at,
            updated_at=task_updated_at,
            assignee_name=assignee_name
        )
        task_responses.append(task_response)
    
    project_response_data.tasks = task_responses
    
    # 项目组织
    project_response_data.department_name = str(project.organization.name) if project.organization and project.organization.name else ""
    # 项目组织ID
    project_response_data.department_id = str(project.department_id) if project.department_id else None
    # 项目负责人
    project_response_data.manager_name = str(project.manager.name) if project.manager and project.manager.name else ""
    # 项目创建时间
    project_response_data.created_at = project.created_at
    # 项目更新时间
    project_response_data.updated_at = project.updated_at
    # 项目负责人ID
    project_response_data.manager_id = str(project.manager_id) if project.manager_id else None
    # 项目预算
    project_response_data.budget = float(project.budget) if project.budget is not None else None
    # 项目标签 - 从JSON字符串解析为数组
    try:
        tags_str = str(project.tags) if project.tags else None
        project_response_data.tags = json.loads(tags_str) if tags_str else []
    except (json.JSONDecodeError, TypeError):
        project_response_data.tags = []

    return BaseResponse(
        message="获取项目详情成功",
        data=project_response_data
    )

@router.get("/{project_id}/members", response_model=BaseResponse)
async def get_project_members(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:read"))
):
    """获取项目成员列表"""
    query = db.query(Project).filter(Project.id == project_id)
    # 检查权限：只有管理员或项目创建者可以查看
    user_is_admin = current_user.role == "admin"
    if not user_is_admin:
        query = query.filter(Project.creator_id == current_user.id)
    # 检查项目是否存在
    project = query.first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    
    return BaseResponse(
        message="获取项目成员列表成功",
        data=[{"name": member.name, "role": member.role, "id": member.id} for member in project.members]
    )

# 创建项目
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.post("/create", response_model=BaseResponse)
async def create_project(
    project_data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:write"))
):
    """创建项目"""
    # 检查项目名是否已存在
    if db.query(Project).filter(Project.name == project_data.name).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="项目名已存在"
        )
    
    # 检查组织是否存在
    if project_data.department_id:
        organization = db.query(Organization).filter(
            Organization.id == project_data.department_id
        ).first()
        if not organization:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="组织不存在"
            )
    
    # 检查项目经理是否存在
    if project_data.manager_id:
        manager = db.query(User).filter(User.id == project_data.manager_id).first()
        if not manager:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="指定的项目经理不存在"
            )
        
        # 检查项目经理选择权限：只有SUPER_ADMIN、ADMIN和MANAGER可以选择项目负责人
        if current_user.role not in ["super_admin", "admin", "manager"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="只有超级管理员、管理员和团队管理者可以选择项目负责人"
            )
    
    # 检查成员是否存在
    members_to_add = []
    if project_data.member_ids:
        for member_id in project_data.member_ids:
            member = db.query(User).filter(User.id == member_id).first()
            if not member:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"用户ID {member_id} 不存在"
                )
            members_to_add.append(member)
    
    # 创建新项目
    db_project = Project(
        name=project_data.name,
        description=project_data.description,
        status=project_data.status,
        priority=project_data.priority,
        start_date=project_data.start_date,
        end_date=project_data.end_date,
        creator_id=current_user.id,
        manager_id=project_data.manager_id,
        department_id=project_data.department_id,
        budget=project_data.budget,
        tags=json.dumps(project_data.tags) if project_data.tags else None
    )
    
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    
    # 将创建者添加为项目成员（如果不在成员列表中）
    if current_user not in members_to_add:
        db_project.members.append(current_user)
    
    # 添加指定的项目成员
    for member in members_to_add:
        if member not in db_project.members:
            db_project.members.append(member)
    
    # 如果指定了项目经理且经理不在成员列表中，也添加为成员
    if project_data.manager_id:
        manager = db.query(User).filter(User.id == project_data.manager_id).first()
        if manager and manager not in db_project.members:
            db_project.members.append(manager)
    
    db.commit()
    db.refresh(db_project)

    # 填充 ProjectResponse 的 members 字段
    project_response_data = ProjectResponse.from_orm(db_project)
    project_response_data.members = [UserResponse.from_orm(member) for member in db_project.members]
    
    return BaseResponse(
        message="创建项目成功",
        data=project_response_data
    )

# 更新项目
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.put("/{project_id}/update", response_model=BaseResponse)
async def update_project(
    project_id: str,
    project_data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:write"))
):
    """更新项目信息"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    
    # 检查项目名是否已被其他项目使用
    if project_data.name and project_data.name != project.name:
        existing_project = db.query(Project).filter(
            and_(Project.name == project_data.name, Project.id != project_id)
        ).first()
        if existing_project:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="项目名已存在"
            )
    
    # 更新项目信息
    update_data = project_data.dict(exclude_unset=True)
    
    # 处理 tags 字段 - 转换为JSON字符串
    if 'tags' in update_data:
        if update_data['tags'] is not None:
            # 使用 setattr 来设置属性，避免类型兼容性问题
            setattr(project, "tags", json.dumps(update_data['tags']))
        else:
            # 使用 setattr 来设置属性，避免类型兼容性问题
            setattr(project, "tags", None)
        del update_data['tags']
    
    # 处理 manager_id 更新
    if 'manager_id' in update_data:
        # 检查项目经理选择权限：只有SUPER_ADMIN、ADMIN和MANAGER可以选择项目负责人
        if current_user.role not in ["super_admin", "admin", "manager"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="只有超级管理员、管理员和团队管理者可以选择项目负责人"
            )
        
        if update_data['manager_id']:
            manager = db.query(User).filter(User.id == update_data['manager_id']).first()
            if not manager:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="指定的项目经理不存在"
                )
            # 使用 setattr 来设置属性，避免类型兼容性问题
            setattr(project, "manager_id", update_data['manager_id'])
        else:
            # 使用 setattr 来设置属性，避免类型兼容性问题
            setattr(project, "manager_id", None)
        del update_data['manager_id'] # 避免重复设置

    # 处理 member_ids 更新
    if 'member_ids' in update_data:
        # 清空现有成员
        project.members.clear()
        members_to_add = []
        if update_data['member_ids']:
            for member_id in update_data['member_ids']:
                member = db.query(User).filter(User.id == member_id).first()
                if not member:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail=f"用户ID {member_id} 不存在"
                    )
                members_to_add.append(member)
        
        # 添加指定的项目成员
        for member in members_to_add:
            if member not in project.members:
                project.members.append(member)
        
        del update_data['member_ids'] # 避免重复设置

    # 更新其他字段
    for field, value in update_data.items():
        setattr(project, field, value)

    # 确保当前用户和项目经理（如果存在）是成员
    if current_user not in project.members:
        project.members.append(current_user)
    
    if project.manager_id:
        manager = db.query(User).filter(User.id == project.manager_id).first()
        if manager and manager not in project.members:
            project.members.append(manager)

    db.commit()
    db.refresh(project)
    
    # 填充 ProjectResponse 的 members 字段
    project_response_data = ProjectResponse.from_orm(project)
    # 填充 ProjectResponse 的 creator 字段
    if project.creator:
        project_response_data.creator = UserResponse.from_orm(project.creator)
    # 填充 ProjectResponse 的 members 字段
    project_response_data.members = [UserResponse.from_orm(member) for member in project.members]

    return BaseResponse(
        message="更新项目信息成功",
        data=project_response_data
    )

# 删除项目
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.delete("/{project_id}/delete", response_model=BaseResponse)
async def delete_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:write"))
):
    """删除项目"""
    query = db.query(Project).filter(Project.id == project_id)
    # 检查权限：只有管理员或项目创建者可以删除
    user_is_admin = current_user.role == "admin"
    if not user_is_admin:
        query = query.filter(Project.creator_id == current_user.id)
    # 检查项目是否存在
    project = query.first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    
    db.delete(project)
    db.commit()
    
    return BaseResponse(message="删除项目成功")

# 归档项目
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.put("/{project_id}/archive", response_model=BaseResponse)
async def archive_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:write"))
):
    """归档项目"""
    query = db.query(Project).filter(Project.id == project_id)
    # 检查权限：只有管理员或项目创建者可以归档
    user_is_admin = current_user.role == "admin"
    if not user_is_admin:
        query = query.filter(Project.creator_id == current_user.id)
    # 检查项目是否存在
    project = query.first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    
    # 使用 setattr 来设置属性，避免类型兼容性问题
    setattr(project, "is_archived", True)
    db.commit()
    
    return BaseResponse(message="归档项目成功")

# 恢复项目
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.put("/{project_id}/restore", response_model=BaseResponse)
async def restore_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:write"))
):
    """恢复已归档的项目"""
    query = db.query(Project).filter(Project.id == project_id)
    # 检查权限：只有管理员或项目创建者可以恢复
    user_is_admin = current_user.role == "admin"
    if not user_is_admin:
        query = query.filter(Project.creator_id == current_user.id)
    # 检查项目是否存在
    project = query.first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    
    # 使用 setattr 来设置属性，避免类型兼容性问题
    setattr(project, "is_archived", False)
    db.commit()
    
    return BaseResponse(message="恢复项目成功")

# 项目添加成员
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.post("/{project_id}/members/{user_id}", response_model=BaseResponse)
async def add_project_member(
    project_id: str,
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:write"))
):
    """添加项目成员"""
    query = db.query(Project).filter(Project.id == project_id)
    # 检查权限：只有管理员或项目创建者可以添加成员
    user_is_admin = current_user.role == "admin"
    if not user_is_admin:
        query = query.filter(Project.creator_id == current_user.id)
    # 检查项目是否存在
    project = query.first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    # 检查用户是否已是项目成员
    if user in project.members:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="用户已是项目成员"
        )
    
    project.members.append(user)
    db.commit()
    
    return BaseResponse(message="添加项目成员成功")

# 项目移除成员
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.delete("/{project_id}/members/{user_id}", response_model=BaseResponse)
async def remove_project_member(
    project_id: str,
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("project:write"))
):
    """移除项目成员"""
    query = db.query(Project).filter(Project.id == project_id)
    # 检查权限：只有管理员或项目创建者可以移除成员
    user_is_admin = current_user.role == "admin"
    if not user_is_admin:
        query = query.filter(Project.creator_id == current_user.id)
    # 检查项目是否存在
    project = query.first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    # 检查用户是否是项目成员
    if user not in project.members:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不是项目成员"
        )
    # 检查用户是否是项目创建者
    if user == project.creator:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="不能移除项目创建者"
        )
    # 移除用户
    project.members.remove(user)
    db.commit()
    return BaseResponse(message="移除项目成员成功")
