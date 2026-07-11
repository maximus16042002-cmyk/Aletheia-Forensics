import psycopg

pwd = '[Bently31$200669]'
host_pooler1 = 'aws-1-ap-south-1.pooler.supabase.com'
u_pooler = 'postgres.yypalitmberjtjhcyyif'
conn_str_pooler1 = f"host={host_pooler1} port=6543 user={u_pooler} password={pwd} dbname=postgres sslmode=require connect_timeout=10"
print(f"Testing Pooler aws-1 with {pwd}...")
try:
    with psycopg.connect(conn_str_pooler1) as conn:
        res = conn.execute("SELECT 1").scalar()
        print(f">>> SUCCESS aws-1: {res}")
except Exception as e:
    print(f"FAILED aws-1: {e}")
