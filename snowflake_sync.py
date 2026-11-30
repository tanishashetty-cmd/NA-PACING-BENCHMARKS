import csv
import io
import os
from datetime import date, datetime
from decimal import Decimal

import requests
import snowflake.connector

QUERY = 'SELECT * FROM "DEPT-310-SOS-WORKSPACE-DB"."TANISHA"."NA_PACING_CHECKPOINTS"'


def cell_value(value):
    if value is None:
        return ""
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%d %H:%M:%S")
    if isinstance(value, date):
        return value.strftime("%Y-%m-%d")
    if isinstance(value, Decimal):
        return format(value, "f")
    return value


def to_csv(headers, rows):
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(headers)
    for row in rows:
        writer.writerow(cell_value(cell) for cell in row)
    return buffer.getvalue()


def main():
    connection = snowflake.connector.connect(
        user="tshetty",
        password=os.environ["SF_PASSWORD"],
        account="smartsheet.us-east-1",
        authenticator="https://smartsheet.okta.com",
        warehouse="DEPT-310-SOS-WH",
        database="DEPT-310-SOS-WORKSPACE-DB",
        schema="TANISHA",
        client_store_temporary_credential=True,
    )
    try:
        cursor = connection.cursor()
        cursor.execute(QUERY)
        rows = cursor.fetchall()
        headers = [desc[0] for desc in cursor.description]
    finally:
        connection.close()

    response = requests.patch(
        f"https://api.github.com/gists/{os.environ['GIST_ID']}",
        json={"files": {"na_pacing_checkpoints.csv": {"content": to_csv(headers, rows)}}},
        headers={
            "Authorization": f"token {os.environ['GIST_TOKEN']}",
            "Accept": "application/vnd.github+json",
            "User-Agent": "na-pacing-sync",
        },
        timeout=120,
    )
    if response.status_code != 200:
        raise SystemExit(f"Gist update failed: {response.status_code} {response.text}")
    print(f"Updated na_pacing_checkpoints.csv with {len(rows)} NA_PACING_CHECKPOINTS rows")


if __name__ == "__main__":
    main()
