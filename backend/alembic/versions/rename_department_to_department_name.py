"""rename department to department_name

Revision ID: rename_department_to_department_name
Revises: b5bc2ef51c55
Create Date: 2025-08-23 17:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'rename_department_to_department_name'
down_revision = 'b5bc2ef51c55'
branch_labels = None
depends_on = None


def upgrade():
    # 重命名 users 表中的 department 列为 department_name
    op.alter_column('users', 'department', new_column_name='department_name')


def downgrade():
    # 重命名回来
    op.alter_column('users', 'department_name', new_column_name='department')