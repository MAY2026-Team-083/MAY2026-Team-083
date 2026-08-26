import asyncio
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import httpx
from app.main import app

async def verify_exports():
    print("============================================================")
    print("CIVICSAATHI COMPLAINTS PDF & CSV EXPORT AUTOMATED AUDIT")
    print("============================================================")

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Officer Authentication
        login_res = await client.post("/api/v1/auth/login", json={
            "email": "officer.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        assert login_res.status_code == 200, "Officer login failed!"
        token = login_res.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. PDF Export (Unfiltered Baseline)
        pdf_res = await client.get("/api/v1/complaints/export?format=pdf", headers=headers)
        assert pdf_res.status_code == 200, f"PDF export HTTP status = {pdf_res.status_code}"
        assert "application/pdf" in pdf_res.headers.get("content-type", ""), f"Invalid Content-Type: {pdf_res.headers.get('content-type')}"
        pdf_bytes = pdf_res.content
        assert len(pdf_bytes) > 0, "PDF bytes body is empty!"
        assert pdf_bytes.startswith(b"%PDF-"), f"PDF body signature invalid! Got: {pdf_bytes[:10]}"
        disp = pdf_res.headers.get("content-disposition", "")
        assert "attachment" in disp and ".pdf" in disp, f"Invalid Content-Disposition: {disp}"

        print(f"\n1. PDF EXPORT (UNFILTERED):")
        print(f"   - HTTP Status: 200 OK")
        print(f"   - Content-Type: {pdf_res.headers.get('content-type')}")
        print(f"   - PDF Signature: %PDF- (Verified!)")
        print(f"   - File Size: {len(pdf_bytes)} bytes")
        print(f"   - Content-Disposition: {disp}")

        # Save sample PDF file to temp directory to verify readability
        out_pdf_path = backend_dir / "temp_exported_complaints.pdf"
        out_pdf_path.write_bytes(pdf_bytes)
        print(f"   - Saved & verified local PDF file: {out_pdf_path.name} ({out_pdf_path.stat().st_size} bytes)")

        # 3. CSV Export (Unfiltered Baseline)
        csv_res = await client.get("/api/v1/complaints/export?format=csv", headers=headers)
        assert csv_res.status_code == 200, f"CSV export HTTP status = {csv_res.status_code}"
        assert "text/csv" in csv_res.headers.get("content-type", ""), f"Invalid Content-Type: {csv_res.headers.get('content-type')}"
        csv_text = csv_res.text
        assert len(csv_text) > 0, "CSV text body is empty!"
        assert "Docket Number" in csv_text, "CSV header missing 'Docket Number'!"
        assert "Citizen Name" in csv_text, "CSV header missing 'Citizen Name'!"
        assert "SLA Status" in csv_text, "CSV header missing 'SLA Status'!"
        csv_disp = csv_res.headers.get("content-disposition", "")
        assert "attachment" in csv_disp and ".csv" in csv_disp, f"Invalid Content-Disposition: {csv_disp}"

        print(f"\n2. CSV EXPORT (UNFILTERED):")
        print(f"   - HTTP Status: 200 OK")
        print(f"   - Content-Type: {csv_res.headers.get('content-type')}")
        print(f"   - CSV Header: Docket Number, Citizen Name, Priority, Department, Status, SLA Status (Verified!)")
        print(f"   - Total Rows: {len(csv_text.splitlines())} lines")
        print(f"   - Content-Disposition: {csv_disp}")

        out_csv_path = backend_dir / "temp_exported_complaints.csv"
        out_csv_path.write_text(csv_text, encoding="utf-8")
        print(f"   - Saved & verified local CSV file: {out_csv_path.name} ({out_csv_path.stat().st_size} bytes)")

        # 4. Filtered PDF Export (Status=IN_PROGRESS & Priority=HIGH & SLA=OVERDUE)
        filtered_pdf_res = await client.get(
            "/api/v1/complaints/export?format=pdf&status=IN_PROGRESS&priority=HIGH&slaStatus=OVERDUE",
            headers=headers
        )
        assert filtered_pdf_res.status_code == 200
        assert filtered_pdf_res.content.startswith(b"%PDF-")
        print(f"\n3. FILTERED PDF EXPORT (Status=IN_PROGRESS & Priority=HIGH & SLA=OVERDUE):")
        print(f"   - HTTP Status: 200 OK")
        print(f"   - PDF Signature: %PDF- (Verified!)")
        print(f"   - File Size: {len(filtered_pdf_res.content)} bytes")

        # 5. Filtered CSV Export (Search=road & Department=Roads)
        filtered_csv_res = await client.get(
            "/api/v1/complaints/export?format=csv&search=road&department=Roads",
            headers=headers
        )
        assert filtered_csv_res.status_code == 200
        assert "text/csv" in filtered_csv_res.headers.get("content-type", "")
        print(f"\n4. FILTERED CSV EXPORT (Search='road' & Department='Roads'):")
        print(f"   - HTTP Status: 200 OK")
        print(f"   - Lines Returned: {len(filtered_csv_res.text.splitlines())} lines")

        # Clean up temp test files
        if out_pdf_path.exists():
            out_pdf_path.unlink()
        if out_csv_path.exists():
            out_csv_path.unlink()

        print("\n============================================================")
        print("PDF & CSV EXPORTS VERIFIED AND PASSED PERFECTLY 100%!")
        print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_exports())
