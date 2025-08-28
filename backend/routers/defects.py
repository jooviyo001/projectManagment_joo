from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional

from models.database import get_db
from models.user import User
from models.enums import DefectStatus
from schemas.base import BaseResponse
from schemas.defect import (
    DefectResponse, DefectCreate, DefectUpdate, DefectPageQuery,
    DefectStatusHistory as DefectStatusHistorySchema, DefectAssign,
    DefectBatchAssign, DefectBatchDelete
)
from services.defect_service import DefectService
from utils.auth import require_permission
from utils.cache_manager import async_invalidate_cache, async_cache
from utils.response_utils import list_response, paginate_query, standard_response

router = APIRouter()

# 依赖注入：获取缺陷服务实例
def get_defect_service(db: Session = Depends(get_db)) -> DefectService:
    """获取缺陷服务实例"""
    return DefectService(db)

# 获取个人相关缺陷列表，不分页
@router.get("/list", response_model=BaseResponse)
async def get_my_defects(
    limit: int = Query(10, ge=1, le=100, description="返回数量限制"),
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:read"))
):
    """获取当前用户相关的缺陷列表"""
    defects = defect_service.get_my_defects(current_user, limit)
    
    return standard_response(
        data=[DefectResponse.model_validate(defect, from_attributes=True) for defect in defects],
        message="获取个人缺陷列表成功"
    )

# 新增看板
@router.get("/page", response_model=BaseResponse)
async def get_defects_page(
    query: DefectPageQuery = Depends(),
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:read"))
):
    """获取缺陷分页数据
    
    该接口专门用于查询缺陷表（Defect），支持多种筛选条件：
    - 关键词搜索（标题和描述）
    - 状态筛选
    - 组织、项目、执行人、报告人筛选
    - 优先级筛选
    - 类型和严重程度筛选
    - 日期范围筛选
    """ 
    # 使用服务层获取分页数据
    total, defects = defect_service.get_defects_page(query, current_user)

    return list_response(
        records=[DefectResponse.model_validate(defect, from_attributes=True) for defect in defects],
        total=total,
        page=query.page,
        size=query.size,
        message="获取缺陷列表成功"
    )

# 新增缺陷
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.post("/create", response_model=BaseResponse)
async def create_defect(
    defect: DefectCreate,
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:write"))
):
    """创建新的缺陷"""
    # 使用服务层创建缺陷
    created_defect = defect_service.create_defect(defect, current_user)
    
    # 重新查询缺陷以包含关联对象
    defect_with_relations = defect_service.get_defect_with_relations(created_defect.id)
    
    return standard_response(
        data=DefectResponse.model_validate(defect_with_relations, from_attributes=True),
        message="缺陷创建成功"
    )

# 缺陷统计接口 - 允许游客访问
@router.get("/statistics", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="defect_statistics")  # 缓存5分钟
async def get_defects_statistics(
    project_id: Optional[str] = Query(None, description="项目ID"),
    assignee_id: Optional[str] = Query(None, description="分配人ID"),
    dateRange: Optional[List[str]] = Query(None, description="日期范围"),
    defect_service: DefectService = Depends(get_defect_service)
    # 移除了 current_user 依赖，允许游客访问
):
    """
    获取简化的缺陷统计信息，匹配前端期望的数据结构
    包括：总数、未关闭数、已解决数、逾期数等
    
    允许游客访问
    """
    # 使用服务层获取简化的统计信息
    statistics = defect_service.get_defect_statistics_simple(
        project_id=project_id,
        assignee_id=assignee_id,
        current_user=None  # 游客访问时传入None
    )
    
    return standard_response(
        data=statistics,
        message="缺陷统计数据获取成功"
    )


# 缺陷趋势分析接口
@router.get("/trends", response_model=BaseResponse)
@async_cache(expire=300, key_prefix="defect_trends")  # 缓存5分钟
async def get_defect_trends(
    start_date: str = Query(..., description="开始日期 YYYY-MM-DD"),
    end_date: str = Query(..., description="结束日期 YYYY-MM-DD"),
    project_id: Optional[str] = Query(None, description="项目ID"),
    granularity: str = Query("day", description="时间粒度: day/week/month"),
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:read"))
):
    """
    获取缺陷趋势分析数据
    
    返回指定时间范围内的缺陷趋势数据，包括：
    - 新增缺陷数量
    - 解决缺陷数量
    - 关闭缺陷数量
    - 累计未解决缺陷数量
    """
    try:
        # 验证日期格式
        from datetime import datetime
        start_dt = datetime.strptime(start_date, "%Y-%m-%d")
        end_dt = datetime.strptime(end_date, "%Y-%m-%d")
        
        if start_dt > end_dt:
            raise HTTPException(status_code=400, detail="开始日期不能晚于结束日期")
        
        # 使用服务层获取趋势数据
        trends = defect_service.get_defect_trends(
            start_date=start_date,
            end_date=end_date,
            project_id=project_id,
            granularity=granularity,
            current_user=current_user
        )
        
        return standard_response(
            data=trends,
            message="缺陷趋势数据获取成功"
        )
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail="日期格式错误，请使用 YYYY-MM-DD 格式")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取趋势数据失败: {str(e)}")


# ==================== 基础CRUD接口 ====================

# 获取缺陷详情
@router.get("/{defect_id}", response_model=BaseResponse)
async def get_defect_detail(
    defect_id: str,
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:read"))
):
    """获取缺陷详情"""
    defect = defect_service.get_defect_with_relations(defect_id)
    
    if not defect:
        raise HTTPException(status_code=404, detail="缺陷不存在")
    
    # 权限检查
    if not defect_service.check_defect_permission(defect, current_user, "read"):
        raise HTTPException(status_code=403, detail="无权限查看此缺陷")
    
    return standard_response(
        data=DefectResponse.model_validate(defect, from_attributes=True),
        message="获取缺陷详情成功"
    )


# 更新缺陷
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.put("/update/{defect_id}", response_model=BaseResponse)
async def update_defect(
    defect_id: str,
    defect_update: DefectUpdate,
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:write"))
):
    """更新缺陷信息"""
    updated_defect = defect_service.update_defect(defect_id, defect_update, current_user)
    
    # 重新查询缺陷以包含关联对象
    defect_with_relations = defect_service.get_defect_with_relations(defect_id)
    
    return standard_response(
        data=DefectResponse.model_validate(defect_with_relations, from_attributes=True),
        message="缺陷更新成功"
    )


# 删除缺陷
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.delete("/{defect_id}", response_model=BaseResponse)
async def delete_defect(
    defect_id: str,
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:write"))
):
    """删除缺陷（软删除）"""
    defect_service.delete_defect(defect_id, current_user)
    
    return standard_response(
        data={"id": defect_id, "deleted": True},
        message="缺陷删除成功"
    )


# ==================== 状态管理和工作流接口 ====================

# 变更缺陷状态
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.put("/{defect_id}/status", response_model=BaseResponse)
async def change_defect_status(
    defect_id: str,
    new_status: DefectStatus,
    comment: Optional[str] = None,
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:write"))
):
    """变更缺陷状态"""
    # 使用服务层变更状态
    defect_service.change_defect_status(defect_id, new_status, current_user, comment)
    
    # 重新查询缺陷以包含关联对象
    updated_defect = defect_service.get_defect_with_relations(defect_id)
    
    return standard_response(
        data=DefectResponse.model_validate(updated_defect, from_attributes=True),
        message=f"缺陷状态已变更为 {new_status.value}"
    )


# 获取缺陷状态历史
@router.get("/{defect_id}/history", response_model=BaseResponse)
async def get_defect_status_history(
    defect_id: str,
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:read"))
):
    """获取缺陷状态变更历史"""
    # 使用服务层获取状态历史
    history_records = defect_service.get_defect_status_history(defect_id, current_user)
    
    return standard_response(
        data=[DefectStatusHistorySchema.model_validate(record, from_attributes=True) for record in history_records],
        message="获取缺陷状态历史成功"
    )


# 分配缺陷
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.put("/{defect_id}/assign", response_model=BaseResponse)
async def assign_defect(
    defect_id: str,
    assign_data: DefectAssign,
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:assign"))
):
    """分配缺陷给执行人"""
    # 使用服务层分配缺陷
    defect_service.assign_defect(defect_id, assign_data, current_user)
    
    # 重新查询缺陷以包含关联对象
    updated_defect = defect_service.get_defect_with_relations(defect_id)
    
    return standard_response(
        data=DefectResponse.model_validate(updated_defect, from_attributes=True),
        message="缺陷分配成功"
    )


# ==================== 用户相关接口 ====================

# 获取指定用户的缺陷列表
@router.get("/user/{user_id}", response_model=BaseResponse)
async def get_user_defects(
    user_id: str,
    role: Optional[str] = Query(None, description="用户角色：assignee(执行人) 或 reporter(报告人)"),
    status: Optional[List[str]] = Query(None, description="状态筛选"),
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:read"))
):
    """获取指定用户相关的缺陷列表
    
    根据用户ID和角色参数获取用户相关的缺陷：
    - role=assignee: 获取用户作为执行人的缺陷
    - role=reporter: 获取用户作为报告人的缺陷
    - 不指定role: 获取用户作为执行人或报告人的所有缺陷
    """
    defects = defect_service.get_user_defects(user_id, role, status, current_user)
    
    return standard_response(
        data=[DefectResponse.model_validate(defect, from_attributes=True) for defect in defects],
        message="获取用户缺陷列表成功"
    )


# ==================== 批量操作接口 ====================

# 批量指派缺陷责任人
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.put("/batch/assign", response_model=BaseResponse)
async def batch_assign_defects(
    batch_data: DefectBatchAssign,
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:assign"))
):
    """批量指派缺陷责任人
    
    支持批量分配缺陷给指定执行人，或批量取消分配。
    最多支持100个缺陷的批量操作。
    
    权限要求：
    - 需要 defect:assign 权限
    - 只能操作有写入权限的缺陷
    
    操作规则：
    - 如果assignee_id为空，表示取消分配
    - 新建状态的缺陷分配后会自动变更为已分配状态
    - 会记录操作历史和状态变更历史
    """
    # 使用服务层进行批量分配
    result = defect_service.batch_assign_defects(
        defect_ids=batch_data.defect_ids,
        assignee_id=batch_data.assignee_id,
        current_user=current_user,
        comment=batch_data.comment
    )
    
    # 根据操作结果确定响应消息
    if result.success_count == result.total_count:
        message = f"批量分配成功，共处理 {result.total_count} 个缺陷"
    elif result.success_count > 0:
        message = f"部分成功：成功 {result.success_count} 个，失败 {result.failed_count} 个"
    else:
        message = f"批量分配失败，共 {result.failed_count} 个缺陷操作失败"
    
    return standard_response(
        data=result,
        message=message
    )


# 批量删除缺陷
@async_invalidate_cache(patterns="analytics_*")
@async_invalidate_cache(patterns="dashboard_*")
@router.delete("/batch/delete", response_model=BaseResponse)
async def batch_delete_defects(
    batch_data: DefectBatchDelete,
    defect_service: DefectService = Depends(get_defect_service),
    current_user: User = Depends(require_permission("defect:write"))
):
    """批量删除缺陷（软删除）
    
    支持批量软删除缺陷，最多支持100个缺陷的批量操作。
    
    权限要求：
    - 需要 defect:write 权限
    - 只有缺陷创建者和管理员可以删除缺陷
    
    操作规则：
    - 执行软删除，不会物理删除数据
    - 已删除的缺陷不能重复删除
    - 会记录删除操作历史
    """
    # 使用服务层进行批量删除
    result = defect_service.batch_delete_defects(
        defect_ids=batch_data.defect_ids,
        current_user=current_user,
        comment=batch_data.comment
    )
    
    # 根据操作结果确定响应消息
    if result.success_count == result.total_count:
        message = f"批量删除成功，共处理 {result.total_count} 个缺陷"
    elif result.success_count > 0:
        message = f"部分成功：成功 {result.success_count} 个，失败 {result.failed_count} 个"
    else:
        message = f"批量删除失败，共 {result.failed_count} 个缺陷操作失败"
    
    return standard_response(
        data=result,
        message=message
    )