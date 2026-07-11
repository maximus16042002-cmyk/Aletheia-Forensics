from app.db.session import engine
from sqlalchemy import text
import sys

print("Checking live database tables...")
try:
    with engine.connect() as conn:
        res = conn.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")).fetchall()
        print('Tables in public schema:', [r[0] for r in res])
except Exception as e:
    print("Error:", e)
    sys.exit(1)
