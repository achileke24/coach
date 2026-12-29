"""Haalt slaap en loopjes op bij Garmin Connect en bewaart ze versleuteld (AES-256-GCM).

out/garmin.enc  gegevens voor de app
out/state.enc   Garmin-tokens, zodat het wachtwoord zelden nodig is
Er worden bewust geen gezondheidsgegevens gelogd: de logs van een openbare repository zijn openbaar.
"""
import base64, json, logging, os, sys, time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from garminconnect import (Garmin, GarminConnectAuthenticationError,
                           GarminConnectTooManyRequestsError)

logging.disable(logging.CRITICAL)
OUT = Path(os.environ.get("OUT", "out"))
RETRY_AFTER = 24 * 3600  # hoogstens één wachtwoordlogin per dag: Garmin blokkeert bij te veel pogingen
RUNS = {"running", "street_running", "track_running", "trail_running", "treadmill_running",
        "indoor_running", "virtual_run", "ultra_run", "obstacle_run"}


class Stop(Exception):
    """Fout met een boodschap die de app mag tonen."""


def key():
    try:
        k = base64.urlsafe_b64decode(os.environ.get("COACH_KEY", "").strip())
        assert len(k) == 32
        return k
    except Exception:
        sys.exit("COACH_KEY ontbreekt of is onvolledig. Kopieer de sleutel opnieuw uit de app.")


def load(name, k):
    p = OUT / name
    if not p.exists():
        return {}
    raw = base64.b64decode(p.read_text())
    try:
        return json.loads(AESGCM(k).decrypt(raw[:12], raw[12:], None))
    except Exception:
        return {}  # andere sleutel: opnieuw beginnen


def store(name, k, data):
    OUT.mkdir(exist_ok=True)
    iv = os.urandom(12)
    (OUT / name).write_text(base64.b64encode(iv + AESGCM(k).encrypt(iv, json.dumps(data).encode(), None)).decode())


def connect(state, code="", force=False, make=Garmin):
    if state.get("mfa") and code:
        g = make(return_on_mfa=True)
        g.resume_login(state["mfa"], code)
        state.pop("mfa")
        return g
    if state.get("tokens"):
        g = make()
        try:
            g.login(json.dumps(state["tokens"]))
            return g
        except GarminConnectAuthenticationError:
            pass  # tokens verlopen: hieronder opnieuw inloggen
    if not force and time.time() - state.get("password_login", 0) < RETRY_AFTER:
        raise Stop("Garmin wacht op je code. Start de synchronisatie op GitHub opnieuw en vul de code in."
                   if state.get("mfa") else "Inloggen bij Garmin mislukte. Er volgt binnen een dag een nieuwe poging.")
    email, pw = os.environ.get("GARMIN_EMAIL"), os.environ.get("GARMIN_PASSWORD")
    if not email or not pw:
        raise Stop("GARMIN_EMAIL of GARMIN_PASSWORD ontbreekt op GitHub.")
    state["password_login"] = time.time()
    state.pop("mfa", None)
    g = make(email, pw, return_on_mfa=True)
    status, pending = g.login()
    if status == "needs_mfa":
        state["mfa"] = pending
        raise Stop("Garmin stuurde je een code. Start de synchronisatie op GitHub opnieuw en vul de code in.")
    return g


def parse_sleep(raw):
    dto = (raw or {}).get("dailySleepDTO") or {}
    sec = dto.get("sleepTimeSeconds")
    if not sec:
        return None
    out = {"h": round(sec / 3600, 2),
           "score": ((dto.get("sleepScores") or {}).get("overall") or {}).get("value"),
           "hrv": raw.get("avgOvernightHrv"), "rhr": raw.get("restingHeartRate")}
    return {k: v for k, v in out.items() if v is not None}


def parse_run(a):
    if (a.get("activityType") or {}).get("typeKey") not in RUNS or not a.get("distance") or not a.get("duration"):
        return None
    if a["distance"] < 500:
        return None
    r = {"id": a["activityId"], "d": a["startTimeLocal"][:10], "km": round(a["distance"] / 1000, 2),
         "min": round(a["duration"] / 60, 1), "hr": a.get("averageHR")}
    return {k: v for k, v in r.items() if v is not None}


def fetch(g, data, today):
    first = not data.get("sleep") and not data.get("runs")
    sleep, runs = data.setdefault("sleep", {}), {r["id"]: r for r in data.get("runs", [])}
    start = today - timedelta(days=60 if first else 14)
    for a in g.get_activities_by_date(start.isoformat(), today.isoformat()):
        r = parse_run(a)
        if r:
            runs[r["id"]] = r
    data["runs"] = sorted(runs.values(), key=lambda r: r["d"])
    for i in range(14 if first else 3):  # laatste dagen opnieuw: het horloge synchroniseert soms later
        d = (today - timedelta(days=i)).isoformat()
        x = parse_sleep(g.get_sleep_data(d))
        if x:
            sleep[d] = x


def main():
    k = key()
    state, data = load("state.enc", k), load("garmin.enc", k)
    g, error = None, None
    try:
        g = connect(state, os.environ.get("MFA_CODE", "").strip(), os.environ.get("FORCE") == "true")
        fetch(g, data, date.today())
        data["at"] = datetime.now(timezone.utc).isoformat()
    except Stop as e:
        error = str(e)
    except GarminConnectTooManyRequestsError:
        error = "Garmin blokkeert tijdelijk aanvragen vanaf GitHub. Er volgt later een nieuwe poging."
    except GarminConnectAuthenticationError:
        error = "Garmin weigert de login. Controleer je e-mailadres, wachtwoord of code op GitHub."
    except Exception as e:
        error = f"Ophalen bij Garmin mislukte ({type(e).__name__})."
    finally:
        if g is not None:  # Garmin vernieuwt tokens bij gebruik, dus altijd de laatste bewaren
            try:
                state["tokens"] = json.loads(g.client.dumps())
            except Exception:
                pass
        data["error"] = error
        store("state.enc", k, state)
        store("garmin.enc", k, data)
    print(error or "Synchronisatie gelukt.")
    return 1 if error else 0


if __name__ == "__main__":
    sys.exit(main())
