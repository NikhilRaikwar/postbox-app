import hashlib
import os
import re

from web3 import Web3

SEPOLIA_CHAIN_ID = 11155111
ENS_REGISTRY_SEPOLIA = "0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e"
ZERO_ADDRESS = "0x0000000000000000000000000000000000000000"

REGISTRY_ABI = [
    {
        "name": "resolver",
        "type": "function",
        "stateMutability": "view",
        "inputs": [{"name": "node", "type": "bytes32"}],
        "outputs": [{"name": "", "type": "address"}],
    }
]
RESOLVER_ABI = [
    {
        "name": "addr",
        "type": "function",
        "stateMutability": "view",
        "inputs": [{"name": "node", "type": "bytes32"}],
        "outputs": [{"name": "", "type": "address"}],
    },
    {
        "name": "text",
        "type": "function",
        "stateMutability": "view",
        "inputs": [
            {"name": "node", "type": "bytes32"},
            {"name": "key", "type": "string"},
        ],
        "outputs": [{"name": "", "type": "string"}],
    },
    {
        "name": "supportsInterface",
        "type": "function",
        "stateMutability": "view",
        "inputs": [{"name": "interfaceId", "type": "bytes4"}],
        "outputs": [{"name": "", "type": "bool"}],
    },
]

_TEXT_INTERFACE = "0x59d1d43c"


def get_w3() -> Web3:
    rpc = os.environ.get("SEPOLIA_RPC_URL", "https://rpc.sepolia.org")
    return Web3(Web3.HTTPProvider(rpc, request_kwargs={"timeout": 20}))


def normalize_name(name: str) -> str:
    return name.strip().lower().rstrip(".")


def valid_ens_name(name: str) -> bool:
    n = normalize_name(name)
    if not n or " " in n or len(n) > 255 or "." not in n:
        return False
    return all(re.match(r"^[a-z0-9-]+$", label) for label in n.split(".") if label)


def namehash(name: str) -> bytes:
    node = b"\x00" * 32
    if name:
        for label in reversed(normalize_name(name).split(".")):
            node = hashlib.sha256(node + hashlib.sha256(label.encode()).digest()).digest()
    return node


class ENSError(Exception):
    pass


class ENSNotFound(ENSError):
    pass


def resolve_ens(name: str, persist: bool = True) -> dict:
    """Live two-stage ENS resolution against Sepolia: registry -> resolver -> records."""
    n = normalize_name(name)
    if not valid_ens_name(n):
        raise ENSError(f"'{name}' is not a valid ENS name")
    w3 = get_w3()
    if not w3.is_connected():
        raise ENSError("Sepolia RPC is unreachable")
    node = namehash(n)
    registry = w3.eth.contract(
        address=Web3.to_checksum_address(ENS_REGISTRY_SEPOLIA), abi=REGISTRY_ABI
    )
    try:
        resolver_addr = registry.functions.resolver(node).call()
    except Exception as exc:
        raise ENSError(f"ENS registry lookup failed: {exc}") from exc

    result = {
        "name": n,
        "network": "sepolia",
        "resolver": None,
        "eth_address": None,
        "inbox": None,
        "empty_record": False,
        "block": w3.eth.block_number,
        "timestamp": None,
    }
    if resolver_addr in (ZERO_ADDRESS, b"", None) or str(resolver_addr) == ZERO_ADDRESS:
        result["empty_record"] = True
        return _finish(n, result, persist)

    resolver = w3.eth.contract(
        address=Web3.to_checksum_address(resolver_addr), abi=RESOLVER_ABI
    )
    result["resolver"] = Web3.to_checksum_address(resolver_addr)
    try:
        result["eth_address"] = resolver.functions.addr(node).call()
    except Exception:
        result["eth_address"] = None
    try:
        supports_text = resolver.functions.supportsInterface(_TEXT_INTERFACE).call()
    except Exception:
        supports_text = False
    if supports_text:
        try:
            result["inbox"] = resolver.functions.text(node, "postbox.inbox").call() or None
        except Exception:
            result["inbox"] = None
    return _finish(n, result, persist)


def _finish(name: str, result: dict, persist: bool) -> dict:
    from db import ens_lookups_col, iso_now

    result["timestamp"] = iso_now()
    if persist:
        ens_lookups_col.insert_one(
            {
                "name": name,
                "resolved_inbox": result["inbox"],
                "eth_address": result["eth_address"],
                "resolver": result["resolver"],
                "network": "sepolia",
                "block": result["block"],
                "result": "resolved" if result["inbox"] else ("no_resolver" if result["empty_record"] else "no_inbox_record"),
                "timestamp": result["timestamp"],
            }
        )
    return result


def get_tx_block(tx_hash: str):
    try:
        w3 = get_w3()
        receipt = w3.eth.get_transaction_receipt(tx_hash)
        return receipt.blockNumber
    except Exception:
        return None


ALLOWED_LOOPBACK_HOSTS = {"127.0.0.1", "localhost", "0.0.0.0"}


def validate_inbox_url(url: str) -> str:
    """SSRF-safe validation: loopback http is allowed (local runtimes), anything
    else must be https; private/metadata ranges are rejected."""
    from urllib.parse import urlparse

    try:
        parsed = urlparse(url.strip())
    except Exception:
        raise ENSError("Inbox URL could not be parsed")
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ENSError("Inbox URL must be a valid http(s) endpoint")
    host = parsed.hostname.lower()
    if host in ALLOWED_LOOPBACK_HOSTS:
        return url.strip()
    if parsed.scheme != "https":
        raise ENSError("Only https is allowed for non-local inbox endpoints")
    if re.match(r"^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)", host):
        raise ENSError("Private network addresses are not allowed")
    return url.strip()
