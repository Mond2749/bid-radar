
from sqlalchemy import text

from .connection import engine


def main():
    with engine.connect() as conn:

        queries = {
            "PostgreSQL": "SELECT version()",
            "Database": "SELECT current_database()",
            "User": "SELECT current_user",
            "Timezone": "SHOW timezone",
            "Server Time": "SELECT now()",
        }

        for name, query in queries.items():
            result = conn.execute(
                text(query)
            ).scalar()

            print(f"{name}: {result}")

    print("\nDatabase connection successful!")


if __name__ == "__main__":
    main()