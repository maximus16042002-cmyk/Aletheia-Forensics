import urllib.parse
from sqlalchemy import create_engine, text

password_raw1 = "Bently31$200669"
password_enc1 = urllib.parse.quote_plus(password_raw1)

password_raw2 = "[Bently31$200669]"
password_enc2 = urllib.parse.quote_plus(password_raw2)

urls = [
    f"postgresql+psycopg://postgres:{password_enc1}@db.yypalitmberjtjhcyyif.supabase.co:6543/postgres?sslmode=require",
    f"postgresql+psycopg://postgres:{password_enc2}@db.yypalitmberjtjhcyyif.supabase.co:6543/postgres?sslmode=require",
]

for url in urls:
    print(f"Testing URL: {url}")
    try:
        c = create_engine(url, connect_args={"connect_timeout": 5}).connect()
        c.execute(text("SELECT 1"))
        print("SUCCESS!!!")
        break
    except Exception as e:
        print("FAILED:", str(e).splitlines()[-1])
