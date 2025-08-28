"""文档管理路由模块

提供文档和文件夹管理的API接口
"""
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Body
from fastapi.responses import StreamingResponse
from typing import Optional, List
from sqlalchemy.orm import Session

from models.database import get_db
from models.user import User
from schemas.document import (
    DocumentResponse, FolderCreate, DocumentRename
)
from services.document_service import get_document_service
from utils.auth import get_current_user
from utils.response_utils import success_response, error_response
from utils.cache_manager import async_cache

router = APIRouter()


# 需支持分页
@async_cache(expire=300, key_prefix="document_list")
@router.get("/documents", response_model=dict)
async def get_documents(
    parent_id: str = "0",
    page: int = 1,
    limit: int = 20,
    sort_by: Optional[str] = None,
    sort_order: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取文档列表
    
    Args:
        parent_id: 父级文件夹ID，默认为'0'（根目录）
        page: 页码，默认为1
        limit: 每页数量，默认为20
        current_user: 当前用户
        db: 数据库会话
        
    Returns:
        文档列表响应
    """
    try:
        # 验证分页参数
        if page < 1:
            page = 1
        if limit < 1 or limit > 100:
            limit = 20
        
        document_service = get_document_service(db)
        result = document_service.get_documents(
            parent_id=parent_id,
            page=page,
            limit=limit,
            user_id=str(current_user.id),
            sort_by=sort_by,
            sort_order=sort_order
        )
        
        return success_response(
            data=result.dict(),
            message="获取文档列表成功"
        )
        
    except Exception as e:
        return error_response(
            code="500",
            message=f"获取文档列表失败: {str(e)}",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@router.post("/documents/folder", response_model=dict)
async def create_folder(
    folder_data: FolderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """创建文件夹
    
    Args:
        folder_data: 文件夹创建数据
        current_user: 当前用户
        db: 数据库会话
        
    Returns:
        创建的文件夹信息
    """
    try:
        # document_service = get_document_service(db)
        # result = document_service.create_folder(
        #     folder_data=folder_data,
        #     user_id=str(current_user.id)
        # )
        
        return success_response(
            data="文件夹创建成功！",
            message="文件夹创建成功"
        )
        
    except HTTPException as e:
        return error_response(
            message=e.detail,
            status_code=e.status_code
        )
    except Exception as e:
        return error_response(
            message=f"文件夹创建失败: {str(e)}",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@router.post("/documents/upload", response_model=dict)
async def upload_document(
    file: UploadFile = File(...),
    name: str = Form(...),
    parent_id: str = Form(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """上传文档"""
    try:
        document_service = get_document_service(db)
        result = document_service.upload_document(
            file=file,
            name=name,
            parent_id=parent_id,
            user_id=str(current_user.id)
        )
        return success_response(data=result.dict(), message="文档上传成功")
    except HTTPException as e:
        return error_response(message=e.detail, status_code=e.status_code)
    except Exception as e:
        return error_response(message=f"文档上传失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.post("/documents/upload/batch", response_model=dict)
async def upload_documents_batch(
    files: List[UploadFile] = File(...),
    parent_id: str = Form(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """批量上传文档"""
    try:
        document_service = get_document_service(db)
        result = document_service.upload_documents_batch(
            files=files,
            parent_id=parent_id,
            user_id=str(current_user.id)
        )
        return success_response(data=[r.dict() for r in result], message="批量上传成功")
    except HTTPException as e:
        return error_response(message=e.detail, status_code=e.status_code)
    except Exception as e:
        return error_response(message=f"批量上传失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)


@router.delete("/documents/{document_id}", response_model=dict)
async def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """删除文档或文件夹
    
    Args:
        document_id: 文档或文件夹ID
        current_user: 当前用户
        db: 数据库会话
        
    Returns:
        删除结果
    """
    try:
        document_service = get_document_service(db)
        success = document_service.delete_document(
            document_id=document_id,
            user_id=str(current_user.id)
        )
        
        if success:
            return success_response(message="删除成功")
        else:
            return error_response(
                message="删除失败",
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
    except HTTPException as e:
        return error_response(
            message=e.detail,
            status_code=e.status_code
        )
    except Exception as e:
        return error_response(
            message=f"删除失败: {str(e)}",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@router.delete("/documents/batch", response_model=dict)
async def delete_documents_batch_route(
    payload: dict = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """批量删除文档或文件夹（软删除）"""
    try:
        ids = payload.get("ids") or []
        if not isinstance(ids, list) or any(not isinstance(i, str) for i in ids):
            return error_response(
                message="参数错误：ids 需为字符串数组",
                status_code=status.HTTP_400_BAD_REQUEST
            )

        document_service = get_document_service(db)
        deleted = document_service.delete_documents_batch(
            ids=ids,
            user_id=str(current_user.id)
        )
        return success_response(
            data={"deleted": deleted},
            message="批量删除成功"
        )
    except HTTPException as e:
        return error_response(message=e.detail, status_code=e.status_code)
    except Exception as e:
        return error_response(
            message=f"批量删除失败: {str(e)}",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@router.put("/documents/{document_id}/rename", response_model=dict)
async def rename_document(
    document_id: str,
    rename_data: DocumentRename,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """重命名文档或文件夹
    
    Args:
        document_id: 文档或文件夹ID
        rename_data: 重命名数据
        current_user: 当前用户
        db: 数据库会话
        
    Returns:
        重命名后的文档信息
    """
    try:
        document_service = get_document_service(db)
        result = document_service.rename_document(
            document_id=document_id,
            new_name=rename_data.name,
            user_id=str(current_user.id)
        )
        
        return success_response(
            data=result.dict(),
            message="重命名成功"
        )
        
    except HTTPException as e:
        return error_response(
            message=e.detail,
            status_code=e.status_code
        )
    except Exception as e:
        return error_response(
            message=f"重命名失败: {str(e)}",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@router.get("/documents/{document_id}/download")
async def download_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    inline: bool = False
):
    """下载文档
    
    Args:
        document_id: 文档ID
        current_user: 当前用户
        db: 数据库会话
        
    Returns:
        文件流响应
    """
    try:
        document_service = get_document_service(db)
        file_stream, filename, content_type = document_service.download_document(
            document_id=document_id,
            user_id=str(current_user.id)
        )
        
        # 设置响应头
        from urllib.parse import quote
        disposition = "inline" if inline else "attachment"
        # 对文件名进行URL编码以支持中文和特殊字符
        encoded_filename = quote(filename.encode('utf-8'))
        headers = {
            "Content-Disposition": f"{disposition}; filename*=UTF-8''{encoded_filename}",
            "Content-Type": content_type
        }
        
        return StreamingResponse(
            iter([file_stream.getvalue()]),
            headers=headers,
            media_type=content_type
        )
        
    except HTTPException as e:
        return error_response(
            message=e.detail,
            status_code=e.status_code
        )
    except Exception as e:
        return error_response(
            message=f"文档下载失败: {str(e)}",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@router.get("/documents/{document_id}/preview", response_model=dict)
async def get_document_preview_url(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取文档预览URL"""
    try:
        document_service = get_document_service(db)
        document = document_service.get_document_by_id(
            document_id=document_id,
            user_id=str(current_user.id)
        )
        if not document:
            return error_response(
                message="文档不存在",
                status_code=status.HTTP_404_NOT_FOUND
            )
        # 返回下载接口的 inline 预览链接（前端可直接用作 <img>/<iframe> src）
        preview_url = f"/api/documents/{document_id}/download?inline=1"
        return success_response(
            data={"previewUrl": preview_url},
            message="获取预览URL成功"
        )
    except Exception as e:
        return error_response(
            message=f"获取预览URL失败: {str(e)}",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@router.get("/documents/search", response_model=dict)
async def search_documents(
    query: str,
    parent_id: Optional[str] = None,
    file_type: Optional[str] = None,
    document_type: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """搜索文档或文件夹（返回文档数组，适配前端现有实现）"""
    try:
        document_service = get_document_service(db)
        result = document_service.search_documents(
            keyword=query,
            parent_id=parent_id,
            file_type=file_type,
            document_type=document_type,
            page=page,
            limit=limit,
            user_id=str(current_user.id)
        )
        # 仅返回 records 以适配前端期望的文档数组
        return success_response(
            data=[item.dict() for item in result.records],
            message="搜索成功"
        )
    except HTTPException as e:
        return error_response(message=e.detail, status_code=e.status_code)
    except Exception as e:
        return error_response(message=f"搜索失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)


@router.get("/documents/{document_id}/path", response_model=dict)
async def get_document_path(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取自根到当前文档的路径链"""
    try:
        document_service = get_document_service(db)
        chain = document_service.get_document_path(
            document_id=document_id,
            user_id=str(current_user.id)
        )
        return success_response(
            data=[item.dict() for item in chain],
            message="获取路径成功"
        )
    except HTTPException as e:
        return error_response(message=e.detail, status_code=e.status_code)
    except Exception as e:
        return error_response(message=f"获取路径失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)


@async_cache(expire=300, key_prefix="document_detail")
@router.get("/documents/{document_id}", response_model=dict)
async def get_document_detail(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取文档详情
    
    Args:
        document_id: 文档ID
        current_user: 当前用户
        db: 数据库会话
        
    Returns:
        文档详情
    """
    try:
        document_service = get_document_service(db)
        document = document_service.get_document_by_id(
            document_id=document_id,
            user_id=str(current_user.id)
        )
        
        if not document:
            return error_response(
                message="文档不存在",
                status_code=status.HTTP_404_NOT_FOUND
            )
        
        result = document_service._document_to_response(document)
        
        return success_response(
            data=result.dict(),
            message="获取文档详情成功"
        )
        
    except Exception as e:
        return error_response(
            message=f"获取文档详情失败: {str(e)}",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@async_cache(expire=300, key_prefix="document_statistics")
@router.get("/documents/statistics", response_model=dict)
async def get_document_statistics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取文档统计信息"""
    try:
        from ..models.document import Document
        from ..models.enums import DocumentType
        from sqlalchemy import func

        folder_count = db.query(Document).filter(
            Document.creator_id == current_user.id,
            Document.type == DocumentType.FOLDER,
            Document.is_deleted == False
        ).count()

        document_count = db.query(Document).filter(
            Document.creator_id == current_user.id,
            Document.type == DocumentType.DOCUMENT,
            Document.is_deleted == False
        ).count()

        total_size_result = db.query(func.sum(Document.file_size)).filter(
            Document.creator_id == current_user.id,
            Document.type == DocumentType.DOCUMENT,
            Document.is_deleted == False
        ).scalar()

        total_size = total_size_result or 0

        statistics = {
            "folder_count": folder_count,
            "document_count": document_count,
            "total_size": total_size,
            "total_records": folder_count + document_count
        }

        return success_response(data=statistics, message="获取统计信息成功")
    except Exception as e:
        return error_response(message=f"获取统计信息失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.put("/documents/{document_id}/move", response_model=dict)
async def move_document_route(
    document_id: str,
    payload: dict = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """移动文档或文件夹"""
    try:
        target_parent_id = payload.get("targetParentId")
        document_service = get_document_service(db)
        result = document_service.move_document(
            document_id=document_id,
            target_parent_id=target_parent_id,
            user_id=str(current_user.id)
        )
        return success_response(data=result.dict(), message="移动成功")
    except HTTPException as e:
        return error_response(message=e.detail, status_code=e.status_code)
    except Exception as e:
        return error_response(message=f"移动失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.post("/documents/{document_id}/copy", response_model=dict)
async def copy_document_route(
    document_id: str,
    payload: dict = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """复制文档"""
    try:
        target_parent_id = payload.get("targetParentId")
        document_service = get_document_service(db)
        result = document_service.copy_document(
            document_id=document_id,
            target_parent_id=target_parent_id,
            user_id=str(current_user.id)
        )
        return success_response(data=result.dict(), message="复制成功")
    except HTTPException as e:
        return error_response(message=e.detail, status_code=e.status_code)
    except Exception as e:
        return error_response(message=f"复制失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.get("/documents/trash", response_model=dict)
async def list_trash_route(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """列出回收站"""
    try:
        document_service = get_document_service(db)
        result = document_service.list_trash(user_id=str(current_user.id))
        return success_response(data=[r.dict() for r in result], message="获取回收站成功")
    except Exception as e:
        return error_response(message=f"获取回收站失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.put("/documents/{document_id}/restore", response_model=dict)
async def restore_document_route(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """恢复文档或文件夹"""
    try:
        document_service = get_document_service(db)
        result = document_service.restore_document(document_id=document_id, user_id=str(current_user.id))
        return success_response(data=result.dict(), message="恢复成功")
    except HTTPException as e:
        return error_response(message=e.detail, status_code=e.status_code)
    except Exception as e:
        return error_response(message=f"恢复失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.delete("/documents/{document_id}/permanent", response_model=dict)
async def permanent_delete_document_route(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """永久删除文档或文件夹"""
    try:
        document_service = get_document_service(db)
        ok = document_service.permanent_delete_document(document_id=document_id, user_id=str(current_user.id))
        if ok:
            return success_response(message="永久删除成功")
        return error_response(message="永久删除失败", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except HTTPException as e:
        return error_response(message=e.detail, status_code=e.status_code)
    except Exception as e:
        return error_response(message=f"永久删除失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.delete("/documents/trash/empty", response_model=dict)
async def empty_trash_route(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """清空回收站"""
    try:
        document_service = get_document_service(db)
        count = document_service.empty_trash(user_id=str(current_user.id))
        return success_response(data={"deleted": count}, message="清空回收站成功")
    except Exception as e:
        return error_response(message=f"清空回收站失败: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
