# Fastest Log Secret Redactor

Entry for the [make.fun](https://make.fun/c/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f) bounty
"Fastest Log Secret Redactor: Mask PII & Keys".

![make.fun](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/funtoons/log-redactor-20261217-v2/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/funtoons/log-redactor-20261217-v2/reward.svg)

`main.ts` runs under Node.js 22 as `node main.ts`, standard library only. It reads the
single log file in `/input`, masks API keys as `[KEY]`, email addresses as `[EMAIL]` and
card numbers as `[CARD]` (in that order, byte-exact otherwise), and writes the result to
`/output/<id>.out`.

Keys and emails are found with targeted `indexOf` scans instead of regular expressions:
key candidates start at each `k_` with a valid `sk`/`pk`/`mfk` prefix, and email
candidates at each `@`, with key intervals acting as barriers so the result matches the
sequential regex semantics exactly. The card pass uses the brief's regex. The file is
read and written as latin1 so non-ASCII bytes pass through unchanged.
