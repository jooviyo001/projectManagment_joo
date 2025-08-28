import os
import logging
from models.database import get_db
from models.user import User
from models.enums import UserRole
from utils.init_default_users import create_default_organization, create_default_user

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def ensure_super_admin_exists() -> dict:
    """
    确保系统中存在至少一个超级管理员账户（User.role == SUPER_ADMIN）。
    如不存在，则根据环境变量创建一个默认超管并加入默认组织。
    环境变量（可选，按优先级排序）:
      - SUPER_ADMIN_USERNAME / ADMIN_USERNAME (默认: admin)
      - SUPER_ADMIN_EMAIL / ADMIN_EMAIL (默认: admin@example.com)
      - SUPER_ADMIN_PASSWORD / ADMIN_PASSWORD (默认: admin123)
      - SUPER_ADMIN_NAME / ADMIN_NAME (默认: 系统管理员)
      
    Returns:
        dict: 包含超级管理员信息的字典，格式为：
            {
                "username": 用户名,
                "password": 密码,
                "email": 邮箱,
                "is_new": 是否新创建的账户
            }
    """
    # 优先使用SUPER_ADMIN环境变量，其次使用ADMIN环境变量，最后使用默认值
    username = os.getenv("SUPER_ADMIN_USERNAME", os.getenv("ADMIN_USERNAME", "admin"))
    email = os.getenv("SUPER_ADMIN_EMAIL", os.getenv("ADMIN_EMAIL", "admin@example.com"))
    password = os.getenv("SUPER_ADMIN_PASSWORD", os.getenv("ADMIN_PASSWORD", "admin123"))
    name = os.getenv("SUPER_ADMIN_NAME", os.getenv("ADMIN_NAME", "系统管理员"))

    db = next(get_db())
    try:
        # 1) 已存在任意超级管理员则直接通过（幂等）
        existing_super = db.query(User).filter(User.role == UserRole.SUPER_ADMIN).first()
        if existing_super:
            logger.info("检测到已存在超级管理员账户（%s），跳过创建", existing_super.username)
            return {
                "username": existing_super.username,
                "email": existing_super.email,
                "password": "******",  # 不返回已存在用户的密码
                "is_new": False
            }

        # 2) 不存在超管时，优先尝试升级现有同用户名/邮箱的用户为超管
        candidate = db.query(User).filter(
            (User.username == username) | (User.email == email)
        ).first()

        # 确保有默认组织（失败不阻断）
        default_org = None
        try:
            # 创建默认组织时需要传入code和type字段
            default_org = create_default_organization(db)
        except Exception as e:
            logger.warning("创建默认组织失败，跳过加入组织步骤: %s", e)

        if candidate:
            if candidate.role != UserRole.SUPER_ADMIN:
                logger.info("未检测到超管，升级现有用户为超级管理员: %s", candidate.username)
                candidate.role = UserRole.SUPER_ADMIN
                candidate.is_active = True
                candidate.is_verified = True
                # 将用户加入默认组织
                if default_org and candidate not in default_org.members:
                    default_org.members.append(candidate)
                db.commit()
            else:
                # 理论上不会进入此分支（前面已检查不存在超管）
                logger.info("候选用户已是超级管理员: %s", candidate.username)

            logger.info("超级管理员已就绪: %s / %s", candidate.username, candidate.email)
            return {
                "username": candidate.username,
                "email": candidate.email,
                "password": password,  # 返回设置的密码
                "is_new": True
            }

        # 3) 无候选用户则创建新的默认超管
        logger.info("未检测到超级管理员账户，开始创建默认超管...")
        user_cfg = {
            "username": username,
            "email": email,
            "password": password,
            "name": name,
            "role": UserRole.SUPER_ADMIN,
            "is_verified": True,
            "is_active": True,
        }
        super_admin = create_default_user(db, user_cfg)

        # 补充加入默认组织
        if default_org and super_admin not in default_org.members:
            default_org.members.append(super_admin)
            db.commit()

        logger.info("默认超级管理员创建完成: %s / %s", username, email)
        return {
            "username": username,
            "email": email,
            "password": password,  # 返回设置的密码
            "is_new": True
        }
    except Exception as e:
        logger.error("确保超级管理员存在时出错: %s", e)
        db.rollback()
        return {
            "username": "",
            "email": "",
            "password": "",
            "is_new": False,
            "error": str(e)
        }
    finally:
        db.close()
