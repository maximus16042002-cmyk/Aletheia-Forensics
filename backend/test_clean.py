import psycopg
import sys

pwd = 'Bently31$200669'
host = 'db.yypalitmberjtjhcyyif.supabase.co'
port = 5432
u = 'postgres'
                
conn_str = f"host={host} port={port} user={u} password={pwd} dbname=postgres sslmode=require connect_timeout=10"
print(f"Testing direct IPv6...")
try:
    with psycopg.connect(conn_str) as conn:
        res = conn.execute("SELECT 1").scalar()
        print(f">>> SUCCESS DIRECT: {res}")
except Exception as e:
    print(f"FAILED DIRECT: {e}")

# Pooler IPv4
host_pooler = 'aws-0-ap-south-1.pooler.supabase.com'
u_pooler = 'postgres.yypalitmberjtjhcyyif'
conn_str_pooler = f"host={host_pooler} port=6543 user={u_pooler} password={pwd} dbname=postgres sslmode=require connect_timeout=10"
print(f"Testing Pooler aws-0...")
try:
    with psycopg.connect(conn_str_pooler) as conn:
        res = conn.execute("SELECT 1").scalar()
        print(f">>> SUCCESS aws-0: {res}")
except Exception as e:
    print(f"FAILED aws-0: {e}")
    
host_pooler1 = 'aws-1-ap-south-1.pooler.supabase.com'
conn_str_pooler1 = f"host={host_pooler1} port=6543 user={u_pooler} password={pwd} dbname=postgres sslmode=require connect_timeout=10"
print(f"Testing Pooler aws-1...")
try:
    with psycopg.connect(conn_str_pooler1) as conn:
        res = conn.execute("SELECT 1").scalar()
        print(f">>> SUCCESS aws-1: {res}")
except Exception as e:
    print(f"FAILED aws-1: {e}")
