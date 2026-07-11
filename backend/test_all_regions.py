import urllib.parse
from sqlalchemy import create_engine, text
import concurrent.futures

regions = [
    "us-east-1", "us-east-2", "us-west-1", "us-west-2",
    "ap-south-1", "ap-northeast-1", "ap-northeast-2", "ap-northeast-3",
    "ap-southeast-1", "ap-southeast-2", "ca-central-1", "eu-central-1",
    "eu-west-1", "eu-west-2", "eu-west-3", "eu-north-1", "sa-east-1"
]

# Use a raw string for the password to avoid any interpretation issues
password_raw = "Bently31$200669"
password_encoded = urllib.parse.quote_plus(password_raw)
project_ref = "yypalitmberjtjhcyyif"

def try_connect(region):
    url = f"postgresql+psycopg://postgres.{project_ref}:{password_encoded}@aws-0-{region}.pooler.supabase.com:6543/postgres?sslmode=require"
    try:
        c = create_engine(url, connect_args={"connect_timeout": 5}).connect()
        c.execute(text("SELECT 1"))
        return region
    except Exception as e:
        err = str(e)
        if "password authentication failed" in err:
            return f"{region} (Wrong Password)"
        return None

found_regions = []
with concurrent.futures.ThreadPoolExecutor(max_workers=20) as executor:
    futures = {executor.submit(try_connect, r): r for r in regions}
    for future in concurrent.futures.as_completed(futures):
        res = future.result()
        if res:
            print(f"FOUND MATCH IN REGION: {res}")
            found_regions.append(res)

if not found_regions:
    print("No region worked. The project is likely paused or deleted.")
