import urllib.parse
from sqlalchemy import create_engine, text

passwords = [
    'Bently31$200669',
    '[Bently31$200669]',
    'Bently31',
    '[Bently31]',
    'Bently31200669'
]

for p in passwords:
    p_enc = urllib.parse.quote_plus(p)
    url = f'postgresql+psycopg://postgres.yypalitmberjtjhcyyif:{p_enc}@aws-1-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require'
    print(f'Testing {p}...')
    try:
        engine = create_engine(url, connect_args={'connect_timeout': 5})
        with engine.connect() as conn:
            res = conn.execute(text('SELECT 1')).scalar()
            print(f'SUCCESS: {p} works!')
            break
    except Exception as e:
        print(f'FAILED: {p}')
