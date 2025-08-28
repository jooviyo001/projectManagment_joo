"""add_document_blob_columns

Revision ID: 1a2b3c4d5e67
Revises: b5bc2ef51c55
Create Date: 2025-08-24 12:00:00.000000
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import mysql

# revision identifiers, used by Alembic.
revision = '1a2b3c4d5e67'
down_revision = 'b5bc2ef51c55'
branch_labels = None
depends_on = None

def upgrade() -> None:
    with op.batch_alter_table('documents', schema=None) as batch_op:
        batch_op.add_column(sa.Column('original_filename', sa.String(length=255), nullable=True, comment='原始文件名'))
        # 为 MySQL 使用 LONGBLOB，其他数据库回退到 LargeBinary
        try:
            batch_op.add_column(sa.Column('file_data', mysql.LONGBLOB(), nullable=True, comment='文件二进制数据'))
        except Exception:
            batch_op.add_column(sa.Column('file_data', sa.LargeBinary(), nullable=True, comment='文件二进制数据'))

def downgrade() -> None:
    with op.batch_alter_table('documents', schema=None) as batch_op:
        batch_op.drop_column('file_data')
        batch_op.drop_column('original_filename')