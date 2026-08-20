"""Root wrapper for CivicSaathi Database Seeding Script.

Delegates execution to `backend/scripts/seed.py` to ensure single-source-of-truth.
Allows running `python scripts/seed.py` from the project repository root.
"""

import asyncio
import os
import sys

root_dir = os.path.dirname(os.path.abspath(__file__))
project_dir = os.path.dirname(root_dir)
backend_dir = os.path.join(project_dir, "backend")

if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from scripts.seed import seed_reference_data

if __name__ == "__main__":
    asyncio.run(seed_reference_data())
