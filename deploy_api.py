#!/usr/bin/env python3
"""Publish the Social Mind 3D site to GitHub Pages.

Usage: python3 deploy_api.py /path/to/token-file

The token is read from the file inside this program: it is never printed, echoed
or passed on a command line. Everything else is the standard library.
"""

import base64
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

REPO = "social-mind-3d"
SRC = os.path.dirname(os.path.abspath(__file__))
API = "https://api.github.com"
DESC = "Social Mind - 3D office website (three.js / WebGL)"


def api(method, path, token, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method)
    req.add_header("Authorization", "Bearer " + token)
    req.add_header("Accept", "application/vnd.github+json")
    req.add_header("User-Agent", "instinct-deploy")
    if data:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            payload = json.loads(raw or b"{}")
        except Exception:
            payload = {"message": raw.decode(errors="replace")[:400]}
        return e.code, payload


def git(args, token):
    env = dict(os.environ)
    cred = base64.b64encode(("x-access-token:" + token).encode()).decode()
    env["GIT_CONFIG_COUNT"] = "1"
    env["GIT_CONFIG_KEY_0"] = "http.https://github.com/.extraheader"
    env["GIT_CONFIG_VALUE_0"] = "Authorization: Basic " + cred
    env["GIT_TERMINAL_PROMPT"] = "0"
    res = subprocess.run(["git"] + args, cwd=SRC, env=env,
                         capture_output=True, text=True)
    if res.returncode != 0:
        raise SystemExit("git %s failed: %s" % (args[0], (res.stderr or res.stdout)[-600:]))
    return res.stdout.strip()


def main():
    if len(sys.argv) < 2:
        raise SystemExit("usage: deploy_api.py <token-file>")
    with open(sys.argv[1]) as fh:
        token = fh.read().strip()
    if not token:
        raise SystemExit("token file is empty")

    status, user = api("GET", "/user", token)
    if status != 200:
        raise SystemExit("token rejected (%s): %s" % (status, user.get("message")))
    login = user["login"]
    print("login=%s" % login)

    status, repo = api("GET", "/repos/%s/%s" % (login, REPO), token)
    if status == 404:
        status, repo = api("POST", "/user/repos", token,
                           {"name": REPO, "description": DESC, "private": False,
                            "has_issues": False, "has_wiki": False})
        if status not in (200, 201):
            raise SystemExit("repo create failed (%s): %s" % (status, repo.get("message")))
        print("created repo %s (public)" % repo.get("full_name"))
    elif status == 200:
        print("repo exists: %s (private=%s)" % (repo.get("full_name"), repo.get("private")))
        if repo.get("private"):
            api("PATCH", "/repos/%s/%s" % (login, REPO), token, {"private": False})
            print("switched repo to public")
    else:
        raise SystemExit("repo lookup failed (%s): %s" % (status, repo.get("message")))

    git(["init", "-q", "-b", "main"], token)
    with open(os.path.join(SRC, ".gitignore"), "w") as fh:
        fh.write("node_modules/\n__pycache__/\n")
    git(["add", "-A"], token)
    git(["-c", "user.email=agent@instinct.local", "-c", "user.name=Instinct",
         "commit", "-q", "-m", "Social Mind 3D office: three.js scene, Arabic RTL panels, Cairo clock"], token)
    git(["push", "-q", "-f", "https://github.com/%s/%s.git" % (login, REPO), "main"], token)
    print("pushed main")

    status, pages = api("GET", "/repos/%s/%s/pages" % (login, REPO), token)
    if status == 200:
        print("pages already on: %s" % pages.get("html_url"))
    else:
        status, pages = api("POST", "/repos/%s/%s/pages" % (login, REPO), token,
                            {"source": {"branch": "main", "path": "/"}})
        if status not in (200, 201):
            raise SystemExit("pages enable failed (%s): %s" % (status, pages.get("message")))
        print("pages enabled: %s" % pages.get("html_url"))

    url = "https://%s.github.io/%s/" % (login, REPO)
    for _ in range(24):
        time.sleep(10)
        st, build = api("GET", "/repos/%s/%s/pages/builds/latest" % (login, REPO), token)
        state = build.get("status", "none")
        print("build=%s" % state)
        if state == "built":
            break
        if state == "errored":
            raise SystemExit("pages build errored: %s" % build.get("error", {}).get("message"))
    print("URL=" + url)


if __name__ == "__main__":
    main()
