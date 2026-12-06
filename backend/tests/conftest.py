import os

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".env"))

if not os.environ.get("REACT_APP_BACKEND_URL"):
    raise RuntimeError("REACT_APP_BACKEND_URL must be set to run the Postbox regression tests")
