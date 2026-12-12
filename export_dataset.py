"""
Export the confirmed Crops-Sikap cases as an image dataset.

Run it from the project folder (where .env is):
    pip install supabase
    python export_dataset.py

It signs in with YOUR AEW account (it asks for the email and password), so it
uses the same row-level security as the app. It never needs the service_role key.

Output (folder "dataset"):
    dataset/<Crop>__<Disease>/<case id>.jpg     one folder per class
    dataset/labels.csv                          one row per photo
Only confirmed cases are exported. Cases the AEW marked "Other or not sure" are skipped.
"""
import csv, getpass, os, re, sys
from pathlib import Path

try:
    from supabase import create_client
except ImportError:
    sys.exit("Missing package. Run:  pip install supabase")

def read_env(path=".env"):
    env = {}
    if not Path(path).exists():
        sys.exit("No .env file here. Run this script from the project folder.")
    for line in Path(path).read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env

env = read_env()
url, key = env.get("VITE_SUPABASE_URL"), env.get("VITE_SUPABASE_ANON_KEY")
if not url or not key:
    sys.exit("VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is missing in .env")

sb = create_client(url, key)
email = input("AEW email: ").strip()
password = getpass.getpass("Password: ")
sb.auth.sign_in_with_password({"email": email, "password": password})

def safe(text):
    return re.sub(r"[^A-Za-z0-9]+", "_", text).strip("_") or "unknown"

knowledge = {k["id"]: k for k in sb.table("knowledge").select("id,crop,disease").execute().data}
cases = (sb.table("cases").select("*").eq("status", "confirmed")
         .order("created_at").execute().data)

out = Path("dataset")
out.mkdir(exist_ok=True)
rows, skipped, failed = [], 0, 0

for c in cases:
    label = c["aew_label"]
    if label == "other":
        skipped += 1
        continue
    if label == "healthy":
        name = f'{c["crop"]}__Healthy'
        disease = "No disease found"
    else:
        k = knowledge.get(label)
        disease = k["disease"] if k else label
        name = f'{c["crop"]}__{safe(disease)}'
    folder = out / safe(name)
    folder.mkdir(exist_ok=True)
    dest = folder / f'{c["id"]}.jpg'
    if not dest.exists():
        try:
            dest.write_bytes(sb.storage.from_("case-photos").download(c["photo_path"]))
        except Exception as e:
            failed += 1
            print("Could not download", c["id"], e)
            continue
    rows.append({
        "case_id": c["id"], "file": str(dest.relative_to(out)),
        "crop": c["crop"], "plant_part": c["part"], "barangay": c["barangay"],
        "label_id": label, "label_name": disease,
        "date": c["created_at"][:10],
    })

with open(out / "labels.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()) if rows else ["case_id"])
    w.writeheader()
    w.writerows(rows)

print(f"\nExported {len(rows)} photos to {out.resolve()}")
print(f"Skipped {skipped} 'Other or not sure' cases, {failed} download failures.")
counts = {}
for r in rows:
    counts[(r["crop"], r["label_name"])] = counts.get((r["crop"], r["label_name"]), 0) + 1
print("\nPhotos per class:")
for (crop, dis), n in sorted(counts.items()):
    print(f"  {crop:10s} {dis:28s} {n}")
