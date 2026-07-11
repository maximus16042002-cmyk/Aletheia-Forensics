from app.db.session import engine
from sqlalchemy import text
import sys

print("Checking users table...")
try:
    with engine.connect() as conn:
        res = conn.execute(text("SELECT email, is_admin FROM users")).fetchall()
        print('Users in database:', res)
except Exception as e:
    print("Error:", e)
    sys.exit(1)
