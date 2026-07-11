from sqlalchemy.engine.url import make_url
url = 'postgresql+psycopg://postgres.yypalitmberjtjhcyyif:[Bently31$200669]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require'
parsed = make_url(url)
print('Parsed password:', parsed.password)
