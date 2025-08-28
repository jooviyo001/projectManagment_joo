from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime


# 项目任务数量分布数据
class ProjectTaskDistribution(BaseModel):
    projectId: str
    permission_name: str
    taskCount: int
    status: str
    priority: str


# 项目进度分析数据
class ProjectProgressAnalysis(BaseModel):
    projectId: str
    permission_name: str
    progress: float
    totalTasks: int
    completedTasks: int
    inProgressTasks: int
    pendingTasks: int
    status: str
    start_date: Optional[str]
    end_date: Optional[str]
    due_date: Optional[str]


# 用户任务工作负载数据
class UserTaskWorkload(BaseModel):
    userId: str
    userName: str
    userEmail: str
    totalTasks: int
    completedTasks: int
    inProgressTasks: int
    pendingTasks: int
    overdueTasks: int
    workloadPercentage: float
    department_name: Optional[str]
    position: Optional[str]


# 任务状态分布数据
class TaskStatusAnalysis(BaseModel):
    status: str
    statusLabel: str
    count: int
    percentage: float
    color: str


# 任务优先级分布数据
class TaskPriorityAnalysis(BaseModel):
    priority: str
    priorityLabel: str
    count: int
    percentage: float
    color: str


# 缺陷趋势分析数据
class DefectTrendData(BaseModel):
    period: str  # 时间周期标签，如 "1月", "2月"
    periodKey: str  # 时间周期键，如 "2024-01"
    newDefects: int
    resolvedDefects: int
    totalDefects: int
    resolutionRate: float


# 缺陷状态分布数据
class DefectStatusAnalysis(BaseModel):
    status: str
    statusLabel: str
    count: int
    percentage: float
    color: str


# 缺陷严重程度分布数据
class DefectSeverityAnalysis(BaseModel):
    severity: str
    severityLabel: str
    count: int
    percentage: float
    color: str


# 项目分布数据（按状态）
class ProjectDistributionAnalysis(BaseModel):
    status: str
    statusLabel: str
    count: int
    percentage: float
    color: str


# 综合分析数据响应
class DashboardAnalyticsData(BaseModel):
    # 项目分析数据
    projectTaskDistribution: List[ProjectTaskDistribution]
    projectProgressAnalysis: List[ProjectProgressAnalysis]
    projectDistribution: List[ProjectDistributionAnalysis]
    
    # 任务分析数据
    userTaskWorkload: List[UserTaskWorkload]
    taskStatusAnalysis: List[TaskStatusAnalysis]
    taskPriorityAnalysis: List[TaskPriorityAnalysis]
    
    # 缺陷分析数据
    defectTrendData: List[DefectTrendData]
    defectStatusAnalysis: List[DefectStatusAnalysis]
    defectSeverityAnalysis: List[DefectSeverityAnalysis]
    
    # 元数据
    lastUpdated: str
    dataRange: Dict[str, Any]
    summary: Dict[str, Any]


# 分析查询参数
class AnalyticsQueryParams(BaseModel):
    dateFrom: Optional[str] = None
    dateTo: Optional[str] = None
    projectIds: Optional[List[str]] = None
    departmentIds: Optional[List[str]] = None
    userIds: Optional[List[str]] = None
    includeCompleted: bool = True
    includeCancelled: bool = False
    limit: Optional[int] = None


# 项目分析专用响应
class ProjectAnalyticsResponse(BaseModel):
    projectTaskDistribution: List[ProjectTaskDistribution]
    projectProgressAnalysis: List[ProjectProgressAnalysis]
    projectDistribution: List[ProjectDistributionAnalysis]
    summary: Dict[str, Any]
    lastUpdated: str


# 任务分析专用响应
class TaskAnalyticsResponse(BaseModel):
    userTaskWorkload: List[UserTaskWorkload]
    taskStatusAnalysis: List[TaskStatusAnalysis]
    taskPriorityAnalysis: List[TaskPriorityAnalysis]
    summary: Dict[str, Any]
    lastUpdated: str


# 缺陷分析专用响应
class DefectAnalyticsResponse(BaseModel):
    defectTrendData: List[DefectTrendData]
    defectStatusAnalysis: List[DefectStatusAnalysis]
    defectSeverityAnalysis: List[DefectSeverityAnalysis]
    summary: Dict[str, Any]
    lastUpdated: str


# 图表配置数据
class ChartConfig(BaseModel):
    chartType: str  # bar, pie, line, etc.
    title: str
    xAxisLabel: Optional[str] = None
    yAxisLabel: Optional[str] = None
    colors: List[str]
    showLegend: bool = True
    showTooltip: bool = True


# 带图表配置的分析响应
class AnalyticsWithChartConfig(BaseModel):
    data: List[Dict[str, Any]]
    chartConfig: ChartConfig
    summary: Dict[str, Any]
    lastUpdated: str