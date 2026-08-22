"""Database Seeding Script for CivicSaathi.

Populates initial reference data and development test accounts required for CivicSaathi:
1. Municipal Departments (`departments` table)
2. Complaint Categories (`complaint_categories` table)
3. SLA Policies (`sla_policies` table)
4. Development Test Accounts (`users` table + role profiles)

This script is strictly deterministic, idempotent, and safe to execute multiple times against Supabase PostgreSQL.
"""

import asyncio
import os
import sys

# Ensure backend package is in python search path
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
if parent_dir not in sys.path:
    sys.path.insert(0, parent_dir)

from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService


async def seed_reference_data():
    print("==================================================")
    print("      CIVICSAATHI DATABASE SEEDING PROCESS        ")
    print("==================================================")

    async with AsyncSessionLocal() as session:
        summary = await SeedService(session).ensure_development_data(verbose=True)

    print("\n==================================================")
    print("SEED SUMMARY:")
    print(f"  Departments:   Created +{summary['departments_created']} / Skipped Existing: {summary['departments_skipped']}")
    print(f"  Categories:    Created +{summary['categories_created']} / Skipped Existing: {summary['categories_skipped']}")
    print(f"  Municipal Wards: Created +{summary.get('wards_created', 0)} / Skipped Existing: {summary.get('wards_skipped', 0)}")
    print(f"  Issue Types:   Created +{summary['issue_types_created']} / Skipped Existing: {summary['issue_types_skipped']}")
    print(f"  SLA Policies:  Created +{summary['sla_policies_created']} / Skipped Existing: {summary['sla_policies_skipped']}")
    print(f"  Test Accounts: Created +{summary['users_created']} / Skipped Existing: {summary['users_skipped']}")
    print(f"  Complaints:    Created +{summary['complaints_created']} / Skipped Existing: {summary['complaints_skipped']}")
    print("==================================================")


if __name__ == "__main__":
    asyncio.run(seed_reference_data())
