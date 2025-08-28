"""文档管理服务模块

提供文档和文件夹的增删改查等业务逻辑
"""
import io
from typing import Optional, Tuple, List
from datetime import datetime
from sqlalchemy.orm import Session
from fastapi import HTTPException, status, UploadFile

from models.document import Document
from schemas.document import (
    DocumentResponse, DocumentListResponse, FolderCreate, DocumentUploadResponse
)
from models.enums import DocumentType
from utils.snowflake import generate_document_id
from utils.minio_client import get_file_type_from_filename


class DocumentService:
    """文档管理服务类"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def get_documents(
        self,
        parent_id: str = "0",
        page: int = 1,
        limit: int = 20,
        user_id: Optional[str] = None,
        sort_by: Optional[str] = None,
        sort_order: Optional[str] = None
    ) -> DocumentListResponse:
        """获取文档列表
        
        Args:
            parent_id: 父级文件夹ID
            page: 页码
            limit: 每页数量
            user_id: 用户ID（用于权限控制）
            
        Returns:
            文档列表响应
        """
        # 构建查询条件
        query = self.db.query(Document).filter(
            Document.parent_id == parent_id,
            Document.is_deleted == False
        )
        
        # 如果指定了用户ID，只返回该用户的文档
        if user_id:
            query = query.filter(Document.creator_id == user_id)
        
        # 计算总数
        total = query.count()
        
        # 排序（支持 name/size/created_at/updated_at），其余字段默认按 name
        sb = (sort_by or "name").lower()
        so = (sort_order or "asc").lower()
        col_map = {
            "name": Document.name,
            "size": Document.file_size,
            "created_at": Document.created_at,
            "updated_at": Document.updated_at,
        }
        order_col = col_map.get(sb, Document.name)
        if so == "desc":
            query = query.order_by(order_col.desc())
        else:
            query = query.order_by(order_col.asc())
        
        # 分页查询
        offset = (page - 1) * limit
        documents = query.offset(offset).limit(limit).all()
        
        # 转换为响应格式
        records = [self._document_to_response(doc) for doc in documents]
        
        return DocumentListResponse(
            records=records,
            total=total,
            page=page,
            limit=limit
        )
    
    def create_folder(
        self,
        folder_data: FolderCreate,
        user_id: str
    ) -> DocumentResponse:
        """创建文件夹
        
        Args:
            folder_data: 文件夹创建数据
            user_id: 创建者ID
            
        Returns:
            文档响应
        """
        # 检查父级文件夹是否存在
        if folder_data.parent_id != "0":
            parent_folder = self.get_document_by_id(folder_data.parent_id, user_id)
            if not parent_folder or parent_folder.type != DocumentType.FOLDER:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="父级文件夹不存在"
                )
        
        # 检查同名文件夹是否存在
        existing = self.db.query(Document).filter(
            Document.parent_id == folder_data.parent_id,
            Document.name == folder_data.name,
            Document.type == DocumentType.FOLDER,
            Document.is_deleted == False,
            Document.creator_id == user_id
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="文件夹名称已存在"
            )
        
        # 创建文件夹
        folder = Document(
            id=generate_document_id(),
            name=folder_data.name,
            type=DocumentType.FOLDER,
            parent_id=folder_data.parent_id,
            creator_id=user_id,
            updater_id=user_id
        )
        
        self.db.add(folder)
        self.db.commit()
        self.db.refresh(folder)
        
        return self._document_to_response(folder)
    
    def upload_document(
        self,
        file: UploadFile,
        name: str,
        parent_id: str,
        user_id: str
    ) -> DocumentUploadResponse:
        """上传文档
        
        Args:
            file: 上传的文件
            name: 文档名称
            parent_id: 父级文件夹ID
            user_id: 上传者ID
            
        Returns:
            文档上传响应
        """
        # 检查父级文件夹是否存在
        if parent_id != "0":
            parent_folder = self.get_document_by_id(parent_id, user_id)
            if not parent_folder or parent_folder.type != DocumentType.FOLDER:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="父级文件夹不存在"
                )
        
        # 检查文件大小（50MB限制）
        max_size = 50 * 1024 * 1024  # 50MB
        if file.size and file.size > max_size:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="文件大小超过50MB限制"
            )
        
        # 检查文件类型
        allowed_extensions = {
            '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
            '.txt', '.md', '.jpg', '.jpeg', '.png', '.gif', '.zip', '.rar'
        }
        
        file_ext, content_type = get_file_type_from_filename(file.filename or "")
        if file_ext not in allowed_extensions:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"不支持的文件类型: {file_ext}"
            )
        
        # 检查同名文档是否存在
        existing = self.db.query(Document).filter(
            Document.parent_id == parent_id,
            Document.name == name,
            Document.type == DocumentType.DOCUMENT,
            Document.is_deleted == False,
            Document.creator_id == user_id
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="文档名称已存在"
            )
        
        try:
            # 读取文件内容
            file_content = file.file.read()
            file_size = len(file_content)
            
            # 创建文档记录并保存二进制内容到数据库
            document = Document(
                id=generate_document_id(),
                name=name,
                type=DocumentType.DOCUMENT,
                parent_id=parent_id,
                file_type=file_ext.lstrip('.'),
                file_size=file_size,
                mime_type=content_type,
                original_filename=file.filename,
                creator_id=user_id,
                updater_id=user_id
            )
            # 保存二进制内容
            document.file_data = file_content
            
            self.db.add(document)
            self.db.commit()
            self.db.refresh(document)
            
            # 确保时间戳字段不为空
            current_time = datetime.utcnow()
            
            return DocumentUploadResponse(
                id=document.id,
                name=document.name,
                type=document.type.value,
                parent_id=document.parent_id,
                file_type=document.file_type,
                file_size=document.file_size or 0,
                mime_type=document.mime_type or "application/octet-stream",
                created_at=document.created_at or current_time,
                updated_at=document.updated_at or current_time
            )
            
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"文档上传失败: {str(e)}"
            )
    
    def delete_document(
        self,
        document_id: str,
        user_id: str
    ) -> bool:
        """删除文档或文件夹
        
        Args:
            document_id: 文档ID
            user_id: 用户ID
            
        Returns:
            是否删除成功
        """
        document = self.get_document_by_id(document_id, user_id)
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="文档不存在"
            )
        
        try:
            if document.type == DocumentType.FOLDER:
                # 递归删除文件夹及其内容
                self._delete_folder_recursive(document, user_id)
            else:
                # 标记为已删除
                document.is_deleted = True
                document.deleted_at = datetime.utcnow()
                document.updater_id = user_id
            
            self.db.commit()
            return True
            
        except Exception as e:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"删除失败: {str(e)}"
            )
    
    def rename_document(
        self,
        document_id: str,
        new_name: str,
        user_id: str
    ) -> DocumentResponse:
        """重命名文档或文件夹
        
        Args:
            document_id: 文档ID
            new_name: 新名称
            user_id: 用户ID
            
        Returns:
            文档响应
        """
        document = self.get_document_by_id(document_id, user_id)
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="文档不存在"
            )
        
        # 检查同名文档是否存在
        existing = self.db.query(Document).filter(
            Document.parent_id == document.parent_id,
            Document.name == new_name,
            Document.type == document.type,
            Document.is_deleted == False,
            Document.creator_id == user_id,
            Document.id != document_id
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="名称已存在"
            )
        
        # 更新名称
        document.name = new_name
        document.updater_id = user_id
        document.updated_at = datetime.utcnow()
        
        self.db.commit()
        self.db.refresh(document)
        
        return self._document_to_response(document)
    
    def download_document(
        self,
        document_id: str,
        user_id: str
    ) -> Tuple[io.BytesIO, str, str]:
        """下载文档
        
        Args:
            document_id: 文档ID
            user_id: 用户ID
            
        Returns:
            Tuple[文件流, 文件名, 内容类型]
        """
        document = self.get_document_by_id(document_id, user_id)
        if not document or document.type != DocumentType.DOCUMENT:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="文档不存在"
            )
        
        if not document.file_data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="文档文件不存在"
            )
        
        try:
            file_stream = io.BytesIO(document.file_data or b"")
            return (
                file_stream,
                document.original_filename or document.name,
                document.mime_type or "application/octet-stream"
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"文档下载失败: {str(e)}"
            )
    
    def get_document_by_id(
        self,
        document_id: str,
        user_id: Optional[str] = None
    ) -> Optional[Document]:
        """根据ID获取文档
        
        Args:
            document_id: 文档ID
            user_id: 用户ID（用于权限控制）
            
        Returns:
            文档对象
        """
        query = self.db.query(Document).filter(
            Document.id == document_id,
            Document.is_deleted == False
        )
        
        if user_id:
            query = query.filter(Document.creator_id == user_id)
        
        return query.first()
    
    def _delete_folder_recursive(
        self,
        folder: Document,
        user_id: str
    ) -> None:
        """递归删除文件夹及其内容
        
        Args:
            folder: 文件夹对象
            user_id: 用户ID
        """
        # 获取文件夹下的所有子项
        children = self.db.query(Document).filter(
            Document.parent_id == folder.id,
            Document.is_deleted == False,
            Document.creator_id == user_id
        ).all()
        
        for child in children:
            if child.type == DocumentType.FOLDER:
                # 递归删除子文件夹
                self._delete_folder_recursive(child, user_id)
            else:
                # 标记为已删除
                child.is_deleted = True
                child.deleted_at = datetime.utcnow()
                child.updater_id = user_id
        
        # 标记文件夹为已删除
        folder.is_deleted = True
        folder.deleted_at = datetime.utcnow()
        folder.updater_id = user_id
    
    def search_documents(
        self,
        keyword: str,
        parent_id: Optional[str] = None,
        file_type: Optional[str] = None,
        document_type: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
        user_id: Optional[str] = None
    ) -> DocumentListResponse:
        """搜索文档或文件夹（分页）"""
        query = self.db.query(Document).filter(
            Document.is_deleted == False
        )

        if user_id:
            query = query.filter(Document.creator_id == user_id)

        if parent_id is not None:
            query = query.filter(Document.parent_id == parent_id)

        if keyword:
            query = query.filter(Document.name.ilike(f"%{keyword}%"))

        if file_type:
            query = query.filter(Document.file_type == file_type.lstrip(".").lower())

        if document_type:
            dt = document_type.strip().lower()
            if dt == "folder":
                query = query.filter(Document.type == DocumentType.FOLDER)
            elif dt == "document":
                query = query.filter(Document.type == DocumentType.DOCUMENT)

        total = query.count()
        offset = (page - 1) * limit
        documents = query.order_by(Document.type, Document.name).offset(offset).limit(limit).all()
        records = [self._document_to_response(doc) for doc in documents]

        return DocumentListResponse(records=records, total=total, page=page, limit=limit)

    def get_document_path(
        self,
        document_id: str,
        user_id: Optional[str] = None
    ) -> List[DocumentResponse]:
        """获取文档到根的路径链（从根到当前）"""
        document = self.get_document_by_id(document_id, user_id)
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="文档不存在"
            )

        chain: List[Document] = []
        current = document
        while current:
            chain.append(current)
            # 根：parent_id 为 "0" 或 NULL
            if current.parent_id in (None, "0"):
                break
            current = self.db.query(Document).filter(
                Document.id == current.parent_id,
                Document.is_deleted == False
            ).first()

        chain.reverse()
        return [self._document_to_response(d) for d in chain]

    def upload_documents_batch(
        self,
        files: List[UploadFile],
        parent_id: str,
        user_id: str
    ) -> List[DocumentUploadResponse]:
        """批量上传文档"""
        # 父文件夹校验
        if parent_id != "0":
            parent_folder = self.get_document_by_id(parent_id, user_id)
            if not parent_folder or parent_folder.type != DocumentType.FOLDER:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="父级文件夹不存在"
                )

        allowed_extensions = {
            '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
            '.txt', '.md', '.jpg', '.jpeg', '.png', '.gif', '.zip', '.rar'
        }

        results: List[DocumentUploadResponse] = []
        for file in files:
            file_ext, content_type = get_file_type_from_filename(file.filename or "")
            if file_ext not in allowed_extensions:
                raise HTTPException(
                    status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                    detail=f"不支持的文件类型: {file_ext}"
                )

            # 读取内容
            content = file.file.read()
            size = len(content)
            name = file.filename or "unnamed"

            # 同名校验
            exists = self.db.query(Document).filter(
                Document.parent_id == parent_id,
                Document.name == name,
                Document.type == DocumentType.DOCUMENT,
                Document.is_deleted == False,
                Document.creator_id == user_id
            ).first()
            if exists:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"文档名称已存在: {name}"
                )

            # 创建记录
            doc = Document(
                id=generate_document_id(),
                name=name,
                type=DocumentType.DOCUMENT,
                parent_id=parent_id,
                file_type=file_ext.lstrip('.'),
                file_size=size,
                mime_type=content_type,
                original_filename=file.filename,
                creator_id=user_id,
                updater_id=user_id
            )
            doc.file_data = content

            self.db.add(doc)
            self.db.commit()
            self.db.refresh(doc)

            # 确保时间戳字段不为空
            current_time = datetime.utcnow()
            
            results.append(DocumentUploadResponse(
                id=doc.id,
                name=doc.name,
                type=doc.type.value,
                parent_id=doc.parent_id,
                file_type=doc.file_type or "",
                file_size=doc.file_size or 0,
                mime_type=doc.mime_type or "application/octet-stream",
                created_at=doc.created_at or current_time,
                updated_at=doc.updated_at or current_time
            ))

        return results

    def move_document(
        self,
        document_id: str,
        target_parent_id: Optional[str],
        user_id: str
    ) -> DocumentResponse:
        """移动文档或文件夹到目标父级"""
        doc = self.get_document_by_id(document_id, user_id)
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="文档不存在")

        new_parent_id = target_parent_id if target_parent_id not in (None, "",) else "0"

        # 目标校验
        if new_parent_id != "0":
            target_folder = self.get_document_by_id(new_parent_id, user_id)
            if not target_folder or target_folder.type != DocumentType.FOLDER:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="目标文件夹不存在")

            # 防环：目标不能是自身或其子孙
            cur = target_folder
            while cur:
                if cur.id == document_id:
                    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="不能移动到自身或其子目录下")
                if cur.parent_id in (None, "0"):
                    break
                cur = self.db.query(Document).filter(
                    Document.id == cur.parent_id,
                    Document.is_deleted == False,
                    Document.creator_id == user_id
                ).first()

        # 同名校验
        existing = self.db.query(Document).filter(
            Document.parent_id == new_parent_id,
            Document.name == doc.name,
            Document.type == doc.type,
            Document.is_deleted == False,
            Document.creator_id == user_id,
            Document.id != document_id
        ).first()
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="目标目录下名称已存在")

        doc.parent_id = new_parent_id
        doc.updater_id = user_id
        doc.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(doc)
        return self._document_to_response(doc)

    def copy_document(
        self,
        document_id: str,
        target_parent_id: Optional[str],
        user_id: str
    ) -> DocumentResponse:
        """复制文档到目标父级（暂不支持复制文件夹）"""
        doc = self.get_document_by_id(document_id, user_id)
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="文档不存在")
        if doc.type == DocumentType.FOLDER:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="暂不支持复制文件夹")

        new_parent_id = target_parent_id if target_parent_id not in (None, "",) else "0"
        if new_parent_id != "0":
            target_folder = self.get_document_by_id(new_parent_id, user_id)
            if not target_folder or target_folder.type != DocumentType.FOLDER:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="目标文件夹不存在")

        # 确定新名称，避免冲突
        new_name = doc.name
        conflict = self.db.query(Document).filter(
            Document.parent_id == new_parent_id,
            Document.name == new_name,
            Document.type == DocumentType.DOCUMENT,
            Document.is_deleted == False,
            Document.creator_id == user_id
        ).first()
        if conflict:
            base = f"{doc.name} - 副本"
            new_name = base
            conflict = self.db.query(Document).filter(
                Document.parent_id == new_parent_id,
                Document.name == new_name,
                Document.type == DocumentType.DOCUMENT,
                Document.is_deleted == False,
                Document.creator_id == user_id
            ).first()
            if conflict:
                from datetime import datetime as _dt
                new_name = f"{base} {_dt.utcnow().strftime('%Y%m%d%H%M%S')}"

        new_doc = Document(
            id=generate_document_id(),
            name=new_name,
            type=DocumentType.DOCUMENT,
            parent_id=new_parent_id,
            file_type=doc.file_type,
            file_size=doc.file_size,
            mime_type=doc.mime_type,
            original_filename=doc.original_filename,
            creator_id=user_id,
            updater_id=user_id
        )
        new_doc.file_data = bytes(doc.file_data or b"")
        self.db.add(new_doc)
        self.db.commit()
        self.db.refresh(new_doc)
        return self._document_to_response(new_doc)

    def list_trash(self, user_id: str) -> List[DocumentResponse]:
        """列出回收站（已删除项）"""
        docs = self.db.query(Document).filter(
            Document.creator_id == user_id,
            Document.is_deleted == True
        ).order_by(Document.updated_at.desc()).all()
        return [self._document_to_response(d) for d in docs]

    def restore_document(self, document_id: str, user_id: str) -> DocumentResponse:
        """从回收站恢复文档或文件夹"""
        doc = self.db.query(Document).filter(
            Document.id == document_id,
            Document.creator_id == user_id,
            Document.is_deleted == True
        ).first()
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="文档不存在或不在回收站中")
        doc.is_deleted = False
        doc.deleted_at = None
        doc.updater_id = user_id
        doc.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(doc)
        return self._document_to_response(doc)

    def _permanent_delete_recursive(self, doc: Document, user_id: str) -> None:
        """递归永久删除"""
        children = self.db.query(Document).filter(
            Document.parent_id == doc.id,
            Document.creator_id == user_id
        ).all()
        for ch in children:
            self._permanent_delete_recursive(ch, user_id)
        self.db.delete(doc)

    def permanent_delete_document(self, document_id: str, user_id: str) -> bool:
        """永久删除文档或文件夹（仅针对回收站项）"""
        doc = self.db.query(Document).filter(
            Document.id == document_id,
            Document.creator_id == user_id,
            Document.is_deleted == True
        ).first()
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="文档不存在或不在回收站中")
        try:
            self._permanent_delete_recursive(doc, user_id)
            self.db.commit()
            return True
        except Exception as e:
            self.db.rollback()
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"永久删除失败: {str(e)}")

    def empty_trash(self, user_id: str) -> int:
        """清空回收站，返回删除数量"""
        docs = self.db.query(Document).filter(
            Document.creator_id == user_id,
            Document.is_deleted == True
        ).all()
        count = len(docs)
        for d in docs:
            self.db.delete(d)
        self.db.commit()
        return count

    def delete_documents_batch(
        self,
        ids: List[str],
        user_id: str
    ) -> int:
        """批量软删除文档或文件夹，返回删除数量"""
        if not ids:
            return 0
        # 仅删除当前用户且未删除的项
        docs = self.db.query(Document).filter(
            Document.id.in_(ids),
            Document.creator_id == user_id,
            Document.is_deleted == False
        ).all()
        count = 0
        now = datetime.utcnow()
        for d in docs:
            d.is_deleted = True
            d.deleted_at = now
            d.updater_id = user_id
            count += 1
        self.db.commit()
        return count

    def _document_to_response(self, document: Document) -> DocumentResponse:
        """将文档对象转换为响应格式
        
        Args:
            document: 文档对象
            
        Returns:
            文档响应
        """
        from models.user import User
        
        # 确保时间戳字段不为空
        current_time = datetime.utcnow()
        
        # 查询创建人姓名
        creator_name = None
        if document.creator_id:
            creator = self.db.query(User).filter(User.id == document.creator_id).first()
            creator_name = creator.name if creator else None
        
        # 查询更新人姓名
        updater_name = None
        if document.updater_id:
            updater = self.db.query(User).filter(User.id == document.updater_id).first()
            updater_name = updater.name if updater else None
        
        return DocumentResponse(
            id=document.id,
            name=document.name,
            type=document.type.value,
            parent_id=document.parent_id,
            file_type=document.file_type,
            file_size=document.file_size,
            mime_type=document.mime_type,
            description=document.description,
            creator_id=document.creator_id,
            creator_name=creator_name,
            updater_id=document.updater_id,
            updater_name=updater_name,
            created_at=document.created_at or current_time,
            updated_at=document.updated_at or current_time
        )


def get_document_service(db: Session) -> DocumentService:
    """获取文档服务实例"""
    return DocumentService(db)