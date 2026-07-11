import urllib.parse
from sqlalchemy import create_engine, text

password_raw = 'Bently31$200669'
password_encoded = urllib.parse.quote_plus(password_raw)

# Try the aws-1 cluster since aws-0 said tenant not found
url1 = f'postgresql+psycopg://postgres.yypalitmberjtjhcyyif:{password_encoded}@aws-1-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require'

print('Testing connection aws-1...')
try:
    engine1 = create_engine(url1, connect_args={'connect_timeout': 5})
    with engine1.connect() as conn:
        res = conn.execute(text('SELECT 1')).scalar()
        print('SUCCESS aws-1:', res)
except Exception as e:
    print('ERROR aws-1:', e)

# Try aws-0 cluster
url0 = f'postgresql+psycopg://postgres.yypalitmberjtjhcyyif:{password_encoded}@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require'
print('Testing connection aws-0...')
try:
    engine0 = create_engine(url0, connect_args={'connect_timeout': 5})
    with engine0.connect() as conn:
        res = conn.execute(text('SELECT 1')).scalar()
        print('SUCCESS aws-0:', res)
except Exception as e:
    print('ERROR aws-0:', e)

