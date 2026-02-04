"""
Rocq Invoice Risk Scorer - iExec iApp

Runs inside a TEE (Trusted Execution Environment) to score invoice risk
without exposing the underlying invoice data.

Input:  Decrypted protected data (zip of borsh-serialized fields) from DataProtector
Output: Risk tier, amount bracket, maturity bucket (anonymized)
"""

import json
import os
import struct
import sys
import zipfile
from datetime import datetime, timezone


# ---------------------------------------------------------------------------
# DataProtector deserialization helpers
# Protected data arrives as a zip file where each entry is a borsh-serialized
# value.  Strings are length-prefixed (u32-LE + UTF-8 bytes), floats are f64
# (8-byte little-endian IEEE 754), bools are a single byte.
# ---------------------------------------------------------------------------

def deserialize_borsh_string(data: bytes) -> str:
    length = struct.unpack("<I", data[:4])[0]
    return data[4 : 4 + length].decode("utf-8")


def deserialize_borsh_f64(data: bytes) -> float:
    return struct.unpack("<d", data[:8])[0]


def deserialize_borsh_bool(data: bytes) -> bool:
    return data[0] != 0


def deserialize_value(data: bytes):
    """Try to deserialize a borsh value, falling back to raw string."""
    if len(data) == 0:
        return ""
    # f64 is exactly 8 bytes
    if len(data) == 8:
        try:
            val = deserialize_borsh_f64(data)
            if abs(val) < 1e15 and val == val:  # not NaN and reasonable
                return val
        except Exception:
            pass
    # bool is exactly 1 byte
    if len(data) == 1:
        return deserialize_borsh_bool(data)
    # string: first 4 bytes are u32 length
    if len(data) >= 4:
        try:
            return deserialize_borsh_string(data)
        except Exception:
            pass
    # fallback: treat as raw utf-8
    try:
        return data.decode("utf-8")
    except Exception:
        return data.hex()


def read_protected_data(dataset_path: str) -> dict:
    """Read a DataProtector dataset file (zip of borsh entries) into a dict."""
    result = {}

    if zipfile.is_zipfile(dataset_path):
        with zipfile.ZipFile(dataset_path, "r") as zf:
            for name in zf.namelist():
                # Skip directory entries
                if name.endswith("/"):
                    continue
                raw = zf.read(name)
                # Use the last path component as the key
                key = name.split("/")[-1]
                result[key] = deserialize_value(raw)
    else:
        # Fallback: try reading as plain JSON
        with open(dataset_path, "r") as f:
            result = json.load(f)

    return result


# ---------------------------------------------------------------------------
# Scoring logic
# ---------------------------------------------------------------------------

def calculate_risk_tier(amount: float, days_to_maturity: int) -> str:
    score = 0

    if amount < 10000:
        score += 10
    elif amount < 50000:
        score += 25
    elif amount < 100000:
        score += 35
    elif amount < 500000:
        score += 45
    else:
        score += 50

    if days_to_maturity <= 30:
        score += 10
    elif days_to_maturity <= 60:
        score += 25
    elif days_to_maturity <= 90:
        score += 35
    else:
        score += 50

    if score <= 40:
        return "A"
    elif score <= 70:
        return "B"
    else:
        return "C"


def get_amount_bracket(amount: float) -> str:
    if amount < 10000:
        return "1k-10k"
    elif amount < 50000:
        return "10k-50k"
    elif amount < 100000:
        return "50k-100k"
    elif amount < 500000:
        return "100k-500k"
    else:
        return "500k+"


def get_maturity_bucket(days: int) -> str:
    if days <= 30:
        return "30d"
    elif days <= 60:
        return "60d"
    elif days <= 90:
        return "90d"
    else:
        return "120d"


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    iexec_in = os.environ.get("IEXEC_IN", "/iexec_in")
    iexec_out = os.environ.get("IEXEC_OUT", "/iexec_out")
    dataset_filename = os.environ.get("IEXEC_DATASET_FILENAME", "")

    dataset_path = os.path.join(iexec_in, dataset_filename)

    if not os.path.exists(dataset_path):
        files = os.listdir(iexec_in) if os.path.exists(iexec_in) else []
        if files:
            dataset_path = os.path.join(iexec_in, files[0])
        else:
            print("Error: No input data found", file=sys.stderr)
            sys.exit(1)

    invoice_data = read_protected_data(dataset_path)
    print(f"Fields found: {list(invoice_data.keys())}")

    # Extract and coerce values
    raw_amount = invoice_data.get("amount", 0)
    amount = float(raw_amount) if not isinstance(raw_amount, (int, float)) else raw_amount
    due_date_str = str(invoice_data.get("dueDate", ""))

    if due_date_str:
        try:
            due_date = datetime.fromisoformat(due_date_str).replace(tzinfo=timezone.utc)
            now = datetime.now(timezone.utc)
            days_to_maturity = max(0, (due_date - now).days)
        except ValueError:
            days_to_maturity = 90
    else:
        days_to_maturity = 90

    risk_tier = calculate_risk_tier(amount, days_to_maturity)
    amount_bracket = get_amount_bracket(amount)
    maturity_bucket = get_maturity_bucket(days_to_maturity)

    result = {
        "risk_tier": risk_tier,
        "amount_bracket": amount_bracket,
        "maturity_bucket": maturity_bucket,
        "score": {
            "amount_risk": "low" if amount < 50000 else "medium" if amount < 200000 else "high",
            "maturity_risk": "low" if days_to_maturity <= 30 else "medium" if days_to_maturity <= 90 else "high",
        },
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

    os.makedirs(iexec_out, exist_ok=True)
    result_path = os.path.join(iexec_out, "result.json")
    with open(result_path, "w") as f:
        json.dump(result, f, indent=2)

    computed_path = os.path.join(iexec_out, "computed.json")
    with open(computed_path, "w") as f:
        json.dump({"deterministic-output-path": result_path}, f)

    print(f"Scoring complete: Tier {risk_tier} | {amount_bracket} | {maturity_bucket}")


if __name__ == "__main__":
    main()
