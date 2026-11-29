import sqlite3

conn = sqlite3.connect("campuspulse.db")
cursor = conn.cursor()

columns = [
    ("description", "TEXT DEFAULT ''"),
    ("application_link", "TEXT DEFAULT ''")
]

existing = [
    row[1]
    for row in cursor.execute(
        "PRAGMA table_info(opportunities)"
    ).fetchall()
]

for name, column_type in columns:
    if name not in existing:
        cursor.execute(
            f"ALTER TABLE opportunities ADD COLUMN {name} {column_type}"
        )
        print(name, "added successfully")
    else:
        print(name, "already exists")

conn.commit()
conn.close()

print("Database migration completed")