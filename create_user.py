from app.db.session import SessionLocal
from app.models.user import User
import bcrypt

def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

db = SessionLocal()
u = db.query(User).filter_by(email='admin@aletheia.ai').first()
if u:
    u.password_hash = get_password_hash('Admin123!')
    db.commit()
    print("Updated password")
else:
    print("User not found")
