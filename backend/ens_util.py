import os
import re
from web3 import Web3

SEPOLIA_CHAIN_ID = 11155111
ZERO_ADDRESS = "0x" + "0" * 40
# ENSv2-era Universal Resolver on Sepolia: resolves all names (onchain + offchain),
# unlike the legacy registry two-stage lookup.
UNIVERSAL_RESOLVER = "0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe"
ENS_REGISTRY_SEPOLIA = "0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e"
ABI = [{"name": "resolve", "type": "function", "stateMutability": "view",
        "inputs": [{"name": "name", "type": "bytes"}, {"name": "data", "type": "bytes"}],
        "outputs": [{"name": "result", "type": "bytes"}, {"name": "resolver", "type": "address"}]}]


class ENSError(Exception):
    pass


class ENSNotFound(ENSError):
    pass


def get_w3():
    rpc = os.environ.get("SEPOLIA_RPC_URL") or "https://ethereum-sepolia-rpc.publicnode.com"
    return Web3(Web3.HTTPProvider(rpc, request_kwargs={"timeout": 15}))


def normalize_name(name):
    return name.strip().lower().rstrip(".")


def valid_ens_name(name):
    n = normalize_name(name)
    return len(n) <= 253 and n.endswith(".eth") and all(re.fullmatch(r"[a-z0-9-]{1,63}", part) for part in n.split("."))


def namehash(name):
    node = bytes(32)
    for label in reversed(normalize_name(name).split(".")) if name else []:
        node = Web3.keccak(node + Web3.keccak(text=label))
    return node


def resolve_ens(name, persist=True):
    n = normalize_name(name)
    if not valid_ens_name(n):
        raise ENSError("Enter a valid ASCII .eth name")
    w3 = get_w3()
    resolver = w3.eth.contract(address=Web3.to_checksum_address(UNIVERSAL_RESOLVER), abi=ABI)
    dns = b"".join(bytes([len(label)]) + label.encode() for label in n.split(".")) + bytes(1)
    node = namehash(n)
    try:
        block = w3.eth.block_number
        def read(signature, types, values, output):
            encoded = Web3.keccak(text=signature)[:4] + w3.codec.encode(types, values)
            result, resolved = resolver.functions.resolve(dns, encoded).call(block_identifier=block)
            return (w3.codec.decode([output], result)[0] if result else None), resolved
        address, resolved = read("addr(bytes32)", ["bytes32"], [node], "address")
        inbox, _ = read("text(bytes32,string)", ["bytes32", "string"], [node, "postbox.inbox"], "string")
    except Exception as exc:
        raise ENSError("Sepolia ENS Universal Resolver could not resolve this name") from exc
    return _finish(n, {
        "name": n, "network": "sepolia", "resolver": resolved, "block": block,
        "eth_address": Web3.to_checksum_address(address) if address and address != ZERO_ADDRESS else None,
        "inbox": inbox or None, "empty_record": resolved == ZERO_ADDRESS, "timestamp": None,
    }, persist)


def _finish(name: str, result: dict, persist: bool) -> dict:
    from datetime import datetime, timezone

    result["timestamp"] = datetime.now(timezone.utc).isoformat()
    if persist:
        from db import ens_lookups_col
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


def runtime_endpoint(runtime):
    public = os.environ.get("POSTBOX_PUBLIC_API_URL", "").rstrip("/")
    if public:
        return f"{public}/api/inboxes/{runtime}"
    port = os.environ.get("RUNTIME_A_PORT", "8002") if runtime == "runtime-a" else os.environ.get("RUNTIME_B_PORT", "8003")
    return f"http://127.0.0.1:{int(port)}"


def validate_inbox_url(url: str) -> str:
    endpoint = url.strip().rstrip("/")
    approved = {runtime_endpoint("runtime-a"), runtime_endpoint("runtime-b")}
    if endpoint not in approved:
        raise ENSError("The ENS inbox must match one of the configured Postbox runtimes")
    return endpoint
