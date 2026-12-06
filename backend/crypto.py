import os

from eth_account import Account
from eth_account.messages import encode_defunct


def result_envelope_message(job_id: str, result_hash: str) -> str:
    return f"postbox-result\njob:{job_id}\nresult:{result_hash}"


def ack_message(job_id: str, result_hash: str, runtime: str, received_at: str) -> str:
    return (
        "postbox-ack\n"
        f"job:{job_id}\n"
        f"result:{result_hash}\n"
        f"runtime:{runtime}\n"
        f"received_at:{received_at}"
    )


def get_runtime_signer_key() -> str:
    return os.environ.get("POSTBOX_RECIPIENT_KEY") or ""


def get_sender_key() -> str:
    return os.environ.get("POSTBOX_SENDER_KEY") or ""


def signer_address() -> str:
    key = get_runtime_signer_key()
    if not key:
        return None
    try:
        return Account.from_key(key).address
    except Exception:
        return None


def sign_text(text: str, key_hex: str):
    """Returns (signature, address) or (None, None) when no key configured."""
    if not key_hex:
        return None, None
    try:
        acct = Account.from_key(key_hex)
        signed = acct.sign_message(encode_defunct(text=text))
        return "0x" + signed.signature.hex().lower() if not signed.signature.hex().startswith("0x") else signed.signature.hex(), acct.address
    except Exception:
        return None, None


def verify_text(text: str, signature: str, expected_address: str = None):
    """Returns (recovered_address, is_valid)."""
    if not signature:
        return None, False
    try:
        recovered = Account.recover_message(encode_defunct(text=text), signature=signature)
        valid = True if expected_address is None else recovered.lower() == expected_address.lower()
        return recovered, valid
    except Exception:
        return None, False
