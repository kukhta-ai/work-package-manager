## Codex integration

Use the current host's native delegation tools when delegation is needed. Pass the operation,
requirements, prepared paths, permitted effects and evidence destination. Confirm actual cwd and
context discovery instead of inferring them from spawn success. Native spawn may inherit parent cwd;
do not claim an independent session root based on shell `cd` or an app-server primary thread.
