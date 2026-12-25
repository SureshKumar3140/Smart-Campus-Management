from sqlalchemy import inspect
from app.database.connection import engine, Base
import app.models

inspector = inspect(engine)

for table_name, model_table in Base.metadata.tables.items():
    db_columns = {
        column["name"]
        for column in inspector.get_columns(table_name)
    }

    model_columns = set(model_table.columns.keys())

    missing = db_columns - model_columns
    extra = model_columns - db_columns

    print(f"\nTable: {table_name}")

    if not missing and not extra:
        print("Status: MATCH")
    else:
        print("Missing in model:", missing)
        print("Extra in model:", extra)