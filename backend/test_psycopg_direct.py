import psycopg

passwords = [
    'Bently31$200669',
    '[Bently31$200669]'
]

hosts = [
    'aws-1-ap-south-1.pooler.supabase.com',
    'aws-0-ap-south-1.pooler.supabase.com',
    'db.yypalitmberjtjhcyyif.supabase.co'
]

ports = [5432, 6543]

for pwd in passwords:
    for h in hosts:
        for p in ports:
            # Username format
            if 'pooler' in h:
                u = 'postgres.yypalitmberjtjhcyyif'
            else:
                u = 'postgres'
                
            conn_str = f"host={h} port={p} user={u} password={pwd} dbname=postgres sslmode=require connect_timeout=5"
            print(f"Testing {u}:{pwd} @ {h}:{p}...")
            try:
                with psycopg.connect(conn_str) as conn:
                    conn.execute("SELECT 1")
                    print(f">>> SUCCESS: {h}:{p} with {pwd}")
            except Exception as e:
                # print(f"  FAILED: {str(e)[:100].strip()}")
                pass
print("Done.")
