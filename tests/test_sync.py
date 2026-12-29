import base64, json, os, sys, tempfile, unittest
from datetime import date
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).parent.parent / "sync"))
import sync
from garminconnect import GarminConnectAuthenticationError, GarminConnectTooManyRequestsError

KEY = base64.urlsafe_b64encode(bytes(range(32))).decode()


class Fake:
    calls, mfa, bad_tokens, limited = [], False, False, False
    def __init__(self, email=None, pw=None, return_on_mfa=False):
        self.email = email; self.client = self
    def login(self, tokens=None):
        Fake.calls.append("token" if tokens else "password")
        if tokens and Fake.bad_tokens: raise GarminConnectAuthenticationError("x")
        if not tokens and Fake.limited: raise GarminConnectTooManyRequestsError("x")
        return ("needs_mfa", {"c": 1}) if Fake.mfa and not tokens else (None, None)
    def resume_login(self, state, code): assert state == {"c": 1} and code == "123456"; Fake.calls.append("mfa")
    def dumps(self): return json.dumps({"di_token": f"t{len(Fake.calls)}"})
    def get_activities_by_date(self, a, b):
        t = date.today().isoformat()
        return [{"activityId": 7, "activityType": {"typeKey": "running"}, "startTimeLocal": f"{t} 18:00:00", "distance": 5120.0, "duration": 1850.0, "averageHR": 148.0},
                {"activityId": 8, "activityType": {"typeKey": "cycling"}, "startTimeLocal": f"{t} 09:00:00", "distance": 9000.0, "duration": 1850.0}]
    def get_sleep_data(self, d):
        return {"dailySleepDTO": {"sleepTimeSeconds": 27000, "sleepScores": {"overall": {"value": 81}}}, "avgOvernightHrv": 62.0, "restingHeartRate": 52} if d == date.today().isoformat() else {"dailySleepDTO": {"sleepTimeSeconds": None}}


class T(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory(); sync.OUT = Path(self.dir.name)
        Fake.calls, Fake.mfa, Fake.bad_tokens, Fake.limited = [], False, False, False
        sync.connect.__defaults__ = ("", False, Fake)
    def run_it(self, **env):
        with mock.patch.dict(os.environ, {"COACH_KEY": KEY, "GARMIN_EMAIL": "a", "GARMIN_PASSWORD": "b", "MFA_CODE": "", "FORCE": "", **env}):
            rc = sync.main(); return rc, sync.load("garmin.enc", sync.key())
    def test_first_and_second(self):
        rc, d = self.run_it(); self.assertEqual(rc, 0)
        self.assertEqual(d["runs"], [{"id": 7, "d": date.today().isoformat(), "km": 5.12, "min": 30.8, "hr": 148.0}])
        self.assertEqual(d["sleep"], {date.today().isoformat(): {"h": 7.5, "score": 81, "hrv": 62.0, "rhr": 52}})
        rc, d = self.run_it(); self.assertEqual(Fake.calls, ["password", "token"]); self.assertEqual(len(d["runs"]), 1)
        if os.environ.get("KEEP"): Path(os.environ["KEEP"]).write_text((sync.OUT / "garmin.enc").read_text())
    def test_mfa(self):
        Fake.mfa = True
        rc, d = self.run_it(); self.assertEqual(rc, 1); self.assertIn("code", d["error"])
        self.run_it(); self.assertEqual(Fake.calls, ["password"])  # geen tweede poging
        rc, d = self.run_it(MFA_CODE="123456"); self.assertEqual((rc, d["error"]), (0, None))
    def test_backoff(self):
        Fake.limited = True
        self.run_it(); self.run_it(); self.run_it(); self.assertEqual(Fake.calls, ["password"])
        Fake.limited = False; rc, _ = self.run_it(FORCE="true"); self.assertEqual(rc, 0)
    def test_expired_tokens_keep_data(self):
        self.run_it(); Fake.bad_tokens = True
        rc, d = self.run_it(); self.assertEqual(rc, 1); self.assertEqual(len(d["runs"]), 1)
if __name__ == "__main__": unittest.main()
