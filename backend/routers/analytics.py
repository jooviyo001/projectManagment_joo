from fastapi import APIRouter, Depends, Query, HTTPException
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_, case, desc
from collections import defaultdict

from models.database import get_db
from models.user import User
from models.project import Project
from models.task import Task
from models.defect import Defect
from models.enums import ProjectStatus, TaskStatus, TaskPriority, TaskType, DefectStatus, DefectSeverity
from utils.auth import get_current_active_user
from utils.cache_manager import async_cache, async_invalidate_cache
from schemas.base import BaseResponse
from schemas.analytics import (
    DashboardAnalyticsData, ProjectAnalyticsResponse, TaskAnalyticsResponse, DefectAnalyticsResponse,
    ProjectTaskDistribution, ProjectProgressAnalysis, ProjectDistributionAnalysis,
    UserTaskWorkload, TaskStatusAnalysis, TaskPriorityAnalysis,
    DefectTrendData, DefectStatusAnalysis, DefectSeverityAnalysis,
    AnalyticsQueryParams, AnalyticsWithChartConfig, ChartConfig
)

router = APIRouter()

# 状态和优先级的颜色映射
STATUS_COLORS = {
    'pending': '#909399',
    'in_progress': '#409EFF', 
    'completed': '#67C23A',
    'cancelled': '#909399',  # 已取消任务改为灰色，与逾期任务区分
    'done': '#67C23A',
    'active': '#409EFF',
    'planning': '#E6A23C',
    'on_hold': '#909399',
    'new': '#409EFF',
    'assigned': '#E6A23C',
    'resolved': '#67C23A',
    'verified': '#67C23A',
    'closed': '#909399',
    'reopened': '#F56C6C',
    'todo': '#909399',
    'review': '#E6A23C',
    'overdue': '#F56C6C'  # 逾期任务保持红色
}

# 任务优先级颜色映射
PRIORITY_COLORS = {
    'low': '#67C23A',
    'medium': '#E6A23C', 
    'high': '#F56C6C',
    'urgent': '#F56C6C',
    'critical': '#F56C6C'
}

# 缺陷状态颜色映射
SEVERITY_COLORS = {
    'trivial': '#67C23A',     # 轻微 - 绿色
    'minor': '#409EFF',      # 次要 - 蓝色
    'major': '#E6A23C',      # 主要 - 橙色
    'important': '#F56C6C',  # 重要 - 红色
    'critical': '#F56C6C',   # 严重 - 红色
    'urgent': '#FF4500',     # 紧急 - 深橙色
    'blocker': '#8B0000'     # 阻塞 - 深红色
}

# 状态标签映射
STATUS_LABELS = {
    'pending': '待处理',
    'in_progress': '进行中',
    'completed': '已完成', 
    'cancelled': '已取消',
    'done': '已完成',
    'active': '进行中',
    'planning': '规划中',
    'on_hold': '暂停',
    'new': '新建',
    'assigned': '已分配',
    'resolved': '已解决',
    'verified': '已验证',
    'closed': '已关闭',
    'todo': '待办',
    'review': '审核中',
    'overdue': '逾期',
    'reopened': '重新打开'
}

PRIORITY_LABELS = {
    'low': '低优先级',
    'medium': '中优先级',
    'high': '高优先级', 
    'urgent': '紧急',
    'critical': '严重'
}

SEVERITY_LABELS = {
    'trivial': '轻微',
    'minor': '次要',
    'major': '主要',
    'important': '重要',
    'critical': '严重',
    'urgent': '紧急',
    'blocker': '阻塞'
}


@router.get("/dashboard", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="analytics_comprehensive")
async def get_comprehensive_analytics(
    dateFrom: Optional[str] = Query(None, description="开始日期 (ISO格式)"),
    dateTo: Optional[str] = Query(None, description="结束日期 (ISO格式)"),
    projectIds: Optional[str] = Query(None, description="项目ID列表，逗号分隔"),
    departmentIds: Optional[str] = Query(None, description="部门ID列表，逗号分隔"),
    includeCompleted: bool = Query(True, description="是否包含已完成项目"),
    includeCancelled: bool = Query(False, description="是否包含已取消项目"),
    db: Session = Depends(get_db)
):
    """获取综合仪表盘分析数据"""
    
    try:
        # 解析查询参数
        date_filters = []
        if dateFrom:
            start_date = datetime.fromisoformat(dateFrom.replace('Z', '+00:00'))
            date_filters.append(Project.created_at >= start_date)
        if dateTo:
            end_date = datetime.fromisoformat(dateTo.replace('Z', '+00:00'))
            date_filters.append(Project.created_at <= end_date)
            
        project_id_list = projectIds.split(',') if projectIds else None
        department_id_list = departmentIds.split(',') if departmentIds else None
        
        # 获取项目分析数据
        project_analytics = await _get_project_analytics(
            db, date_filters, project_id_list, department_id_list, includeCompleted, includeCancelled
        )
        
        # 获取任务分析数据
        task_analytics = await _get_task_analytics(
            db, date_filters, project_id_list, department_id_list
        )
        
        # 获取缺陷分析数据
        defect_analytics = await _get_defect_analytics(
            db, date_filters, project_id_list, department_id_list
        )
        
        # 构建综合响应数据
        analytics_data = DashboardAnalyticsData(
            projectTaskDistribution=project_analytics['taskDistribution'],
            projectProgressAnalysis=project_analytics['progressAnalysis'],
            projectDistribution=project_analytics['distribution'],
            userTaskWorkload=task_analytics['userWorkload'],
            taskStatusAnalysis=task_analytics['statusAnalysis'],
            taskPriorityAnalysis=task_analytics['priorityAnalysis'],
            defectTrendData=defect_analytics['trendData'],
            defectStatusAnalysis=defect_analytics['statusAnalysis'],
            defectSeverityAnalysis=defect_analytics['severityAnalysis'],
            lastUpdated=datetime.now().isoformat(),
            dataRange={
                'dateFrom': dateFrom,
                'dateTo': dateTo,
                'projectCount': len(project_analytics['taskDistribution']),
                'userCount': len(task_analytics['userWorkload'])
            },
            summary={
                'totalProjects': len(project_analytics['taskDistribution']),
                'totalTasks': sum(item.taskCount for item in project_analytics['taskDistribution']),
                'totalUsers': len(task_analytics['userWorkload']),
                'totalDefects': sum(item.count for item in defect_analytics['statusAnalysis'])
            }
        )
        
        return BaseResponse(
            code="200",
            message="获取综合分析数据成功",
            data=analytics_data
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取分析数据失败: {str(e)}")


@router.get("/projects", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="analytics_projects")
async def get_project_analytics(
    dateFrom: Optional[str] = Query(None),
    dateTo: Optional[str] = Query(None),
    projectIds: Optional[str] = Query(None),
    departmentIds: Optional[str] = Query(None),
    includeCompleted: bool = Query(True),
    includeCancelled: bool = Query(False),
    db: Session = Depends(get_db)
):
    """获取项目分析数据"""
    
    try:
        date_filters = []
        if dateFrom:
            start_date = datetime.fromisoformat(dateFrom.replace('Z', '+00:00'))
            date_filters.append(Project.created_at >= start_date)
        if dateTo:
            end_date = datetime.fromisoformat(dateTo.replace('Z', '+00:00'))
            date_filters.append(Project.created_at <= end_date)
            
        project_id_list = projectIds.split(',') if projectIds else None
        department_id_list = departmentIds.split(',') if departmentIds else None
        
        analytics = await _get_project_analytics(
            db, date_filters, project_id_list, department_id_list, includeCompleted, includeCancelled
        )
        
        response_data = ProjectAnalyticsResponse(
            projectTaskDistribution=analytics['taskDistribution'],
            projectProgressAnalysis=analytics['progressAnalysis'],
            projectDistribution=analytics['distribution'],
            summary={
                'totalProjects': len(analytics['taskDistribution']),
                'totalTasks': sum(item.taskCount for item in analytics['taskDistribution']),
                'averageProgress': sum(item.progress for item in analytics['progressAnalysis']) / len(analytics['progressAnalysis']) if analytics['progressAnalysis'] else 0
            },
            lastUpdated=datetime.now().isoformat()
        )
        
        return BaseResponse(
            code="200",
            message="获取项目分析数据成功",
            data=response_data
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取项目分析数据失败: {str(e)}")


@router.get("/tasks", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="analytics_tasks")
async def get_task_analytics(
    dateFrom: Optional[str] = Query(None),
    dateTo: Optional[str] = Query(None),
    projectIds: Optional[str] = Query(None),
    departmentIds: Optional[str] = Query(None),
    limit: Optional[int] = Query(10, description="用户工作负载限制数量"),
    db: Session = Depends(get_db)
):
    """获取任务分析数据"""
    
    try:
        date_filters = []
        if dateFrom:
            start_date = datetime.fromisoformat(dateFrom.replace('Z', '+00:00'))
            date_filters.append(Task.created_at >= start_date)
        if dateTo:
            end_date = datetime.fromisoformat(dateTo.replace('Z', '+00:00'))
            date_filters.append(Task.created_at <= end_date)
            
        project_id_list = projectIds.split(',') if projectIds else None
        department_id_list = departmentIds.split(',') if departmentIds else None
        
        analytics = await _get_task_analytics(
            db, date_filters, project_id_list, department_id_list, limit
        )
        
        response_data = TaskAnalyticsResponse(
            userTaskWorkload=analytics['userWorkload'],
            taskStatusAnalysis=analytics['statusAnalysis'],
            taskPriorityAnalysis=analytics['priorityAnalysis'],
            summary={
                'totalTasks': sum(item.count for item in analytics['statusAnalysis']),
                'totalUsers': len(analytics['userWorkload']),
                'completionRate': next((item.percentage for item in analytics['statusAnalysis'] if item.status == 'completed'), 0)
            },
            lastUpdated=datetime.now().isoformat()
        )
        
        return BaseResponse(
            code="200",
            message="获取任务分析数据成功",
            data=response_data
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取任务分析数据失败: {str(e)}")


@router.get("/defects", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="analytics_defects")
async def get_defect_analytics(
    dateFrom: Optional[str] = Query(None),
    dateTo: Optional[str] = Query(None),
    projectIds: Optional[str] = Query(None),
    departmentIds: Optional[str] = Query(None),
    trendPeriods: int = Query(6, description="趋势分析周期数量（月）"),
    db: Session = Depends(get_db)
):
    """获取缺陷分析数据"""
    
    try:
        date_filters = []
        if dateFrom:
            start_date = datetime.fromisoformat(dateFrom.replace('Z', '+00:00'))
            date_filters.append(Defect.created_at >= start_date)
        if dateTo:
            end_date = datetime.fromisoformat(dateTo.replace('Z', '+00:00'))
            date_filters.append(Defect.created_at <= end_date)
            
        project_id_list = projectIds.split(',') if projectIds else None
        department_id_list = departmentIds.split(',') if departmentIds else None
        
        analytics = await _get_defect_analytics(
            db, date_filters, project_id_list, department_id_list, trendPeriods
        )
        
        response_data = DefectAnalyticsResponse(
            defectTrendData=analytics['trendData'],
            defectStatusAnalysis=analytics['statusAnalysis'],
            defectSeverityAnalysis=analytics['severityAnalysis'],
            summary={
                'totalDefects': sum(item.count for item in analytics['statusAnalysis']),
                'resolvedDefects': sum(item.count for item in analytics['statusAnalysis'] if item.status in ['resolved', 'closed']),
                'criticalDefects': sum(item.count for item in analytics['severityAnalysis'] if item.severity == 'critical'),
                'resolutionRate': sum(item.resolutionRate for item in analytics['trendData']) / len(analytics['trendData']) if analytics['trendData'] else 0
            },
            lastUpdated=datetime.now().isoformat()
        )
        
        return BaseResponse(
            code="200",
            message="获取缺陷分析数据成功",
            data=response_data
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取缺陷分析数据失败: {str(e)}")


# 内部辅助函数
async def _get_project_analytics(
    db: Session, 
    date_filters: List, 
    project_id_list: Optional[List[str]], 
    department_id_list: Optional[List[str]],
    include_completed: bool,
    include_cancelled: bool
) -> Dict[str, Any]:
    """获取项目分析数据"""
    
    # 构建项目查询
    project_query = db.query(Project)
    
    if date_filters:
        project_query = project_query.filter(and_(*date_filters))
    
    if project_id_list:
        project_query = project_query.filter(Project.id.in_(project_id_list))
        
    if department_id_list:
        project_query = project_query.filter(Project.department_id.in_(department_id_list))
    
    # 状态过滤
    status_filters = []
    if not include_completed:
        status_filters.append(Project.status != ProjectStatus.COMPLETED)
    if not include_cancelled:
        status_filters.append(Project.status != ProjectStatus.CANCELLED)
    
    if status_filters:
        project_query = project_query.filter(and_(*status_filters))
    
    projects = project_query.all()
    
    # 项目任务分布
    task_distribution = []
    progress_analysis = []
    
    # 优化：使用单个查询获取所有项目的任务统计，避免N+1查询问题
    project_ids = [p.id for p in projects]
    
    # 批量查询所有项目的任务统计
    task_stats_query = db.query(
        Task.project_id,
        func.count(Task.id).label('total_count'),
        func.sum(case((Task.status == TaskStatus.DONE, 1), else_=0)).label('completed_count'),
        func.sum(case((Task.status == TaskStatus.IN_PROGRESS, 1), else_=0)).label('in_progress_count'),
        func.sum(case((Task.status == TaskStatus.TODO, 1), else_=0)).label('pending_count')
    ).filter(Task.project_id.in_(project_ids)).group_by(Task.project_id)
    
    # 将查询结果转换为字典以便快速查找
    task_stats_dict = {}
    for stat in task_stats_query.all():
        task_stats_dict[stat.project_id] = {
            'total': stat.total_count or 0,
            'completed': stat.completed_count or 0,
            'in_progress': stat.in_progress_count or 0,
            'pending': stat.pending_count or 0
        }
    
    for project in projects:
        # 从预查询的统计数据中获取任务统计
        stats = task_stats_dict.get(project.id, {
            'total': 0, 'completed': 0, 'in_progress': 0, 'pending': 0
        })
        
        task_count = stats['total']
        completed_tasks = stats['completed']
        in_progress_tasks = stats['in_progress']
        pending_tasks = stats['pending']
        
        task_distribution.append(ProjectTaskDistribution(
            projectId=project.id,
            permission_name=project.name,
            taskCount=task_count,
            status=project.status.value if project.status else 'unknown',
            priority=project.priority.value if project.priority else 'medium'
        ))
        
        # 计算项目进度
        progress = 0.0
        if task_count > 0:
            progress = (completed_tasks / task_count) * 100
        
        progress_analysis.append(ProjectProgressAnalysis(
            projectId=project.id,
            permission_name=project.name,
            progress=round(progress, 1),
            totalTasks=task_count,
            completedTasks=completed_tasks,
            inProgressTasks=in_progress_tasks,
            pendingTasks=pending_tasks,
            status=project.status.value if project.status else 'unknown',
            start_date=project.start_date.isoformat() if project.start_date else None,
            end_date=project.end_date.isoformat() if project.end_date else None,
            due_date=project.end_date.isoformat() if project.end_date else None  # 使用end_date作为due_date
        ))
    
    # 项目状态分布
    status_counts = defaultdict(int)
    for project in projects:
        status = project.status.value if project.status else 'unknown'
        status_counts[status] += 1
    
    total_projects = len(projects)
    distribution = []
    for status, count in status_counts.items():
        percentage = (count / total_projects * 100) if total_projects > 0 else 0
        distribution.append(ProjectDistributionAnalysis(
            status=status,
            statusLabel=STATUS_LABELS.get(status, status),
            count=count,
            percentage=round(percentage, 2),
            color=STATUS_COLORS.get(status, '#909399')
        ))
    
    return {
        'taskDistribution': task_distribution,
        'progressAnalysis': progress_analysis,
        'distribution': distribution
    }


async def _get_task_analytics(
    db: Session,
    date_filters: List,
    project_id_list: Optional[List[str]],
    department_id_list: Optional[List[str]],
    limit: Optional[int] = None
) -> Dict[str, Any]:
    """获取任务分析数据"""
    
    # 构建任务查询
    task_query = db.query(Task)
    
    if date_filters:
        task_query = task_query.filter(and_(*date_filters))
    
    if project_id_list:
        task_query = task_query.filter(Task.project_id.in_(project_id_list))
    
    tasks = task_query.all()
    
    # 用户工作负载分析
    user_workload = defaultdict(lambda: {
        'totalTasks': 0,
        'completedTasks': 0,
        'inProgressTasks': 0,
        'pendingTasks': 0,
        'overdueTasks': 0,
        'user': None
    })
    
    now = datetime.now()
    
    for task in tasks:
        if task.assignee_id:
            user_data = user_workload[task.assignee_id]
            user_data['totalTasks'] += 1
            
            if not user_data['user'] and task.assignee:
                user_data['user'] = task.assignee
            
            if task.status == TaskStatus.DONE:
                user_data['completedTasks'] += 1
            elif task.status == TaskStatus.IN_PROGRESS:
                user_data['inProgressTasks'] += 1
            elif task.status == TaskStatus.TODO:
                user_data['pendingTasks'] += 1
            
            if task.due_date and task.due_date < now and task.status not in [TaskStatus.DONE, TaskStatus.CANCELLED]:
                user_data['overdueTasks'] += 1
    
    # 转换为响应格式
    workload_list = []
    for user_id, data in user_workload.items():
        if data['user']:
            workload_percentage = (data['completedTasks'] / data['totalTasks'] * 100) if data['totalTasks'] > 0 else 0
            workload_list.append(UserTaskWorkload(
                userId=user_id,
                userName=data['user'].name or data['user'].username,
                userEmail=data['user'].email,
                totalTasks=data['totalTasks'],
                completedTasks=data['completedTasks'],
                inProgressTasks=data['inProgressTasks'],
                pendingTasks=data['pendingTasks'],
                overdueTasks=data['overdueTasks'],
                workloadPercentage=round(workload_percentage, 2),
                department_name=data['user'].department_name,
                position=data['user'].position
            ))
    
    # 按任务数量排序并限制数量
    workload_list.sort(key=lambda x: x.totalTasks, reverse=True)
    if limit:
        workload_list = workload_list[:limit]
    
    # 任务状态分布
    status_counts = defaultdict(int)
    for task in tasks:
        status = task.status.value if task.status else 'unknown'
        status_counts[status] += 1
    
    total_tasks = len(tasks)
    status_analysis = []
    # 确保包含所有状态
    for status_enum in TaskStatus:
        status = status_enum.value
        count = status_counts.get(status, 0)
        percentage = (count / total_tasks * 100) if total_tasks > 0 else 0
        status_analysis.append(TaskStatusAnalysis(
            status=status,
            statusLabel=STATUS_LABELS.get(status, status),
            count=count,
            percentage=round(percentage, 2),
            color=STATUS_COLORS.get(status, '#909399')
        ))
    
    # 任务优先级分布
    priority_counts = defaultdict(int)
    for task in tasks:
        priority = task.priority.value if task.priority else 'medium'
        priority_counts[priority] += 1
    
    priority_analysis = []
    for priority, count in priority_counts.items():
        percentage = (count / total_tasks * 100) if total_tasks > 0 else 0
        priority_analysis.append(TaskPriorityAnalysis(
            priority=priority,
            priorityLabel=PRIORITY_LABELS.get(priority, priority),
            count=count,
            percentage=round(percentage, 2),
            color=PRIORITY_COLORS.get(priority, '#909399')
        ))
    
    return {
        'userWorkload': workload_list,
        'statusAnalysis': status_analysis,
        'priorityAnalysis': priority_analysis
    }


async def _get_defect_analytics(
    db: Session,
    date_filters: List,
    project_id_list: Optional[List[str]],
    department_id_list: Optional[List[str]],
    trend_periods: int = 6
) -> Dict[str, Any]:
    """获取缺陷分析数据"""
    
    # 构建基础缺陷查询
    base_defect_query = db.query(Defect)
    
    if project_id_list:
        base_defect_query = base_defect_query.filter(Defect.project_id.in_(project_id_list))
    
    # 优化：使用数据库聚合查询获取状态和严重程度分布
    status_stats = db.query(
        Defect.status,
        func.count(Defect.id).label('count')
    ).filter(
        base_defect_query.whereclause if hasattr(base_defect_query, 'whereclause') and base_defect_query.whereclause is not None else True
    ).group_by(Defect.status).all()
    
    severity_stats = db.query(
        Defect.severity,
        func.count(Defect.id).label('count')
    ).filter(
        base_defect_query.whereclause if hasattr(base_defect_query, 'whereclause') and base_defect_query.whereclause is not None else True
    ).group_by(Defect.severity).all()
    
    # 获取总缺陷数用于计算百分比
    total_defects = sum(stat.count for stat in status_stats)
    
    # 优化：缺陷趋势分析（按月）- 使用数据库查询
    current_date = datetime.now()
    trend_data = []
    
    for i in range(trend_periods - 1, -1, -1):
        period_date = current_date - timedelta(days=30 * i)
        period_start = period_date.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if i == 0:
            period_end = current_date
        else:
            next_month = period_start.replace(month=period_start.month + 1) if period_start.month < 12 else period_start.replace(year=period_start.year + 1, month=1)
            period_end = next_month - timedelta(seconds=1)
        
        period_key = period_start.strftime('%Y-%m')
        period_label = f"{period_start.month}月"
        
        # 优化：使用数据库查询统计该月的缺陷数据
        trend_query = base_defect_query
        
        new_defects = trend_query.filter(
            and_(Defect.created_at >= period_start, Defect.created_at <= period_end)
        ).count()
        
        # 统计已解决的缺陷（状态为resolved、verified或closed，且更新时间在该时间段内）
        resolved_defects = trend_query.filter(
            and_(
                Defect.status.in_([DefectStatus.RESOLVED, DefectStatus.VERIFIED, DefectStatus.CLOSED]),
                Defect.updated_at >= period_start, 
                Defect.updated_at <= period_end
            )
        ).count()
        
        total_defects_count = trend_query.filter(
            Defect.created_at <= period_end
        ).count()
        
        resolution_rate = (resolved_defects / new_defects * 100) if new_defects > 0 else 0
        
        trend_data.append(DefectTrendData(
            period=period_label,
            periodKey=period_key,
            newDefects=new_defects,
            resolvedDefects=resolved_defects,
            totalDefects=total_defects_count,
            resolutionRate=round(resolution_rate, 2)
        ))
    
    # 优化：使用预查询的聚合数据构建状态分布
    status_analysis = []
    for stat in status_stats:
        status = stat.status.value if stat.status else 'new'
        count = stat.count
        percentage = (count / total_defects * 100) if total_defects > 0 else 0
        status_analysis.append(DefectStatusAnalysis(
            status=status,
            statusLabel=STATUS_LABELS.get(status, status),
            count=count,
            percentage=round(percentage, 2),
            color=STATUS_COLORS.get(status, '#909399')
        ))
    
    # 优化：使用预查询的聚合数据构建严重程度分布
    severity_analysis = []
    for stat in severity_stats:
        severity = stat.severity.value if stat.severity else 'minor'
        count = stat.count
        percentage = (count / total_defects * 100) if total_defects > 0 else 0
        severity_analysis.append(DefectSeverityAnalysis(
            severity=severity,
            severityLabel=SEVERITY_LABELS.get(severity, severity),
            count=count,
            percentage=round(percentage, 2),
            color=SEVERITY_COLORS.get(severity, '#909399')
        ))
    
    return {
        'trendData': trend_data,
        'statusAnalysis': status_analysis,
        'severityAnalysis': severity_analysis
    }