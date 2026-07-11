import urllib.parse
from sqlalchemy import create_engine, text

passwords = [
    'postgres',
    'supabase',
    'password',
    'root',
    'admin'
]

for p in passwords:
    p_enc = urllib.parse.quote_plus(p)
    url = f'postgresql+psycopg://postgres.yypalitmberjtjhcyyif:{p_enc}@aws-1-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require'
    try:
        engine = create_engine(url, connect_args={'connect_timeout': 5})
        with engine.connect() as conn:
            res = conn.execute(text('SELECT 1')).scalar()
            print(f'SUCCESS: {p} works!')
            break
    except Exception as e:
        pass
print("Done testing common passwords.")
