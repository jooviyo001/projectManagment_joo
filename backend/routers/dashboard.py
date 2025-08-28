from fastapi import APIRouter, Depends, Query
from typing import List
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_
from models.database import get_db
from models.user import User
from models.project import Project
from models.task import Task
from models.defect import Defect
from models.enums import ProjectStatus, TaskStatus, TaskPriority, TaskType, DefectStatus

from utils.auth import get_current_active_user, get_current_user
# from utils.response_utils import list_response
from utils.cache_manager import async_cache, invalidate_cache
from schemas import (
    BaseResponse, DashboardStats, RecentTask, ProjectProgress, TaskStatusDistribution,
    RecentActivity, UserWorkload, ProjectTrend, TaskTrend
)

router = APIRouter()

# 仪表盘统计数据
@router.get("/stats", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="dashboard_stats")  # 缓存5分钟
async def get_dashboard_stats(
    dateFrom: str | None = Query(None, description="日期范围开始"),
    dateTo: str | None = Query(None, description="日期范围结束"),
    department_id: str | None = Query(None, description="组织ID"),
    db: Session = Depends(get_db)
    # 移除了 current_user 依赖，允许游客访问
):
    """获取仪表盘统计数据"""
    
    # 解析日期范围 - 使用更简洁的代码
    date_filter: List[datetime] = []
    
    # 处理开始日期
    if dateFrom:
        try:
            start_date = datetime.fromisoformat(dateFrom.replace('Z', '+00:00'))
            date_filter.append(Project.created_at >= start_date)
        except ValueError:
            pass
    
    # 处理结束日期
    if dateTo:
        try:
            end_date = datetime.fromisoformat(dateTo.replace('Z', '+00:00'))
            date_filter.append(Project.created_at <= end_date)
        except ValueError:
            pass
    
    # 项目统计
    project_query = db.query(Project)
    if date_filter:
        project_query = project_query.filter(and_(*date_filter))
    
    # 应用组织过滤
    if department_id:
        project_query = project_query.filter(Project.department_id == department_id)
    
    total_projects = project_query.count()
    # 活跃项目
    active_projects = project_query.filter(Project.status == ProjectStatus.ACTIVE).count()


    # 任务统计 - 使用更简洁的日期处理
    task_query = db.query(Task)
    
    # 创建日期过滤条件列表
    task_date_filter = []
    
    # 使用列表推导式和条件表达式简化日期过滤逻辑
    if dateFrom:
        try:
            start_date = datetime.fromisoformat(dateFrom.replace('Z', '+00:00'))
            task_date_filter.append(Task.created_at >= start_date)
        except ValueError:
            pass
            
    if dateTo:
        try:
            end_date = datetime.fromisoformat(dateTo.replace('Z', '+00:00'))
            task_date_filter.append(Task.created_at <= end_date)
        except ValueError:
            pass
            
    # 只有在有过滤条件时才应用过滤
    if task_date_filter:
        task_query = task_query.filter(and_(*task_date_filter))
    
    total_tasks = task_query.count()

    # 任务完成率
    completed_tasks = task_query.filter(Task.status == TaskStatus.DONE).count()
    task_completion_rate = (completed_tasks / total_tasks) * 100 if total_tasks > 0 else 0

    # 所有项目的团队成员数量 - 使用集合推导式
    all_projects = db.query(Project).all()
    team_members = {
        member.id 
        for project in all_projects 
        for member in project.members
    }
    # 活跃用户数
    active_users = db.query(User).join(User.projects).filter(
        User.projects.any(Project.status == ProjectStatus.ACTIVE)
    ).distinct().count()
    
    # 缺陷统计 - 使用更简洁的日期处理
    defect_query = db.query(Defect)
    
    # 创建日期过滤条件列表
    defect_date_filter = []
    
    # 使用更简洁的日期过滤逻辑
    if dateFrom:
        try:
            start_date = datetime.fromisoformat(dateFrom.replace('Z', '+00:00'))
            defect_date_filter.append(Defect.created_at >= start_date)
        except ValueError:
            pass
            
    if dateTo:
        try:
            end_date = datetime.fromisoformat(dateTo.replace('Z', '+00:00'))
            defect_date_filter.append(Defect.created_at <= end_date)
        except ValueError:
            pass
            
    # 只有在有过滤条件时才应用过滤
    if defect_date_filter:
        defect_query = defect_query.filter(and_(*defect_date_filter))
    
    total_defects = defect_query.count()
    
    # 逾期任务统计
    current_date = datetime.now()
    overdue_tasks = task_query.filter(
        Task.due_date < current_date,
        Task.status != TaskStatus.DONE
    ).count()
    
    # 总用户数
    total_users = db.query(User).count()
    
    # 已完成项目数
    completed_projects = project_query.filter(Project.status == ProjectStatus.COMPLETED).count()
    
    # 项目整体进度（已完成项目占比）
    project_progress = (completed_projects / total_projects) * 100 if total_projects > 0 else 0
    
    # 最近活动数（最近7天的任务和缺陷创建数）
    seven_days_ago = current_date - timedelta(days=7)
    recent_tasks = db.query(Task).filter(Task.created_at >= seven_days_ago).count()
    recent_defects = db.query(Defect).filter(Defect.created_at >= seven_days_ago).count()
    recent_activity = recent_tasks + recent_defects
    
    # 总任务数（替代个人任务数）
    my_tasks = total_tasks
    
    # 缺陷相关统计
    my_defects = total_defects
    overdue_defects = defect_query.filter(
        Defect.due_date < current_date,
        Defect.status.notin_([DefectStatus.RESOLVED, DefectStatus.CLOSED])
    ).count()
    resolved_defects = defect_query.filter(Defect.status == DefectStatus.RESOLVED).count()
    open_defects = defect_query.filter(
        Defect.status.notin_([DefectStatus.RESOLVED, DefectStatus.CLOSED, DefectStatus.CANCELLED])
    ).count()

    stats = DashboardStats(
        # 前端需要的核心字段
        totalProjects=total_projects, # 项目总数
        totalTasks=total_tasks, # 任务总数
        teamMembers=len(team_members), # 团队成员数量
        totalDefects=total_defects, # 缺陷总数
        activeProjects=active_projects, # 活跃项目
        completedTasks=completed_tasks, # 已完成任务
        taskCompletionRate=task_completion_rate, # 任务完成率
        activeUsers=active_users, # 活跃用户
        # 其他必需字段
        overdueTasks=overdue_tasks,
        totalUsers=total_users,
        projectProgress=project_progress,
        recentActivity=recent_activity,
        completedProjects=completed_projects,
        myTasks=my_tasks,
        # 缺陷相关统计
        myDefects=my_defects,
        overdueDefects=overdue_defects,
        resolvedDefects=resolved_defects,
        openDefects=open_defects
    )
    
    return BaseResponse(
        message="获取仪表盘统计数据成功",
        data=stats
    )

@router.get("/recent-tasks", response_model=BaseResponse)
@async_cache(expire=180, key_prefix="recent_tasks")  # 缓存3分钟
async def get_recent_tasks(
    limit: int = Query(5, description="限制数量，默认5"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取最近任务列表"""
    
    # 查询最近创建的任务，包含项目和分配人信息
    tasks = db.query(Task).join(Project).join(User, Task.assignee_id == User.id, isouter=True)\
        .order_by(Task.created_at.desc())\
        .limit(limit)\
        .all()
    
    # 使用列表推导式简化代码
    recent_tasks = [
        RecentTask(
            id=str(task.id),
            title=str(task.title),
            status=task.status.value,
            priority=task.priority.value,
            due_date=task.due_date.isoformat() if task.due_date else None,  # type: ignore
            permission_name=task.project.name if task.project else "未分配项目",
            assignee_name=task.assignee.name if task.assignee else "未分配"
        )
        for task in tasks
    ]
    
    return BaseResponse(
        message="获取最近任务列表成功",
        data=recent_tasks
    )


@router.get("/project-progress", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="project_progress")  # 缓存5分钟
async def get_project_progress(
    limit: int = Query(10, description="限制数量，默认10"),
    db: Session = Depends(get_db)
    # 移除了 current_user 依赖，允许游客访问
):
    """获取项目进度数据"""
    
    # 查询项目及其任务统计 - 使用更现代的布尔比较语法
    projects = db.query(Project)\
        .filter(~Project.is_archived)\
        .order_by(Project.created_at.desc())\
        .limit(limit)\
        .all()
    
    # 使用列表推导式和赋值表达式简化项目进度计算
    project_progress_list = [
        ProjectProgress(
            projectId=str(project.id),
            permission_name=str(project.name),
            progress=round(
                (completed_tasks / total_tasks * 100) if (total_tasks := db.query(Task).filter(Task.project_id == project.id).count()) > 0 
                else 0, 
                1
            ),
            totalTasks=total_tasks,
            completedTasks=(completed_tasks := db.query(Task).filter(
                and_(Task.project_id == project.id, Task.status == TaskStatus.DONE)
            ).count()),
            status=project.status.value
        )
        for project in projects
    ]
    
    return BaseResponse(
        message="获取项目进度数据成功",
        data=project_progress_list
    )

# 替换为当前用户的任务状态分布数据 - 允许游客访问
@router.get("/task-status-distribution", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="task_status_distribution")  # 缓存5分钟
async def get_task_status_distribution(
    projectId: str | None = Query(None, description="项目ID"),
    dateFrom: str | None = Query(None, description="日期范围开始"),
    dateTo: str | None = Query(None, description="日期范围结束"),
    db: Session = Depends(get_db)
    # 移除了 current_user 依赖，允许游客访问
):
    """获取任务状态分布数据"""
    
    # 构建查询条件
    query = db.query(Task.status, func.count(Task.id).label('count'))
    
    # 项目过滤
    if projectId:
        # ID格式处理函数 - 使用 Python 3.10+ 的模式匹配
        def extract_id(id_str):
            """提取ID的数字部分，兼容多种格式"""
            if not id_str:
                return None
                
            # 使用模式匹配处理不同格式的ID
            match id_str:
                case str(s) if s.isdigit():
                    return int(s)
                case str(s) if s.startswith('P') and s[1:].isdigit():
                    return int(s[1:])
                case _:
                    return None
        
        extracted_project_id = extract_id(projectId)
        if extracted_project_id:
            query = query.filter(Task.project_id == extracted_project_id)
    
    # 日期过滤
    if dateFrom:
        try:
            start_date = datetime.fromisoformat(dateFrom.replace('Z', '+00:00'))
            query = query.filter(Task.created_at >= start_date)
        except ValueError:
            pass
    
    if dateTo:
        try:
            end_date = datetime.fromisoformat(dateTo.replace('Z', '+00:00'))
            query = query.filter(Task.created_at <= end_date)
        except ValueError:
            pass
    
    # 按状态分组统计
    status_counts = query.group_by(Task.status).all()
    
    # 计算总数
    total_count = sum(count for _, count in status_counts)
    
    # 将查询结果转换为字典
    status_dict = {status.value: count for status, count in status_counts}
    
    # 构建结果，确保包含所有状态 - 使用列表推导式
    distribution = [
        TaskStatusDistribution(
            status=status.value,
            count=(count := status_dict.get(status.value, 0)),
            percentage=round((count / total_count * 100) if total_count > 0 else 0, 1)
        )
        for status in TaskStatus
    ]
    
    return BaseResponse(
        message="获取任务状态分布数据成功",
        data=distribution
    )

# 替换为当前用户的最近活动记录
@router.get("/recent-activities", response_model=BaseResponse)
@async_cache(expire=180, key_prefix="recent_activities")  # 缓存3分钟
async def get_recent_activities(
    limit: int = Query(20, description="限制数量，默认20"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取最近活动记录"""
    
    # 查询最近的任务活动（创建、更新等）
    recent_tasks = db.query(Task).join(Project).join(User, Task.assignee_id == User.id, isouter=True)\
        .order_by(Task.updated_at.desc())\
        .limit(limit)\
        .all()
    
    # 使用列表推导式简化活动记录创建
    activities = [
        RecentActivity(
            id=str(task.id),
            type="task",
            action=(action := ("created" if (task.created_at and task.updated_at and task.created_at == task.updated_at) else "updated")),
            description=f"{'创建' if action == 'created' else '更新'}了任务: {task.title or '无标题任务'}",
            userId=str(task.assignee_id) if task.assignee_id else str(current_user.id),
            userName=str(task.assignee.name) if task.assignee else str(current_user.name),
            targetId=str(task.id),
            targetName=str(task.title),
            created_at=task.updated_at.isoformat()
        )
        for task in recent_tasks
    ]
    
    return BaseResponse(
        message="获取最近活动记录成功",
        data=activities
    )

# 替换为当前用户的用户工作负载数据
@router.get("/user-workload", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="user_workload")  # 缓存5分钟
async def get_user_workload(
    department_id: str | None = Query(None, description="部门ID"),
    limit: int | None = Query(10, description="限制数量，默认10"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取用户工作负载数据"""
    
    # 构建用户查询 - 使用更现代的布尔比较语法
    query = db.query(User).filter(User.is_active)
    
    # 部门过滤（如果有部门字段的话）
    if department_id:
        # ID格式处理函数
        # 假设User模型有organization_id字段，如果没有可以去掉这个过滤
        query = query.filter(User.department_id == department_id)
            # pass
    
    if limit:
        query = query.limit(limit)
    
    users = query.all()
    
    # 使用列表推导式和函数式编程简化用户工作负载计算
    user_workloads = [
        UserWorkload(
            userId=str(user.id),
            userName=str(user.name),
            totalTasks=(total_tasks := db.query(Task).filter(Task.assignee_id == user.id).count()),
            completedTasks=(completed_tasks := db.query(Task).filter(
                and_(Task.assignee_id == user.id, Task.status == TaskStatus.DONE)
            ).count()),
            inProgressTasks=db.query(Task).filter(
                and_(Task.assignee_id == user.id, Task.status == TaskStatus.IN_PROGRESS)
            ).count(),
            overdueTasks=db.query(Task).filter(
                and_(
                    Task.assignee_id == user.id,
                    Task.due_date.isnot(None),
                    Task.due_date < datetime.now(),
                    Task.status != TaskStatus.DONE
                )
            ).count(),
            workloadPercentage=round((completed_tasks / total_tasks * 100) if total_tasks > 0 else 0, 1)
        )
        for user in users
    ]
    
    return BaseResponse(
        message="获取用户工作负载数据成功",
        data=user_workloads
    )

@router.get("/project-trends", response_model=BaseResponse)
@async_cache(expire=600, key_prefix="project_trends")  # 缓存10分钟
async def get_project_trends(
    period: str = Query("month", description="时间周期 (week|month|quarter|year)"),
    department_id: str | None = Query(None, description="部门ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取项目统计趋势数据"""
    
    # 根据周期计算时间范围 - 使用 Python 3.10+ 的模式匹配
    now = datetime.now()
    
    # 使用模式匹配选择周期参数
    match period:
        case "week":
            periods, delta = 12, timedelta(weeks=1)  # 12周
        case "month":
            periods, delta = 12, timedelta(days=30)  # 12个月
        case "quarter":
            periods, delta = 8, timedelta(days=90)   # 8个季度
        case "year":
            periods, delta = 5, timedelta(days=365)  # 5年
        case _:
            periods, delta = 12, timedelta(days=30)  # 默认为月
    
    # 构建基础查询
    base_query = db.query(Project)
    if department_id:
        base_query = base_query.filter(Project.department_id == department_id)
    
    # 计算趋势数据
    trends = []
    for i in range(periods):
        end_date = now - (delta * i)
        start_date = end_date - delta
        
        # 查询该时间段的项目数据
        period_query = base_query.filter(
            Project.created_at.between(start_date, end_date)
        )
        
        total_projects = period_query.count()
        completed_projects = period_query.filter(
            Project.status == ProjectStatus.COMPLETED
        ).count()
        active_projects = period_query.filter(
            Project.status == ProjectStatus.ACTIVE
        ).count()
        
        # 格式化日期
        if period == "week":
            date_str = start_date.strftime("%Y-W%U")
        elif period == "month":
            date_str = start_date.strftime("%Y-%m")
        elif period == "quarter":
            quarter = (start_date.month - 1) // 3 + 1
            date_str = f"{start_date.year}-Q{quarter}"
        else:  # year
            date_str = start_date.strftime("%Y")
        
        trends.append(ProjectTrend(
            period=period,
            totalProjects=total_projects,
            completedProjects=completed_projects,
            activeProjects=active_projects,
            date=date_str
        ))
    
    # 按日期排序（最新的在前）
    trends.reverse()
    
    return BaseResponse(
        message="获取项目统计趋势数据成功",
        data=trends
    )