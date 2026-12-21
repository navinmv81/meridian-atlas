# D-12 switch-off patches — MANIFEST (MA-DEC-RELEASE.BUILD v2)

Base: release commit `c99256d` (December-2026). Each patch touches only `App/ETF Refresh/src/index.js:31–35` and `SHIPPED_ON` (`kill-switch.test.mjs:48`).
Tested per patch in a full-tree `git archive c99256d` scratch copy outside the repo: `git apply --check` ok → applied → full ETF line (§1.3) → `deploy --dry-run --outdir` (wrangler 4.96.0, `WRANGLER_SEND_METRICS=false`).

| Patch | sha256 | ETF line | kill-switch | Bundle `index.js` sha256 (`~/MeridianAtlas-work/golive-bundles/patch-<name>-c99256d/meridian-proxy/`) |
|---|---|---|---|---|
| changes-off.patch | e5ca1eb9add66b15099a4fa0925483dcb9f211ffb9eec149418a27ca016fee65 | 274/274, 0 fail | 8/8 | cda477d6458e380a00e21e7b941fc16ff14bbd243dfd12080c47be3218c54282 |
| overlap-off.patch | 64e8be2e43ac296bbb645862eff559f49144fed41744045ec50ad6ccb447455c | 274/274, 0 fail | 8/8 | e35faf05afc6794ba19d6914e79b352f91fade481ca719e87f08797afb32e91f |
| compare-off.patch | 441f41597cb1432a95e66b974915996eec14a412bf5724ef1a0ce03f5c3f923d | 274/274, 0 fail | 8/8 | 064946580ff659947f2f1aadad6ef51e08c88648f4380f76798ce75fb85ecb72 |
| exposure-off.patch (`:34`+`:35`) | 4fe9ae53edbe90d137aba05c58cdf0ae6a563eccd4037d589073425864f69343 | 274/274, 0 fail | 8/8 | fffd548e9c0b6ce0a0ad4333d8a59bd069bb8e5b1d7e9b96565a22656f063527 |
| country-off.patch (`:35`) | b0d57cf96edb2f71e2674a5bcf6aae78fad8d4f8a7428e3b59aa949c4558a2e5 | 274/274, 0 fail | 8/8 | e0dbd5437a5e706303168085e1e5af7b67ef935d4e4373101883d3ae9c1fa49d |
| all-off.patch (`:31–35`, `SHIPPED_ON` empty) | c49e8e6a6a746319203636ff9571554acbc3d3b996f48c5eda33a5cb0571d1ad | 274/274, 0 fail | 8/8 | 5fd0003fe9bd7b6cce7ac5168dc71da4ee4284f402321d5ccc9e4474bdb2e1be |

Each bundle was checked to contain exactly the intended `*_ENABLED` values.

## On the day (runbook §6.2 R-P). Do NOT run before a rollback is called.
```bash
cd "/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)"
P=claude/packets/golive-patches/<name>.patch
shasum -a 256 "$P"            # must equal the table above
git apply --check "$P" && git apply "$P"
node --test "App/ETF Refresh/tests/kill-switch.test.mjs"     # green
WRANGLER_SEND_METRICS=false "$W" deploy -c "App/ETF Refresh/wrangler.toml"
# record; commit both files in S18. Roll forward = deploy the release HEAD again.
```
