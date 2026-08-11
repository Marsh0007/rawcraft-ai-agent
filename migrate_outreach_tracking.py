import sqlite3

from backend.database.database import DATABASE_PATH


def column_exists(cursor, table_name, column_name):
    cursor.execute(f"PRAGMA table_info({table_name})")
    return any(row[1] == column_name for row in cursor.fetchall())


connection = sqlite3.connect(DATABASE_PATH)

try:
    cursor = connection.cursor()

    if not column_exists(cursor, "outreach_history", "channel"):
        cursor.execute(
            "ALTER TABLE outreach_history ADD COLUMN channel VARCHAR(50)"
        )
        print("Added channel column.")
    else:
        print("channel column already exists.")

    if not column_exists(cursor, "outreach_history", "sent_at"):
        cursor.execute(
            "ALTER TABLE outreach_history ADD COLUMN sent_at DATETIME"
        )
        print("Added sent_at column.")
    else:
        print("sent_at column already exists.")

    connection.commit()
    print("Outreach tracking migration completed successfully.")

finally:
    connection.close()